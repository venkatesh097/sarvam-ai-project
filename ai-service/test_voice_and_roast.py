import argparse
import base64
import io
import json
import sys
import wave
from pathlib import Path

import httpx
from sarvamai import SarvamAI

from app.config import get_settings
from app.languages import get_language_config
from app.voice_service import SUPPORTED_AUDIO_EXTENSIONS

BASE_DIR = Path(__file__).resolve().parent
VOICE_SAMPLES_DIR = BASE_DIR.parent / "samples" / "voice"
DEFAULT_BASE_URL = "http://127.0.0.1:8000"
SYNTH_VOICE_TEXT = "भाई अभी ऑटो वाले को 80 रुपये और चाय के 20 रुपये दिए"

EXPECTED_ROAST_KEYS = {
    "category",
    "prism_confidence",
    "regret_score",
    "roast_text",
    "audio_base64",
    "latency_ms",
}
EXPECTED_ROAST_LATENCY_KEYS = {"prism_ms", "chat_ms", "tts_ms", "total_ms"}
EXPECTED_VOICE_KEYS = {"transcript", "merchant", "amount_inr", "needs_review", "latency_ms"}


def _configure_utf8_stdout() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def _has_script_range(text: str, start: int, end: int) -> bool:
    return any(start <= ord(ch) <= end for ch in text)


def _save_and_verify_wav(audio_base64: str, output_path: Path) -> tuple[int, float]:
    raw_bytes = base64.b64decode(audio_base64)
    if not raw_bytes.startswith(b"RIFF") or raw_bytes[8:12] != b"WAVE":
        raise ValueError(f"Decoded audio is not a valid WAV container ({len(raw_bytes)} bytes).")

    with wave.open(io.BytesIO(raw_bytes), "rb") as wav_file:
        framerate = wav_file.getframerate()
        duration_s = wav_file.getnframes() / float(framerate) if framerate else 0.0

    output_path.write_bytes(raw_bytes)
    return len(raw_bytes), round(duration_s, 2)


def _run_roast_scenario(
    client: httpx.Client,
    *,
    base_url: str,
    label: str,
    payload: dict,
    output_wav: Path,
    script_check: tuple[str, int, int],
) -> bool:
    print(f"\n=== {label} ===")
    resp = client.post(f"{base_url}/ai/evaluate-and-roast", json=payload)
    print(f"HTTP {resp.status_code}")
    if resp.status_code != 200:
        print(resp.text)
        return False

    data = resp.json()
    missing_keys = EXPECTED_ROAST_KEYS - set(data)
    missing_latency = EXPECTED_ROAST_LATENCY_KEYS - set(data.get("latency_ms", {}))
    if missing_keys or missing_latency:
        print(f"Contract mismatch: missing={missing_keys}, missing_latency={missing_latency}")
        return False

    wav_size, duration_s = _save_and_verify_wav(data["audio_base64"], output_wav)
    script_name, start_cp, end_cp = script_check
    has_native_script = _has_script_range(data["roast_text"], start_cp, end_cp)

    print(f"Category:         {data['category']} (confidence={data['prism_confidence']})")
    print(f"Regret score:     {data['regret_score']} / 5")
    print(f"Roast text:       {data['roast_text']}")
    print(f"Has {script_name}: {has_native_script}")
    print(f"WAV saved:        {output_wav} ({wav_size} bytes, {duration_s}s)")
    print(f"Latency (ms):     {json.dumps(data['latency_ms'])}")
    return has_native_script and wav_size > 44


def _prepare_voice_sample() -> tuple[Path, str]:
    if VOICE_SAMPLES_DIR.is_dir():
        existing = sorted(
            p for p in VOICE_SAMPLES_DIR.iterdir()
            if p.is_file() and p.suffix.lower() in SUPPORTED_AUDIO_EXTENSIONS
        )
        if existing:
            chosen = existing[0]
            return chosen, SUPPORTED_AUDIO_EXTENSIONS[chosen.suffix.lower()]

    settings = get_settings()
    if not settings.sarvam_api_key.strip():
        raise RuntimeError("SARVAM_API_KEY is missing; cannot synthesize sample voice clip.")

    hi = get_language_config("hi-IN")
    tts_client = SarvamAI(api_subscription_key=settings.sarvam_api_key)
    tts_response = tts_client.text_to_speech.convert(
        text=SYNTH_VOICE_TEXT,
        language_code=hi.code,
        model="bulbul:v4-flash",
        speaker=hi.speaker,
        output_audio_codec="wav",
        enable_preprocessing=True,
    )
    output_path = BASE_DIR / "tmp_voice_input.wav"
    audio_bytes = base64.b64decode(tts_response.audios[0])
    output_path.write_bytes(audio_bytes)
    print(f"Synthesized voice clip via Bulbul ({hi.speaker}): {output_path} ({len(audio_bytes)} bytes)")
    print(f"Source phrase:    {SYNTH_VOICE_TEXT}")
    return output_path, "audio/wav"


