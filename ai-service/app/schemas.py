import json
from typing import Any, Literal

from pydantic import BaseModel, Field

REQUIRED_RECEIPT_FIELDS = ("merchant", "amount_inr", "date", "payment_mode")
CRITICAL_RECEIPT_FIELDS = ("merchant", "amount_inr")
PAYMENT_MODE_VALUES = ("upi", "cash", "card", "bank_transfer", "unknown")

RECEIPT_EXTRACTION_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "merchant": {
            "type": "string",
            "description": "Name of the store, restaurant, vendor, or merchant on the receipt.",
        },
        "amount_inr": {
            "type": "number",
            "description": "Final total amount paid in Indian Rupees (INR) as a plain number without currency symbol or commas.",
        },
        "date": {
            "type": "string",
            "description": "Receipt or transaction date normalized strictly to YYYY-MM-DD format.",
        },
        "payment_mode": {
            "type": "string",
            "enum": list(PAYMENT_MODE_VALUES),
            "description": (
                "Payment method normalized to one of: upi (GPay, PhonePe, Paytm, BHIM, QR), "
                "cash, card (credit/debit card, POS), bank_transfer (NetBanking, NEFT, IMPS, RTGS), "
                "or unknown if not mentioned."
            ),
        },
    },
    "required": list(REQUIRED_RECEIPT_FIELDS),
    "additionalProperties": False,
}

# Sarvam doc_ai.extract expects schema as a JSON string, not a dict.
RECEIPT_EXTRACTION_SCHEMA_JSON: str = json.dumps(RECEIPT_EXTRACTION_SCHEMA)


class HealthResponse(BaseModel):
    status: str = "ok"
    service: str = "ai-service"


class ParseReceiptResponse(BaseModel):
    merchant: str | None = None
    amount_inr: float | None = None
    date: str | None = None
    payment_mode: str = "unknown"
    min_confidence: float = 0.0
    needs_review: bool = True
    latency_ms: int


class LanguageInfo(BaseModel):
    code: str
    display_name: str
    native_script: str
    speaker: str


class LanguagesResponse(BaseModel):
    default: str
    languages: list[LanguageInfo]


class ParseVoiceResponse(BaseModel):
    transcript: str
    merchant: str | None = None
    amount_inr: float | None = None
    needs_review: bool
    latency_ms: int


class EvaluateAndRoastRequest(BaseModel):
    merchant: str = Field(..., min_length=1)
    amount_inr: float = Field(..., gt=0)
    daily_budget_inr: float = Field(..., ge=0)
    spent_today_inr: float = Field(..., ge=0)
    language_code: str = "hi-IN"


class RoastLatencyMs(BaseModel):
    prism_ms: int
    chat_ms: int
    tts_ms: int
    total_ms: int


class EvaluateAndRoastResponse(BaseModel):
    category: Literal["essential", "impulse", "recurring"]
    prism_confidence: float
    regret_score: float
    roast_text: str
    audio_base64: str
    latency_ms: RoastLatencyMs
