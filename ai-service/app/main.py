import json
import logging
import mimetypes
import time
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Response, UploadFile
from sarvamai.core.api_error import ApiError

from app.config import get_settings
from app.doc_ai_service import DocAiJobError, extract_receipt
from app.schemas import HealthResponse, ParseReceiptResponse

logger = logging.getLogger(__name__)

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/tiff",
    "application/pdf",
}
EXTENSION_MIME_FALLBACK = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".tif": "image/tiff",
    ".tiff": "image/tiff",
    ".pdf": "application/pdf",
}

app = FastAPI(title="Sarvam AI Service", version="0.1.0")


def _resolve_content_type(upload: UploadFile) -> str:
    content_type = (upload.content_type or "").split(";")[0].strip().lower()
    if content_type in ALLOWED_CONTENT_TYPES:
        return content_type

    suffix = Path(upload.filename or "").suffix.lower()
    if suffix in EXTENSION_MIME_FALLBACK:
        return EXTENSION_MIME_FALLBACK[suffix]

    guessed, _ = mimetypes.guess_type(upload.filename or "")
    if guessed and guessed.lower() in ALLOWED_CONTENT_TYPES:
        return guessed.lower()

    raise HTTPException(
        status_code=400,
        detail=(
            f"Unsupported file type '{content_type or suffix or 'unknown'}'. "
            "Supported formats: JPEG, PNG, TIFF, PDF."
        ),
    )


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(status="ok", service="ai-service")


@app.post("/ai/parse-receipt", response_model=ParseReceiptResponse)
async def parse_receipt(
    response: Response,
    file: UploadFile = File(...),
    language: str = Form("en-IN"),
) -> ParseReceiptResponse:
    started_at = time.perf_counter()
    settings = get_settings()

    if not settings.sarvam_api_key.strip():
        raise HTTPException(
            status_code=500,
            detail="SARVAM_API_KEY is not configured. Set it in ai-service/.env.",
        )

    content_type = _resolve_content_type(file)
    filename = file.filename or "receipt"
    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        extracted, field_confidences = await extract_receipt(
            file_bytes=file_bytes,
            filename=filename,
            content_type=content_type,
            language=language.strip() or "en-IN",
            settings=settings,
        )
    except DocAiJobError as exc:
        logger.warning("Sarvam Doc AI job failed: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except TimeoutError as exc:
        logger.warning("Sarvam Doc AI job timed out: %s", exc)
        raise HTTPException(status_code=504, detail=str(exc)) from exc
    except ApiError as exc:
        logger.warning("Sarvam API error (status=%s): %s", exc.status_code, exc.body)
        raise HTTPException(
            status_code=502,
            detail=f"Sarvam API error (status {exc.status_code}): {exc.body}",
        ) from exc
    except Exception as exc:
        logger.exception("Unexpected error while parsing receipt")
        raise HTTPException(
            status_code=500,
            detail="Unexpected error while parsing receipt.",
        ) from exc

    # Expose per-field confidence scores in a header without altering the SPEC JSON body.
    response.headers["X-Field-Confidences"] = json.dumps(
        field_confidences, separators=(",", ":")
    )
    latency_ms = int((time.perf_counter() - started_at) * 1000)
    return ParseReceiptResponse(**extracted, latency_ms=latency_ms)
