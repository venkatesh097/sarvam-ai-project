import io
import json
import logging
import math
import re
import time
import wave
from pathlib import Path
from typing import Any

from sarvamai import AsyncSarvamAI

from app.config import Settings
from app.security import (
    MAX_TRANSCRIPT_CHARS,
    MAX_VOICE_BYTES,
    UNTRUSTED_DATA_INSTRUCTION,
    detect_voice_mime_type,
    sanitize_untrusted_text,
    wrap_expense_data,
)

logger = logging.getLogger(__name__)

# saaras:v4 REST supports audio up to 30 seconds.
MAX_AUDIO_SECONDS = 30.0
MAX_AUDIO_BYTES = MAX_VOICE_BYTES  # 5 MB upper bound for uploaded voice clips

SUPPORTED_AUDIO_EXTENSIONS: dict[str, str] = {
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".ogg": "audio/ogg",
    ".opus": "audio/opus",
    ".webm": "audio/webm",
}

ALLOWED_AUDIO_CONTENT_TYPES: dict[str, str] = {
    "audio/wav": "audio/wav",
    "audio/x-wav": "audio/wav",
    "audio/wave": "audio/wav",
    "audio/mpeg": "audio/mpeg",
    "audio/mp3": "audio/mpeg",
    "audio/mp4": "audio/mp4",
    "audio/m4a": "audio/mp4",
    "audio/x-m4a": "audio/mp4",
    "audio/ogg": "audio/ogg",
    "application/ogg": "audio/ogg",
    "audio/opus": "audio/opus",
    "audio/webm": "audio/webm",
    "video/webm": "audio/webm",
}

VOICE_KEYTERMS: list[str] = [
    "Swiggy",
    "Zomato",
    "GPay",
    "PhonePe",
    "Paytm",
    "UPI",
    "Zepto",
    "Blinkit",
    "Chai",
    "Auto",
    "Biryani",
    "Maggi",
    "Uber",
    "Ola",
    "Rapido",
]

