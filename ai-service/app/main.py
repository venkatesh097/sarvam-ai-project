import json
import logging
import time

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sarvamai.core.api_error import ApiError

from app.config import Settings, get_settings
from app.doc_ai_service import DocAiJobError, extract_receipt
from app.languages import DEFAULT_LANGUAGE_CODE, list_languages
from app.roast_service import evaluate_and_roast
from app.schemas import (
    EvaluateAndRoastRequest,
    EvaluateAndRoastResponse,
    HealthResponse,
    LanguagesResponse,
    ParseReceiptResponse,
    ParseVoiceResponse,
)
from app.security import (
    MAX_RECEIPT_BYTES,
    MAX_VOICE_BYTES,
    PayloadTooLargeError,
    detect_receipt_mime_type,
    require_internal_api_key,
)
from app.voice_service import parse_voice_expense, validate_audio_payload

logger = logging.getLogger(__name__)

app = FastAPI(title="Sarvam AI Service", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().parsed_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "OPTIONS"],
    allow_headers=["Content-Type", "X-Internal-API-Key"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


def _require_api_key() -> Settings:
    settings = get_settings()
    if not settings.sarvam_api_key.strip():
        logger.error("SARVAM_API_KEY is not configured in environment.")
        raise HTTPException(status_code=500, detail="Service configuration error.")
    return settings


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(status="ok", service="ai-service")


@app.get(
    "/ai/languages",
    response_model=LanguagesResponse,
    dependencies=[Depends(require_internal_api_key)],
)
async def get_languages() -> LanguagesResponse:
    return LanguagesResponse(default=DEFAULT_LANGUAGE_CODE, languages=list_languages())


@app.post(
    "/ai/parse-receipt",
    response_model=ParseReceiptResponse,
    dependencies=[Depends(require_internal_api_key)],
)
async def parse_receipt(
    response: Response,
    file: UploadFile = File(...),
    language: str = Form("en-IN"),
) -> ParseReceiptResponse:
    started_at = time.perf_counter()
    settings = _require_api_key()

    filename = file.filename or "receipt"
    file_bytes = await file.read(MAX_RECEIPT_BYTES + 1)
    try:
        # Validate actual file magic bytes and byte cap; never trust client Content-Type/extension.
        content_type = detect_receipt_mime_type(file_bytes)
    except PayloadTooLargeError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    try:
        extracted, field_confidences = await extract_receipt(
            file_bytes=file_bytes,
            filename=filename,
            content_type=content_type,
            language=language.strip() or "en-IN",
            settings=settings,
        )
    except DocAiJobError:
        logger.warning("Sarvam Doc AI job failed", exc_info=True)
        raise HTTPException(status_code=502, detail="Document AI processing failed.")
    except TimeoutError:
        logger.warning("Sarvam Doc AI job timed out", exc_info=True)
        raise HTTPException(status_code=504, detail="Document AI processing timed out.")
    except ApiError as exc:
        logger.warning("Sarvam API error in parse-receipt (status=%s): %s", exc.status_code, exc.body)
        raise HTTPException(status_code=502, detail="Upstream AI service request failed.")
    except Exception:
        logger.exception("Unexpected error while parsing receipt")
        raise HTTPException(status_code=500, detail="Internal server error.")

    # Expose per-field confidence scores in a header without altering the SPEC JSON body.
    response.headers["X-Field-Confidences"] = json.dumps(
        field_confidences, separators=(",", ":")
    )
    latency_ms = int((time.perf_counter() - started_at) * 1000)
    return ParseReceiptResponse(**extracted, latency_ms=latency_ms)


@app.post(
    "/ai/parse-voice",
    response_model=ParseVoiceResponse,
    dependencies=[Depends(require_internal_api_key)],
)
async def parse_voice(file: UploadFile = File(...)) -> ParseVoiceResponse:
    settings = _require_api_key()

    filename = file.filename or "voice.wav"
    audio_bytes = await file.read(MAX_VOICE_BYTES + 1)
    try:
        content_type = validate_audio_payload(audio_bytes, filename=filename)
    except PayloadTooLargeError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    try:
        result = await parse_voice_expense(
            audio_bytes=audio_bytes,
            filename=filename,
            content_type=content_type,
            settings=settings,
        )
    except ApiError as exc:
        logger.warning("Sarvam API error in parse-voice (status=%s): %s", exc.status_code, exc.body)
        raise HTTPException(status_code=502, detail="Upstream AI service request failed.")
    except Exception:
        logger.exception("Unexpected error while parsing voice expense")
        raise HTTPException(status_code=500, detail="Internal server error.")

    return ParseVoiceResponse(**result)


@app.post(
    "/ai/evaluate-and-roast",
    response_model=EvaluateAndRoastResponse,
    dependencies=[Depends(require_internal_api_key)],
)
async def evaluate_and_roast_endpoint(
    payload: EvaluateAndRoastRequest,
) -> EvaluateAndRoastResponse:
    settings = _require_api_key()
    merchant = payload.merchant.strip()
    if not merchant:
        raise HTTPException(status_code=400, detail="merchant must not be empty.")

    try:
        result = await evaluate_and_roast(
            merchant=merchant,
            amount_inr=payload.amount_inr,
            daily_budget_inr=payload.daily_budget_inr,
            spent_today_inr=payload.spent_today_inr,
            language_code=payload.language_code,
            settings=settings,
        )
    except ApiError as exc:
        logger.warning(
            "Sarvam API error in evaluate-and-roast (status=%s): %s",
            exc.status_code,
            exc.body,
        )
        raise HTTPException(status_code=502, detail="Upstream AI service request failed.")
    except Exception:
        logger.exception("Unexpected error while evaluating expense")
        raise HTTPException(status_code=500, detail="Internal server error.")

    return EvaluateAndRoastResponse(**result)
