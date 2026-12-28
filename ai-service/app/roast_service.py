import logging
import re
import time
from typing import Any

from sarvamai import AsyncSarvamAI

from app.config import Settings
from app.languages import LanguageConfig, get_language_config
from app.personas import DEFAULT_PERSONA, PersonaConfig, get_persona_config
from app.security import (
    MAX_MERCHANT_CHARS,
    UNTRUSTED_DATA_INSTRUCTION,
    sanitize_untrusted_text,
    strip_expense_data_tags,
    wrap_expense_data,
)

logger = logging.getLogger(__name__)

VALID_CATEGORIES = ("essential", "impulse", "recurring")

# Keep untrusted transaction data inside `state` only; never interpolate it into criteria.
_PRISM_QUESTIONS: dict[str, Any] = {
    "category": {
        "type": "choice",
        "instructions": "Classify this personal expense into the single best spending category.",
        "criteria": {
            "essential": (
                "Necessary living, pharmacy, medicine, hospital, healthcare, basic groceries, "
                "utility bills, commute, fuel, or mandatory education expenses."
            ),
            "impulse": (
                "Discretionary, unplanned, instant-delivery snacks, cravings, convenience food, "
                "cafes, dining out, entertainment, luxury, or non-essential shopping."
            ),
            "recurring": (
                "Regular subscriptions, memberships, rent, EMIs, insurance premiums, "
                "mobile or broadband recharges, or predictable periodic bills."
            ),
        },
    },
    "regret": {
        "type": "score",
        "instructions": (
            "Rate the financial regret and wastefulness of this expense given the merchant, "
            "amount, and daily budget status."
        ),
        # Ordered strictly lowest -> highest (Sarvam Prism returns 0-indexed expected score 0..4).
        "criteria": [
            "Strict necessity or vital health/living expense with zero regret",
            "Practical, justified spend with minimal regret",
            "Moderate discretionary spend with mild regret",
            "Unnecessary impulse spend or budget strain with high regret",
            "Pure impulse waste or severe overspending with maximum regret",
        ],
    },
}

_QUOTE_WRAP_RE = re.compile(r'^["“”\'‘’]+|["“”\'‘’]+$')


def _build_roast_messages(
    *,
    merchant: str,
    amount_inr: float,
    daily_budget_inr: float,
    spent_today_inr: float,
    category: str,
    regret_score: float,
    lang: LanguageConfig,
    persona: PersonaConfig,
) -> list[dict[str, str]]:
    is_over_budget = spent_today_inr > daily_budget_inr
    over_by = max(0.0, round(spent_today_inr - daily_budget_inr, 2))
    remaining = max(0.0, round(daily_budget_inr - spent_today_inr, 2))

    if category == "essential" and not is_over_budget:
        tone = (
            "Give a brief, warm, encouraging nod acknowledging a smart essential expense "
            "within today's budget."
        )
    else:
        tone = (
            "Deliver a sharp, witty, tough-love financial accountability roast calling out "
            "this impulse spend or budget overshoot."
        )

    if lang.code == "en-IN":
        script_rule = "Write in natural Indian English."
    else:
        script_rule = (
            f"Write all {lang.display_name} words strictly in native {lang.native_script} script "
            f"(NEVER romanized {lang.display_name} transliteration). Short English brand names or "
            "finance words like Swiggy, UPI, or budget may remain in Latin script if natural."
        )

    system_prompt = (
        "You are a concise Indian personal finance enforcer whose reply will be spoken aloud by TTS. "
        f"{persona.prompt_instruction} "
        f"{UNTRUSTED_DATA_INSTRUCTION} "
        f"{tone} "
        f"{script_rule} "
        "Keep it to 1-2 short sentences and strictly under 35 words. "
        "Do not use emojis, markdown, XML tags, bullet points, or quotation marks."
    )

    budget_note = (
        f"Over daily budget by ₹{over_by:g}."
        if is_over_budget
        else f"Within daily budget (₹{remaining:g} left today)."
    )
    expense_block = (
        f"Merchant: {merchant}\n"
        f"Amount: ₹{amount_inr:g}\n"
        f"Daily budget: ₹{daily_budget_inr:g}\n"
        f"Spent today: ₹{spent_today_inr:g}\n"
        f"Status: {budget_note}\n"
        f"Category: {category}\n"
        f"Regret score: {regret_score:.1f}/5"
    )
    user_prompt = (
        f"{wrap_expense_data(expense_block)}\n"
        f"Language: {lang.display_name} ({lang.code})"
    )
    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]