_EXTRACTION_SYSTEM_PROMPT = (
    "You extract a single personal expense record (the speaker's own share) from a short code-mixed Indian voice transcript. "
    f"{UNTRUSTED_DATA_INSTRUCTION} "
    "Return ONLY a valid JSON object with exactly two keys: \"merchant\" and \"amount_inr\". "
    "Rules:\n"
    "- Standard single-person expense: \"merchant\" is a short label for the store, vendor, app, or items "
    "(if multiple items appear, join briefly like \"Auto & Chai\"); \"amount_inr\" is the total amount spent in INR "
    "(if multiple personal amounts appear in one utterance, sum them, e.g., Auto ₹80 and chai ₹20 -> 100.0).\n"
    "- Group-split bill: when the transcript describes splitting a bill among N people "
    "(e.g., \"Paid 1200 for dinner split among 4 friends\" -> 1200 / 4 = 300.0, or "
    "\"600 ka bill 3 logon mein divide kiya\" -> 600 / 3 = 200.0), calculate ONLY the speaker's personal share "
    "(rounded to 2 decimal places) in \"amount_inr\", and format \"merchant\" with the split count like "
    "\"Dinner (Split 1/4)\" or \"Bill (Split 1/3)\". "
    "If it says \"split equally with a friend\" (or \"with 1 friend\"), treat N as 2. "
    "If the speaker explicitly states their own share amount, use that share directly.\n"
    "- If the merchant/label is unclear, set \"merchant\" to null. "
    "If no valid amount is mentioned, set \"amount_inr\" to null.\n"
    "- Output raw JSON only, with no markdown fences or extra text."
)

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*(.*?)\s*```$", re.DOTALL | re.IGNORECASE)


def resolve_audio_content_type(filename: str | None, content_type: str | None) -> str:
    """Validate audio format and return a normalized MIME type for saaras:v4."""
    normalized_ct = (content_type or "").split(";")[0].strip().lower()
    if normalized_ct in ALLOWED_AUDIO_CONTENT_TYPES:
        return ALLOWED_AUDIO_CONTENT_TYPES[normalized_ct]

    suffix = Path(filename or "").suffix.lower()
    if suffix in SUPPORTED_AUDIO_EXTENSIONS:
        return SUPPORTED_AUDIO_EXTENSIONS[suffix]

    allowed_exts = ", ".join(sorted(SUPPORTED_AUDIO_EXTENSIONS))
    raise ValueError(
        f"Unsupported audio format '{normalized_ct or suffix or 'unknown'}'. "
        f"Supported formats: {allowed_exts}."
    )


def validate_audio_payload(
    audio_bytes: bytes,
    content_type: str | None = None,
    filename: str | None = None,
) -> str:
    """Enforce magic bytes, 5 MB size cap, and 30s PCM WAV duration limit; return sniffed MIME."""
    sniffed_mime = detect_voice_mime_type(audio_bytes, filename=filename)
    if sniffed_mime == "audio/wav":
        try:
            with wave.open(io.BytesIO(audio_bytes), "rb") as wav_file:
                framerate = wav_file.getframerate()
                if framerate > 0:
                    duration = wav_file.getnframes() / float(framerate)
                    if duration > MAX_AUDIO_SECONDS + 0.5:
                        raise ValueError(
                            f"Audio duration ({duration:.1f}s) exceeds the "
                            f"{int(MAX_AUDIO_SECONDS)}s saaras:v4 REST limit."
                        )
        except wave.Error:
            # Non-PCM or malformed container: let Sarvam STT validate it directly.
            pass
    return sniffed_mime


def _parse_amount(value: Any) -> float | None:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        amount = float(value)
    else:
        cleaned = re.sub(r"(?i)^(rs\.?|inr)\s*", "", str(value).strip())
        cleaned = cleaned.replace("₹", "").replace(",", "").strip()
        if not cleaned:
            return None
        try:
            amount = float(cleaned)
        except ValueError:
            return None
    if not math.isfinite(amount):
        return None
    return round(amount, 2)


def _clean_merchant(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _parse_expense_json(raw_text: str | None) -> tuple[str | None, float | None, bool]:
    """Parse {"merchant", "amount_inr"} from model output. Returns (merchant, amount, ok)."""
    if not raw_text:
        return None, None, False

    candidate = raw_text.strip()
    fenced = _CODE_FENCE_RE.match(candidate)
    if fenced:
        candidate = fenced.group(1).strip()

    try:
        data = json.loads(candidate)
    except json.JSONDecodeError:
        return None, None, False

    if not isinstance(data, dict):
        return None, None, False

    merchant = _clean_merchant(data.get("merchant"))
    amount_inr = _parse_amount(data.get("amount_inr"))
    return merchant, amount_inr, True


async def parse_voice_expense(
    *,
    audio_bytes: bytes,
    filename: str,
    content_type: str,
    settings: Settings,
    client: AsyncSarvamAI | None = None,
) -> dict[str, Any]:
    """Transcribe a voice note with saaras:v4 and extract merchant + amount via sarvam-105b."""
    started_at = time.perf_counter()
    sarvam_client = client or AsyncSarvamAI(api_subscription_key=settings.sarvam_api_key)

    stt_response = await sarvam_client.speech_to_text.transcribe(
        file=(filename, io.BytesIO(audio_bytes), content_type),
        model="saaras:v4",
        mode="codemix",
        keyterms=VOICE_KEYTERMS,
    )
    transcript = (getattr(stt_response, "transcript", "") or "").strip()

    if not transcript:
        return {
            "transcript": "",
            "merchant": None,
            "amount_inr": None,
            "needs_review": True,
            "latency_ms": int((time.perf_counter() - started_at) * 1000),
        }

    # Sanitize and delimit untrusted transcript before passing to Sarvam 105B.
    safe_transcript = sanitize_untrusted_text(transcript, MAX_TRANSCRIPT_CHARS)
    if not safe_transcript:
        return {
            "transcript": transcript,
            "merchant": None,
            "amount_inr": None,
            "needs_review": True,
            "latency_ms": int((time.perf_counter() - started_at) * 1000),
        }

    # Note: Sarvam Python SDK uses client.chat.completions(...), never .create().
    chat_response = await sarvam_client.chat.completions(
        model="sarvam-105b-conversations",
        messages=[
            {"role": "system", "content": _EXTRACTION_SYSTEM_PROMPT},
            {
                "role": "user",
                "content": f"Transcript:\n{wrap_expense_data(safe_transcript)}",
            },
        ],
        response_format={"type": "json_object"},
    )
    message = chat_response.choices[0].message if chat_response.choices else None
    raw_content = getattr(message, "content", None) if message is not None else None
    if raw_content is None and message is not None:
        logger.warning(
            "Chat extraction returned content=None (finish_reason=%s)",
            getattr(chat_response.choices[0], "finish_reason", None),
        )

    merchant, amount_inr, parse_ok = _parse_expense_json(raw_content)
    needs_review = (not parse_ok) or amount_inr is None or amount_inr <= 0

    return {
        "transcript": transcript,
        "merchant": merchant,
        "amount_inr": amount_inr,
        "needs_review": needs_review,
        "latency_ms": int((time.perf_counter() - started_at) * 1000),
    }
