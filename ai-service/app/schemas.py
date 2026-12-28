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
    persona: str = "strict_ca"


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


AssistantIntent = Literal["log_expense", "ask_ledger", "judge_impulse", "update_budget"]
AssistantRespondIntent = Literal[
    "log_expense", "ask_ledger", "judge_impulse", "update_budget", "nightly_audit"
]


class AssistantExtractedFields(BaseModel):
    merchant: str | None = None
    amount_inr: float | None = None
    item_cost_inr: float | None = None
    new_daily_limit_inr: float | None = None
    split_note: str | None = None


class AssistantRouteLatencyMs(BaseModel):
    stt_ms: int
    prism_ms: int
    extract_ms: int
    total_ms: int


class AssistantTranscribeAndRouteResponse(BaseModel):
    transcript: str
    detected_language_code: str | None = None
    effective_language_code: str
    intent: AssistantIntent
    intent_confidence: float
    extracted: AssistantExtractedFields
    latency_ms: AssistantRouteLatencyMs


class AssistantRespondRequest(BaseModel):
    intent: AssistantRespondIntent
    transcript: str = Field(..., min_length=1, max_length=500)
    language_code: str = "hi-IN"
    persona: str = "strict_ca"
    daily_budget_inr: float = Field(..., ge=0)
    spent_today_inr: float = Field(..., ge=0)
    remaining_budget_inr: float
    impulse_spent_today_inr: float = Field(default=0.0, ge=0)
    expense_count_today: int = Field(default=0, ge=0)
    streak_days: int = Field(default=0, ge=0)
    item_cost_inr: float | None = Field(default=None, ge=0)
    merchant: str | None = None


class AssistantRespondLatencyMs(BaseModel):
    prism_ms: int
    chat_ms: int
    tts_ms: int
    total_ms: int


class AssistantRespondResponse(BaseModel):
    reply_text: str
    audio_base64: str
    language_code: str
    persona: str
    verdict: Literal["approved", "denied"] | None = None
    copium_score: float | None = None
    latency_ms: AssistantRespondLatencyMs
