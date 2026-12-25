
You are building "sarvam-ai-project", a polyglot AI Financial Enforcer for the Sarvam AI Year-End Hackathon (Track: Save More Money).

ARCHITECTURE RULES:

- Monorepo layout: /ai-service (Python 3.11+, FastAPI, uv, pydantic-settings) and /core-backend (Java 21, Spring Boot 3.4+, PostgreSQL 16, Spring Data JPA, RestClient).
- Separation of concerns: Java Spring Boot is the system of record (budgets, expenses, rules, SHA-256 duplicate blocking). Python FastAPI is a stateless AI microservice calling Sarvam AI APIs.
- Never hardcode secrets. Always load SARVAM_API_KEY and DB credentials from .env.
- Every AI endpoint must measure execution time and include a "latency_ms" object in its JSON response.
- Code must be simple, modular, and lightly commented. Do NOT build auth, signup, or React pages.

SHARED JSON CONTRACTS (DO NOT DEVIATE):

1. POST /ai/parse-receipt (multipart/form-data: file, language="en-IN")
   Returns: { "merchant": str, "amount_inr": float, "date": "YYYY-MM-DD", "payment_mode": str, "min_confidence": float, "needs_review": bool, "latency_ms": int }
2. POST /ai/parse-voice (multipart/form-data: file)
   Returns: { "transcript": str, "merchant": str, "amount_inr": float, "needs_review": bool, "latency_ms": int }
3. POST /ai/evaluate-and-roast (application/json: merchant, amount_inr, daily_budget_inr, spent_today_inr, language_code)
   Returns: { "category": "essential|impulse|recurring", "prism_confidence": float, "regret_score": float, "roast_text": str, "audio_base64": str, "latency_ms": dict }
4. RESERVED FOR DAY 4 (Option A - Impulse Justification Court):
   POST /ai/judge-excuse (multipart/form-data: file, item_cost_inr, remaining_budget_inr, language_code)
   Returns: { "transcript": str, "verdict": "approved|denied", "copium_score": float, "verdict_text": str, "audio_base64": str, "latency_ms": dict }

CRITICAL SARVAM PYTHON SDK GUARDRAILS (PREVENT HALLUCINATIONS):

- Chat uses client.chat.completions(...) — NEVER .create(). Use model="sarvam-105b-conversations".
- Decisions API (Sarvam Prism) uses client.decisions.create() with model="sarvam-prism" for calibrated probability scoring.
- Speech-to-Text uses client.speech_to_text.transcribe() with model="saaras:v4", mode="codemix", and keyterms=["Swiggy", "Zomato", "GPay", "PhonePe", "Paytm", "UPI", "Zepto", "Blinkit", "Chai", "Auto"].
- Text-to-Speech uses client.text_to_speech.convert() with model="bulbul:v4-flash" and full v4 persona IDs like "shubh_enhi_ads" (NEVER v3 short names like "shubh"). Prompt the LLM to write Hindi/Tamil words in native script, not romanized transliteration, so Bulbul speech stays natural.
- Document AI uses doc_ai.extract() with a strict JSON schema string for field extraction and confidence checking.