def _run_voice_scenario(client: httpx.Client, *, base_url: str) -> bool:
    print("\n=== Scenario 3: POST /ai/parse-voice ===")
    audio_path, mime_type = _prepare_voice_sample()
    with audio_path.open("rb") as f:
        resp = client.post(
            f"{base_url}/ai/parse-voice",
            files={"file": (audio_path.name, f, mime_type)},
        )

    print(f"HTTP {resp.status_code}")
    if resp.status_code != 200:
        print(resp.text)
        return False

    data = resp.json()
    missing_keys = EXPECTED_VOICE_KEYS - set(data)
    if missing_keys:
        print(f"Contract mismatch: missing={missing_keys}")
        return False

    print(f"Transcript:       {data['transcript']}")
    print(f"Merchant:         {data['merchant']}")
    print(f"Amount (INR):     {data['amount_inr']}")
    print(f"Needs review:     {data['needs_review']}")
    print(f"Latency (ms):     {data['latency_ms']}")
    return bool(data["transcript"])


def main() -> int:
    _configure_utf8_stdout()
    parser = argparse.ArgumentParser(description="Live test script for Day 2 FastAPI AI endpoints.")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="FastAPI base URL")
    parser.add_argument("--timeout", type=float, default=60.0, help="HTTP timeout in seconds")
    parser.add_argument(
        "--api-key",
        default=None,
        help="X-Internal-API-Key header value (defaults to INTERNAL_API_KEY from .env)",
    )
    args = parser.parse_args()
    base_url = args.base_url.rstrip("/")
    internal_api_key = args.api_key or get_settings().internal_api_key
    auth_headers = {"X-Internal-API-Key": internal_api_key}

    results: list[tuple[str, bool]] = []
    try:
        with httpx.Client(timeout=args.timeout, headers=auth_headers) as client:
            lang_resp = client.get(f"{base_url}/ai/languages")
            print(f"=== GET /ai/languages === HTTP {lang_resp.status_code}")
            lang_ok = lang_resp.status_code == 200 and len(lang_resp.json().get("languages", [])) == 11
            if lang_resp.status_code == 200:
                codes = [item["code"] for item in lang_resp.json().get("languages", [])]
                print(f"Languages ({len(codes)}): {', '.join(codes)}")
            results.append(("languages", lang_ok))

            s1 = _run_roast_scenario(
                client,
                base_url=base_url,
                label="Scenario 1: Swiggy Instamart ₹485 (hi-IN, over budget)",
                payload={
                    "merchant": "Swiggy Instamart",
                    "amount_inr": 485,
                    "daily_budget_inr": 500,
                    "spent_today_inr": 735,
                    "language_code": "hi-IN",
                },
                output_wav=BASE_DIR / "tmp_roast_hi.wav",
                script_check=("Devanagari", 0x0900, 0x097F),
            )
            results.append(("roast_hi", s1))

            s2 = _run_roast_scenario(
                client,
                base_url=base_url,
                label="Scenario 2: Apollo Pharmacy ₹320 (ta-IN, within budget)",
                payload={
                    "merchant": "Apollo Pharmacy",
                    "amount_inr": 320,
                    "daily_budget_inr": 500,
                    "spent_today_inr": 320,
                    "language_code": "ta-IN",
                },
                output_wav=BASE_DIR / "tmp_roast_ta.wav",
                script_check=("Tamil", 0x0B80, 0x0BFF),
            )
            results.append(("roast_ta", s2))

            s3 = _run_voice_scenario(client, base_url=base_url)
            results.append(("parse_voice", s3))
    except httpx.ConnectError as exc:
        print(f"Failed to connect to {base_url}. Is uvicorn running? ({exc})")
        return 1

    passed = sum(1 for _, ok in results if ok)
    print("\n=== Summary ===")
    for name, ok in results:
        print(f"  {name}: {'PASS' if ok else 'FAIL'}")
    print(f"Passed {passed}/{len(results)} checks.")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