def _clean_roast_text(raw: str | None) -> str:
    if not raw:
        return ""
    cleaned = strip_expense_data_tags(raw)
    cleaned = cleaned.replace("*", "").replace("#", "").strip()
    cleaned = " ".join(cleaned.split())
    return _QUOTE_WRAP_RE.sub("", cleaned).strip()


def _extract_prism_fields(answers: dict[str, Any]) -> tuple[str, float, float]:
    cat_answer = answers["category"]
    regret_answer = answers["regret"]

    raw_choice = str(getattr(cat_answer, "choice", "impulse")).strip().lower()
    category = raw_choice if raw_choice in VALID_CATEGORIES else "impulse"

    # Use calibrated top probability (`probabilities[choice]`), not rescaled `confidence`.
    probs = getattr(cat_answer, "probabilities", None) or {}
    if raw_choice in probs:
        top_prob = float(probs[raw_choice])
    elif probs:
        top_prob = max(float(v) for v in probs.values())
    else:
        top_prob = float(getattr(cat_answer, "confidence", 0.0))
    prism_confidence = round(max(0.0, min(1.0, top_prob)), 4)

    # Prism score is 0-indexed expected level (0..4 for 5 levels); shift to requested 1..5 scale.
    raw_score = float(getattr(regret_answer, "score", 2.0))
    regret_score = round(max(1.0, min(5.0, raw_score + 1.0)), 2)

    return category, prism_confidence, regret_score


async def evaluate_and_roast(
    *,
    merchant: str,
    amount_inr: float,
    daily_budget_inr: float,
    spent_today_inr: float,
    language_code: str,
    settings: Settings,
    persona: str = DEFAULT_PERSONA,
    client: AsyncSarvamAI | None = None,
) -> dict[str, Any]:
    """Run Prism classification/regret scoring, 105B native-script roast, and Bulbul v4 TTS."""
    total_started = time.perf_counter()
    lang = get_language_config(language_code)
    persona_cfg = get_persona_config(persona)
    safe_merchant = sanitize_untrusted_text(merchant, MAX_MERCHANT_CHARS) or "Unknown Merchant"
    sarvam_client = client or AsyncSarvamAI(api_subscription_key=settings.sarvam_api_key)

    # Step A: Single Sarvam Prism call with both category (choice) and regret (score) questions.
    prism_state = {
        "merchant": safe_merchant,
        "amount_inr": amount_inr,
        "daily_budget_inr": daily_budget_inr,
        "spent_today_inr": spent_today_inr,
        "over_budget_by_inr": max(0.0, round(spent_today_inr - daily_budget_inr, 2)),
        "is_over_budget": spent_today_inr > daily_budget_inr,
    }
    prism_started = time.perf_counter()
    prism_response = await sarvam_client.decisions.create(
        model="sarvam-prism",
        state=prism_state,
        questions=_PRISM_QUESTIONS,
    )
    prism_ms = int((time.perf_counter() - prism_started) * 1000)
    category, prism_confidence, regret_score = _extract_prism_fields(prism_response.answers)

    # Step B: Sarvam 105B Conversations roast/nod in native script.
    # Omit max_tokens so reasoning/budget never truncates `content` to None.
    chat_started = time.perf_counter()
    chat_response = await sarvam_client.chat.completions(
        model="sarvam-105b-conversations",
        messages=_build_roast_messages(
            merchant=safe_merchant,
            amount_inr=amount_inr,
            daily_budget_inr=daily_budget_inr,
            spent_today_inr=spent_today_inr,
            category=category,
            regret_score=regret_score,
            lang=lang,
            persona=persona_cfg,
        ),
    )
    chat_ms = int((time.perf_counter() - chat_started) * 1000)
    message = chat_response.choices[0].message if chat_response.choices else None
    roast_text = _clean_roast_text(getattr(message, "content", None) if message else None)
    if not roast_text:
        logger.warning(
            "Sarvam chat returned empty content (finish_reason=%s)",
            getattr(chat_response.choices[0], "finish_reason", None) if chat_response.choices else None,
        )
        raise RuntimeError("Sarvam chat returned an empty roast message.")

    # Step C: Bulbul v4 Flash TTS returning base64-encoded WAV.
    tts_started = time.perf_counter()
    tts_response = await sarvam_client.text_to_speech.convert(
        text=roast_text,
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
        "category": category,
        "prism_confidence": prism_confidence,
        "regret_score": regret_score,
        "roast_text": roast_text,
        "audio_base64": audios[0],
        "latency_ms": {
            "prism_ms": prism_ms,
            "chat_ms": chat_ms,
            "tts_ms": tts_ms,
            "total_ms": total_ms,
        },
    }
