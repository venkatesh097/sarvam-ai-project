import argparse
import json
import mimetypes
import sys
import time
from pathlib import Path

import httpx

from app.config import get_settings

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".pdf"}
_SAMPLES_ROOT = Path(__file__).resolve().parent.parent / "samples"
DEFAULT_SAMPLES_DIR = (
    _SAMPLES_ROOT / "receipts"
    if (_SAMPLES_ROOT / "receipts").is_dir()
    else _SAMPLES_ROOT
)
DEFAULT_ENDPOINT = "http://127.0.0.1:8000/ai/parse-receipt"
FIELD_ORDER = ("merchant", "amount_inr", "date", "payment_mode")


def _format_table(rows: list[tuple[str, str, str, str, str]]) -> str:
    headers = ("File", "Status", "Latency (ms)", "Field Confidences", "Extracted JSON")
    all_rows = [headers, *rows]
    widths = [max(len(row[i]) for row in all_rows) for i in range(len(headers))]

    def fmt_row(row: tuple[str, str, str, str, str]) -> str:
        return " | ".join(cell.ljust(widths[i]) for i, cell in enumerate(row))

    separator = "-+-".join("-" * w for w in widths)
    lines = [fmt_row(headers), separator]
    lines.extend(fmt_row(row) for row in rows)
    return "\n".join(lines)


def _format_confidences(header_value: str | None) -> str:
    if not header_value:
        return "-"
    try:
        parsed = json.loads(header_value)
    except json.JSONDecodeError:
        return header_value
    if not isinstance(parsed, dict):
        return "-"
    parts = []
    for field in FIELD_ORDER:
        if field in parsed:
            val = parsed[field]
            parts.append(f"{field}={val:.2f}" if isinstance(val, (int, float)) else f"{field}={val}")
    return ", ".join(parts) if parts else "-"


def _guess_mime(path: Path) -> str:
    guessed, _ = mimetypes.guess_type(str(path))
    if guessed:
        return guessed
    return "application/octet-stream"


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Send all receipt images in ../samples/receipts (or ../samples) to POST /ai/parse-receipt."
    )
    parser.add_argument("--url", default=DEFAULT_ENDPOINT, help="Endpoint URL")
    parser.add_argument(
        "--samples-dir",
        type=Path,
        default=DEFAULT_SAMPLES_DIR,
        help="Directory containing sample receipt images",
    )
    parser.add_argument("--language", default="en-IN", help="BCP-47 language code")
    parser.add_argument(
        "--timeout",
        type=float,
        default=60.0,
        help="HTTP request timeout in seconds per file",
    )
    parser.add_argument(
        "--api-key",
        default=None,
        help="X-Internal-API-Key header value (defaults to INTERNAL_API_KEY from .env)",
    )
    args = parser.parse_args()
    internal_api_key = args.api_key or get_settings().internal_api_key
    auth_headers = {"X-Internal-API-Key": internal_api_key}

    samples_dir: Path = args.samples_dir.resolve()
    if not samples_dir.exists() or not samples_dir.is_dir():
        print(f"Samples directory not found: {samples_dir}")
        return 1

    files = sorted(
        p for p in samples_dir.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    )
    if not files:
        print(f"No receipt files ({', '.join(sorted(SUPPORTED_EXTENSIONS))}) found in {samples_dir}")
        return 1

    rows: list[tuple[str, str, str, str, str]] = []
    latencies: list[int] = []
    review_count = 0

    with httpx.Client(timeout=args.timeout, headers=auth_headers) as client:
        for path in files:
            mime_type = _guess_mime(path)
            started = time.perf_counter()
            try:
                with path.open("rb") as f:
                    resp = client.post(
                        args.url,
                        files={"file": (path.name, f, mime_type)},
                        data={"language": args.language},
                    )
                client_ms = int((time.perf_counter() - started) * 1000)
                conf_summary = _format_confidences(resp.headers.get("X-Field-Confidences"))

                if resp.status_code == 200:
                    payload = resp.json()
                    latency_int = int(payload.get("latency_ms", client_ms))
                    latencies.append(latency_int)
                    if payload.get("needs_review"):
                        review_count += 1
                    latency = str(latency_int)
                    compact = json.dumps(payload, ensure_ascii=False)
                else:
                    latency = str(client_ms)
                    compact = resp.text.strip().replace("\n", " ")

                rows.append((path.name, str(resp.status_code), latency, conf_summary, compact))
            except httpx.ConnectError as exc:
                print(f"Failed to connect to {args.url}. Is the FastAPI server running? ({exc})")
                return 1
            except httpx.HTTPError as exc:
                client_ms = int((time.perf_counter() - started) * 1000)
                rows.append((path.name, "ERR", str(client_ms), "-", str(exc)))

    print(_format_table(rows))
    if latencies:
        avg_ms = sum(latencies) // len(latencies)
        print(
            f"\nSummary: {len(latencies)}/{len(files)} succeeded | "
            f"avg latency: {avg_ms} ms | needs_review: {review_count}"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
