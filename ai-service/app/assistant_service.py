import io
import json
import logging
import re
import time
from typing import Any

from sarvamai import AsyncSarvamAI

from app.config import Settings
from app.languages import (
    LanguageConfig,
    get_language_config,
    resolve_supported_language_code,
)
from app.personas import PersonaConfig, get_persona_config
from app.security import (
    MAX_MERCHANT_CHARS,
    UNTRUSTED_DATA_INSTRUCTION,
    sanitize_untrusted_text,
    strip_expense_data_tags,
    wrap_expense_data,
)
from app.voice_service import VOICE_KEYTERMS, _parse_amount

logger = logging.getLogger(__name__)

MAX_TEXT_OVERRIDE_CHARS = 400
MAX_SPLIT_NOTE_CHARS = 80
VALID_INTENTS = ("log_expense", "ask_ledger", "judge_impulse", "update_budget")

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*(.*?)\s*```$", re.DOTALL | re.IGNORECASE)
_QUOTE_WRAP_RE = re.compile(r'^["“”\'‘’]+|["“”\'‘’]+$')

# Keep untrusted transcript strictly in `state`, never in `instructions` or `criteria`.
# Include an explicit `other` option per Sarvam Prism best practices (maps safely to ask_ledger).
_INTENT_PRISM_QUESTIONS: dict[str, Any] = {
    "intent": {
        "type": "choice",
        "instructions": "Classify the user's primary financial assistant request into one intent.",
        "criteria": {
            "log_expense": (
                "The user already spent money, paid a bill, bought something, ordered food, "
                "or split a past bill and wants it recorded."
            ),
            "ask_ledger": (
                "The user is asking a question about today's spending, remaining budget, "
                "total impulse spend, expense count, or savings streak."
            ),
            "judge_impulse": (
                "The user is asking permission, seeking approval, or making an excuse BEFORE "
                "buying an item or spending money on something optional."
            ),
            "update_budget": (
                "The user wants to change, raise, lower, or set their daily budget limit/cap."
            ),
            "other": (
                "None of the above: greeting, unrelated chatter, or unclear request with no "
                "expense, budget change, ledger query, or purchase plea."
            ),
        },
    }
}

_COURT_PRISM_QUESTIONS: dict[str, Any] = {
    "verdict": {
        "type": "choice",
        "instructions": (
            "As a strict Indian personal finance judge, decide whether to approve or deny "
            "this planned purchase BEFORE the user buys it, weighing item necessity, excuse "
            "quality, and remaining daily budget."
        ),
        "criteria": {
            "approved": (
                "Truly essential need (health, medicine, mandatory work/study necessity, core "
                "groceries, utility, commute) and comfortably fits within the remaining daily budget."
            ),
            "denied": (
                "Non-essential want, gadget/luxury/craving upgrade, weak excuse, or exceeds "
                "the remaining daily budget."
            ),
        },
    },
    "copium": {
        "type": "score",
        "instructions": (
            "Rate how much self-delusion, rationalization, or impulse excuse ('copium') is in "
            "the user's justification for buying this item."
        ),
        # Ordered strictly lowest -> highest (Prism returns 0-indexed expected score 0..4).
        "criteria": [
            "Completely objective essential need with zero excuse or self-delusion",
            "Reasonable practical purchase with minor justification",
            "Questionable upgrade with noticeable rationalization",
            "Strong impulse desire disguised as productivity or need",
            "Pure self-delusion and hilarious impulse waste with maximum copium",
        ],
    },
}

_EXTRACTION_PROMPTS_BY_INTENT: dict[str, str] = {
    "log_expense": (
        "Extract fields for a completed personal expense (speaker's own share). "
        "Return ONLY JSON with keys: \"merchant\" (short string or null), "
        "\"amount_inr\" (number in INR or null; if split among N people, compute the speaker's share), "
        "\"item_cost_inr\" (null), \"new_daily_limit_inr\" (null), "
        "\"split_note\" (short string like \"Split 1/4\" if split, else null)."
    ),
    "judge_impulse": (
        "Extract fields for a planned purchase plea BEFORE buying. "
        "Return ONLY JSON with keys: \"merchant\" (short item/store name or null), "
        "\"amount_inr\" (null), \"item_cost_inr\" (number in INR or null), "
        "\"new_daily_limit_inr\" (null), \"split_note\" (null)."
    ),
    "update_budget": (
        "Extract the requested new daily budget cap. "
        "Return ONLY JSON with keys: \"merchant\" (null), \"amount_inr\" (null), "
        "\"item_cost_inr\" (null), \"new_daily_limit_inr\" (number in INR or null), \"split_note\" (null)."
    ),
    "ask_ledger": (
        "No financial mutation is needed. "
        "Return ONLY JSON: {\"merchant\": null, \"amount_inr\": null, "
        "\"item_cost_inr\": null, \"new_daily_limit_inr\": null, \"split_note\": null}."
    ),
}


def _clean_reply_text(raw: str | None) -> str:
    if not raw:
        return ""
    cleaned = strip_expense_data_tags(raw)
    cleaned = cleaned.replace("*", "").replace("#", "").strip()
    cleaned = " ".join(cleaned.split())
    return _QUOTE_WRAP_RE.sub("", cleaned).strip()


def _extract_choice_and_prob(answer: Any, valid_options: tuple[str, ...], fallback: str) -> tuple[str, float]:
    raw_choice = str(getattr(answer, "choice", fallback)).strip().lower()
    probs = getattr(answer, "probabilities", None) or {}
    if raw_choice in probs:
        top_prob = float(probs[raw_choice])
    elif probs:
        top_prob = max(float(v) for v in probs.values())
    else:
        top_prob = float(getattr(answer, "confidence", 0.0))
    clamped_prob = round(max(0.0, min(1.0, top_prob)), 4)
    chosen = raw_choice if raw_choice in valid_options else fallback
    return chosen, clamped_prob


def _parse_extracted_json(raw_text: str | None, intent: str) -> dict[str, Any]:
    empty: dict[str, Any] = {
        "merchant": None,
        "amount_inr": None,
        "item_cost_inr": None,
        "new_daily_limit_inr": None,
        "split_note": None,
    }
    if not raw_text:
        return empty

    candidate = raw_text.strip()
    fenced = _CODE_FENCE_RE.match(candidate)
    if fenced:
        candidate = fenced.group(1).strip()

    try:
        data = json.loads(candidate)
    except json.JSONDecodeError:
        return empty
    if not isinstance(data, dict):
        return empty

    merchant = sanitize_untrusted_text(
        str(data["merchant"]) if data.get("merchant") is not None else None,
        MAX_MERCHANT_CHARS,
    ) or None
    split_note = sanitize_untrusted_text(
        str(data["split_note"]) if data.get("split_note") is not None else None,
        MAX_SPLIT_NOTE_CHARS,
    ) or None
    amount_inr = _parse_amount(data.get("amount_inr"))
    item_cost_inr = _parse_amount(data.get("item_cost_inr"))
    new_daily_limit_inr = _parse_amount(data.get("new_daily_limit_inr"))

    if intent == "log_expense":
        return {
            "merchant": merchant,
            "amount_inr": amount_inr if (amount_inr is not None and amount_inr > 0) else None,
            "item_cost_inr": None,
            "new_daily_limit_inr": None,
            "split_note": split_note,
        }
    if intent == "judge_impulse":
        cost = item_cost_inr if item_cost_inr is not None else amount_inr
        return {
            "merchant": merchant,
            "amount_inr": None,
            "item_cost_inr": cost if (cost is not None and cost > 0) else None,
            "new_daily_limit_inr": None,
            "split_note": None,
        }
    if intent == "update_budget":
        limit = new_daily_limit_inr if new_daily_limit_inr is not None else amount_inr
        return {
            "merchant": None,
            "amount_inr": None,
            "item_cost_inr": None,
            "new_daily_limit_inr": limit if (limit is not None and limit > 0) else None,
            "split_note": None,
        }
    return empty


def _build_assistant_reply_messages(
    *,
    intent: str,
    safe_transcript: str,
    lang: LanguageConfig,
    persona: PersonaConfig,
    daily_budget_inr: float,
    spent_today_inr: float,
    remaining_budget_inr: float,
    impulse_spent_today_inr: float,
    expense_count_today: int,
    streak_days: int,
    item_cost_inr: float | None,
    safe_merchant: str | None,
    verdict: str | None,
    copium_score: float | None,
) -> list[dict[str, str]]:
    if lang.code == "en-IN":
        script_rule = "Write in natural Indian English."
    else:
        script_rule = (
            f"Write all {lang.display_name} words strictly in native {lang.native_script} script "
            f"(NEVER romanized {lang.display_name} transliteration). Keep short English brand/finance "
            "terms like UPI, FD, budget, or Swiggy in Latin only if natural."
        )

    if intent == "log_expense":
        task_instruction = (
            "Confirm the expense was logged using the exact updated daily spend/remaining numbers "
            "and deliver a brief in-character reaction."
        )
    elif intent == "ask_ledger":
        task_instruction = (
            "Answer the user's ledger question accurately using the live figures (spent today, "
            "remaining budget, impulse total, expense count, and savings streak)."
        )
    elif intent == "nightly_audit":
        task_instruction = (
            "Deliver a crisp 2-sentence end-of-day 9:30 PM IST nightly voice audit summarizing "
            "today's exact total spend, remaining budget (or overshoot), impulse spend, expense "
            "count, and savings streak with a memorable closing line for tomorrow."
        )
    elif intent == "judge_impulse":
        task_instruction = (
            f"Announce the Impulse Court verdict ({str(verdict or 'denied').upper()}) and reference "
            f"the Copium score ({(copium_score or 3.0):.1f}/5), item cost, and remaining daily budget."
        )
    else:
        task_instruction = (
            "Confirm the updated daily budget cap and note how much budget remains today with "
            "an in-character remark."
        )

    system_prompt = (
        "You are a concise Indian personal finance voice assistant whose reply will be spoken aloud by TTS. "
        f"{persona.prompt_instruction} "
        f"{UNTRUSTED_DATA_INSTRUCTION} "
        f"{task_instruction} "
        f"{script_rule} "
        "Keep your reply to 1-2 crisp sentences and strictly under 40 words. "
        "Do not use emojis, markdown, XML tags, bullet points, or quotation marks."
    )

    lines = [
        f"Intent: {intent}",
        f"User utterance: {safe_transcript}",
        f"Daily budget: ₹{daily_budget_inr:g}",
        f"Spent today: ₹{spent_today_inr:g}",
        f"Remaining today: ₹{remaining_budget_inr:g}",
        f"Impulse spent today: ₹{impulse_spent_today_inr:g}",
        f"Expenses logged today: {expense_count_today}",
        f"Savings streak: {streak_days} days",
    ]
    if safe_merchant:
        lines.append(f"Merchant/Item: {safe_merchant}")
    if item_cost_inr is not None and item_cost_inr > 0:
        lines.append(f"Requested item cost: ₹{item_cost_inr:g}")
    if verdict is not None:
        lines.append(f"Court verdict: {verdict}")
    if copium_score is not None:
        lines.append(f"Copium score: {copium_score:.1f}/5")

    user_prompt = (
        f"{wrap_expense_data(chr(10).join(lines))}\n"
        f"Reply strictly in {lang.display_name} ({lang.code})."
    )
    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]


async def transcribe_and_route(
    *,
    audio_bytes: bytes | None,
    filename: str | None,
    content_type: str | None,
    text_override: str | None,
    language_code: str,
    auto_detect_language: bool,
    settings: Settings,
    client: AsyncSarvamAI | None = None,
) -> dict[str, Any]:
    """Transcribe audio (or accept text_override), classify intent via Prism, and extract fields."""
    total_started = time.perf_counter()
    sarvam_client = client or AsyncSarvamAI(api_subscription_key=settings.sarvam_api_key)
    requested_lang = get_language_config(language_code)

    stt_ms = 0
    detected_language_code: str | None = None
    transcript = ""

    if audio_bytes is not None:
        stt_started = time.perf_counter()
        # Omit language_code so Saaras v4 auto-detects and returns `language_code` + `language_probability`.
        stt_response = await sarvam_client.speech_to_text.transcribe(
            file=(filename or "assistant.wav", io.BytesIO(audio_bytes), content_type or "audio/wav"),
            model="saaras:v4",
            mode="codemix",
            keyterms=VOICE_KEYTERMS,
        )
        stt_ms = int((time.perf_counter() - stt_started) * 1000)
        transcript = (getattr(stt_response, "transcript", "") or "").strip()
        raw_detected = getattr(stt_response, "language_code", None)
        if isinstance(raw_detected, str) and raw_detected.strip():
            detected_language_code = raw_detected.strip()
    elif text_override is not None:
        transcript = text_override.strip()
    else:
        raise ValueError("Provide either an audio file or text_override.")

    safe_transcript = sanitize_untrusted_text(transcript, MAX_TEXT_OVERRIDE_CHARS)
    if not safe_transcript:
        raise ValueError("No speech or text detected to route.")

    detected_supported = resolve_supported_language_code(detected_language_code)
    effective_language_code = (
        detected_supported
        if (auto_detect_language and detected_supported is not None)
        else requested_lang.code
    )

    # Step B: Single Sarvam Prism call for intent classification.
    prism_started = time.perf_counter()
    prism_response = await sarvam_client.decisions.create(
        model="sarvam-prism",
        state=wrap_expense_data(safe_transcript),
        questions=_INTENT_PRISM_QUESTIONS,
    )
    prism_ms = int((time.perf_counter() - prism_started) * 1000)
    intent, intent_confidence = _extract_choice_and_prob(
        prism_response.answers["intent"],
        VALID_INTENTS,
        fallback="ask_ledger",
    )

    # Step C: Lightweight structured parameter extraction via sarvam-105b-conversations.
    extract_ms = 0
    if intent == "ask_ledger":
        extracted = _parse_extracted_json(None, intent)
    else:
        extract_started = time.perf_counter()
        extract_system_prompt = (
            f"{UNTRUSTED_DATA_INSTRUCTION} "
            f"{_EXTRACTION_PROMPTS_BY_INTENT[intent]} "
            "Output raw JSON only, with no markdown fences or commentary."
        )
        # Omit max_tokens so reasoning never eats the budget and leaves content=None.
        chat_response = await sarvam_client.chat.completions(
            model="sarvam-105b-conversations",
            messages=[
                {"role": "system", "content": extract_system_prompt},
                {
                    "role": "user",
                    "content": f"Transcript:\n{wrap_expense_data(safe_transcript)}",
                },
            ],
            response_format={"type": "json_object"},
        )
        extract_ms = int((time.perf_counter() - extract_started) * 1000)
        message = chat_response.choices[0].message if chat_response.choices else None
        raw_content = getattr(message, "content", None) if message is not None else None
        if raw_content is None and message is not None:
            logger.warning(
                "Assistant extraction returned content=None (finish_reason=%s)",
                getattr(chat_response.choices[0], "finish_reason", None),
            )
        extracted = _parse_extracted_json(raw_content, intent)

    total_ms = int((time.perf_counter() - total_started) * 1000)
    return {
        "transcript": safe_transcript,
        "detected_language_code": detected_language_code,
        "effective_language_code": effective_language_code,
        "intent": intent,
        "intent_confidence": intent_confidence,
        "extracted": extracted,
        "latency_ms": {
            "stt_ms": stt_ms,
            "prism_ms": prism_ms,
            "extract_ms": extract_ms,
            "total_ms": total_ms,
        },
    }


async def respond_assistant(
    *,
    intent: str,
    transcript: str,
    language_code: str,
    persona: str,
    daily_budget_inr: float,
    spent_today_inr: float,
    remaining_budget_inr: float,
    impulse_spent_today_inr: float,
    expense_count_today: int,
    streak_days: int,
    item_cost_inr: float | None,
    merchant: str | None,
    settings: Settings,
    client: AsyncSarvamAI | None = None,
) -> dict[str, Any]:
    """Optionally judge impulse via Prism, generate persona native-script reply, and speak via Bulbul v4."""
    total_started = time.perf_counter()
    lang = get_language_config(language_code)
    persona_cfg = get_persona_config(persona)
    safe_transcript = sanitize_untrusted_text(transcript, MAX_TEXT_OVERRIDE_CHARS)
    if not safe_transcript:
        raise ValueError("transcript must not be empty.")
    safe_merchant = sanitize_untrusted_text(merchant, MAX_MERCHANT_CHARS) or None
    sarvam_client = client or AsyncSarvamAI(api_subscription_key=settings.sarvam_api_key)

    prism_ms = 0
    verdict: str | None = None
    copium_score: float | None = None

    if intent == "judge_impulse":
        court_state = {
            "excuse_transcript": safe_transcript,
            "item_or_merchant": safe_merchant or "unspecified item",
            "item_cost_inr": item_cost_inr,
            "daily_budget_inr": daily_budget_inr,
            "spent_today_inr": spent_today_inr,
            "remaining_budget_inr": remaining_budget_inr,
            "impulse_spent_today_inr": impulse_spent_today_inr,
            "fits_remaining_budget": (
                item_cost_inr is not None and item_cost_inr <= remaining_budget_inr
            ),
        }
        prism_started = time.perf_counter()
        prism_response = await sarvam_client.decisions.create(
            model="sarvam-prism",
            state=court_state,
            questions=_COURT_PRISM_QUESTIONS,
        )
        prism_ms = int((time.perf_counter() - prism_started) * 1000)

        verdict, _ = _extract_choice_and_prob(
            prism_response.answers["verdict"],
            ("approved", "denied"),
            fallback="denied",
        )
        raw_copium = float(getattr(prism_response.answers["copium"], "score", 2.0))
        copium_score = round(max(1.0, min(5.0, raw_copium + 1.0)), 2)

    chat_started = time.perf_counter()
    chat_response = await sarvam_client.chat.completions(
        model="sarvam-105b-conversations",
        messages=_build_assistant_reply_messages(
            intent=intent,
            safe_transcript=safe_transcript,
            lang=lang,
            persona=persona_cfg,
            daily_budget_inr=daily_budget_inr,
            spent_today_inr=spent_today_inr,
            remaining_budget_inr=remaining_budget_inr,
            impulse_spent_today_inr=impulse_spent_today_inr,
            expense_count_today=expense_count_today,
            streak_days=streak_days,
            item_cost_inr=item_cost_inr,
            safe_merchant=safe_merchant,
            verdict=verdict,
            copium_score=copium_score,
        ),
    )
    chat_ms = int((time.perf_counter() - chat_started) * 1000)
    message = chat_response.choices[0].message if chat_response.choices else None
    reply_text = _clean_reply_text(getattr(message, "content", None) if message else None)
    if not reply_text:
        logger.warning(
            "Assistant chat returned empty content (finish_reason=%s)",
            getattr(chat_response.choices[0], "finish_reason", None) if chat_response.choices else None,
        )
        raise RuntimeError("Sarvam chat returned an empty assistant reply.")

    tts_started = time.perf_counter()
    tts_response = await sarvam_client.text_to_speech.convert(
        text=reply_text,
        language_code=lang.code,
        model="bulbul:v4-flash",
        speaker=lang.speaker,
        output_audio_codec="wav",
        enable_preprocessing=True,
    )
    tts_ms = int((time.perf_counter() - tts_started) * 1000)
    audios = getattr(tts_response, "audios", None) or []
    if not audios or not audios[0]:
        raise RuntimeError("Bulbul TTS returned no audio data.")

    total_ms = int((time.perf_counter() - total_started) * 1000)
    return {
        "reply_text": reply_text,
        "audio_base64": audios[0],
        "language_code": lang.code,
        "persona": persona_cfg.id,
        "verdict": verdict,
        "copium_score": copium_score,
        "latency_ms": {
            "prism_ms": prism_ms,
            "chat_ms": chat_ms,
            "tts_ms": tts_ms,
            "total_ms": total_ms,
        },
    }
