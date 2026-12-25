import asyncio
import io
import re
import time
from datetime import datetime
from typing import Any

from sarvamai import AsyncSarvamAI

from app.config import Settings
from app.schemas import (
    CRITICAL_RECEIPT_FIELDS,
    PAYMENT_MODE_VALUES,
    RECEIPT_EXTRACTION_SCHEMA_JSON,
    REQUIRED_RECEIPT_FIELDS,
)

TERMINAL_STATUSES = {"completed", "partially_completed", "failed", "rejected"}
SUCCESS_STATUSES = {"completed", "partially_completed"}

_ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_DATE_FORMATS = (
    "%Y-%m-%d",
    "%d/%m/%Y",
    "%d-%m-%Y",
    "%d.%m.%Y",
    "%d/%m/%y",
    "%d-%m-%y",
    "%d %b %Y",
    "%d %B %Y",
    "%d-%b-%Y",
    "%d-%B-%Y",
    "%b %d, %Y",
    "%B %d, %Y",
    "%Y/%m/%d",
)

# Order matters: check UPI and bank_transfer keywords before generic words.
_PAYMENT_MODE_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    (
        "upi",
        re.compile(
            r"\b(upi|gpay|google\s*pay|phone\s*pe|paytm|bhim|qr|vpa|razorpay\s*upi)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "bank_transfer",
        re.compile(
            r"\b(bank[\s_-]*transfer|net[\s_-]*banking|neft|imps|rtgs|wire|ecs|nach|cheque|check|bank)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "card",
        re.compile(
            r"\b(card|credit|debit|visa|master\s*card|rupay|amex|pos|tap|cc|dc)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "cash",
        re.compile(r"\b(cash|cod|currency|notes?)\b", re.IGNORECASE),
    ),
)


class DocAiJobError(RuntimeError):
    """Raised when a Sarvam Document AI job fails or is rejected."""


def _clean_str(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _parse_amount(value: Any) -> float | None:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return round(float(value), 2)

    cleaned = str(value).strip()
    cleaned = re.sub(r"(?i)^(rs\.?|inr)\s*", "", cleaned)
    cleaned = cleaned.replace("₹", "").replace(",", "").strip()
    if not cleaned:
        return None
    try:
        return round(float(cleaned), 2)
    except ValueError:
        return None


def _normalize_date(raw_value: Any, annotation: Any) -> str | None:
    # Prefer Sarvam's normalized_value annotation when already in YYYY-MM-DD.
    if isinstance(annotation, dict):
        normalized = _clean_str(annotation.get("normalized_value"))
        if normalized and _ISO_DATE_RE.match(normalized):
            return normalized

    text = _clean_str(raw_value)
    if not text:
        return None

    # Handle ISO timestamps like 2026-12-25T14:30:00Z.
    date_prefix = text[:10]
    if _ISO_DATE_RE.match(date_prefix):
        try:
            return datetime.strptime(date_prefix, "%Y-%m-%d").strftime("%Y-%m-%d")
        except ValueError:
            pass

    for fmt in _DATE_FORMATS:
        try:
            return datetime.strptime(text, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def normalize_payment_mode(value: Any) -> str:
    """Map raw payment mode text (or null) cleanly into the strict SPEC enum."""
    raw = _clean_str(value)
    if not raw:
        return "unknown"

    lowered = raw.lower()
    if lowered in PAYMENT_MODE_VALUES:
        return lowered

    for canonical, pattern in _PAYMENT_MODE_PATTERNS:
        if pattern.search(lowered):
            return canonical
    return "unknown"


def _field_confidence(annotations: dict[str, Any], field: str, is_present: bool) -> float:
    if not is_present:
        return 0.0
    entry = annotations.get(field)
    if not isinstance(entry, dict):
        return 0.0
    raw_conf = entry.get("confidence")
    if raw_conf is None or isinstance(raw_conf, bool):
        return 0.0
    try:
        conf = float(raw_conf)
    except (TypeError, ValueError):
        return 0.0
    return round(max(0.0, min(1.0, conf)), 4)


def _extract_job_error(status_response: Any) -> str:
    error = getattr(status_response, "error", None)
    if error is not None:
        message = getattr(error, "message", None)
        code = getattr(error, "code", None)
        if code and message:
            return f"{code}: {message}"
        if message:
            return str(message)
    return f"Doc AI job ended with status '{getattr(status_response, 'status', 'unknown')}'"


def normalize_extraction_result(
    result: dict[str, Any],
    annotations: dict[str, Any],
    confidence_threshold: float,
) -> tuple[dict[str, Any], dict[str, float]]:
    merchant = _clean_str(result.get("merchant"))
    amount_inr = _parse_amount(result.get("amount_inr"))
    date = _normalize_date(result.get("date"), annotations.get("date"))
    raw_payment_mode = _clean_str(result.get("payment_mode"))
    payment_mode = normalize_payment_mode(raw_payment_mode)

    parsed = {
        "merchant": merchant,
        "amount_inr": amount_inr,
        "date": date,
        "payment_mode": payment_mode,
    }

    # Preserve individual confidences for transparency (use raw presence for payment_mode).
    field_presence = {
        "merchant": merchant is not None,
        "amount_inr": amount_inr is not None,
        "date": date is not None,
        "payment_mode": raw_payment_mode is not None,
    }
    field_confidences = {
        field: _field_confidence(annotations, field, field_presence[field])
        for field in REQUIRED_RECEIPT_FIELDS
    }

    # Gate min_confidence and needs_review strictly on critical fields.
    missing_critical = any(parsed[field] is None for field in CRITICAL_RECEIPT_FIELDS)
    critical_confidences = [field_confidences[field] for field in CRITICAL_RECEIPT_FIELDS]
    min_confidence = round(min(critical_confidences), 4)
    needs_review = missing_critical or min_confidence < confidence_threshold

    return (
        {
            **parsed,
            "min_confidence": min_confidence,
            "needs_review": needs_review,
        },
        field_confidences,
    )


async def extract_receipt(
    *,
    file_bytes: bytes,
    filename: str,
    content_type: str,
    language: str,
    settings: Settings,
    client: AsyncSarvamAI | None = None,
) -> tuple[dict[str, Any], dict[str, float]]:
    """Submit a receipt to Sarvam Document AI Extract, poll asynchronously, and normalize fields."""
    sarvam_client = client or AsyncSarvamAI(api_subscription_key=settings.sarvam_api_key)

    job = await sarvam_client.doc_ai.extract(
        file=[(filename, io.BytesIO(file_bytes), content_type)],
        schema=RECEIPT_EXTRACTION_SCHEMA_JSON,
        language=language.strip() or "en-IN",
        output_format="json",
        mode="basic",
    )

    deadline = time.monotonic() + settings.doc_ai_max_poll_seconds
    while True:
        status_response = await sarvam_client.doc_ai.get_status(job_id=job.job_id)
        status = (getattr(status_response, "status", "") or "").lower()

        if status in TERMINAL_STATUSES:
            break
        if time.monotonic() >= deadline:
            raise TimeoutError(
                f"Sarvam Doc AI job {job.job_id} did not finish within {settings.doc_ai_max_poll_seconds}s"
            )
        await asyncio.sleep(settings.doc_ai_poll_interval_seconds)

    if status not in SUCCESS_STATUSES:
        raise DocAiJobError(_extract_job_error(status_response))

    results = await sarvam_client.doc_ai.get_results(job_id=job.job_id)
    result_data = getattr(results, "result", None) or {}
    annotations_data = getattr(results, "annotations", None) or {}

    return normalize_extraction_result(
        result=result_data,
        annotations=annotations_data,
        confidence_threshold=settings.doc_ai_confidence_threshold,
    )
