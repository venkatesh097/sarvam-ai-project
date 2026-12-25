import json
from typing import Any

from pydantic import BaseModel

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
