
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
3. POST /ai/evaluate-and-roast (application/json: merchant, amount_inr, daily_budget_inr, spent_today_inr, language_code, persona="strict_ca")
   - Supported personas: "strict_ca" (default), "indian_parent", "sarcastic_friend"
   Returns: { "category": "essential|impulse|recurring", "prism_confidence": float, "regret_score": float, "roast_text": str, "audio_base64": str, "latency_ms": dict }
4. POST /ai/assistant/transcribe-and-route (multipart/form-data: file optional OR text_override optional (<=400 chars), language_code="hi-IN", auto_detect_language=false)
   Returns: { "transcript": str, "detected_language_code": str|null, "effective_language_code": str, "intent": "log_expense|ask_ledger|judge_impulse|update_budget", "intent_confidence": float, "extracted": { "merchant": str|null, "amount_inr": float|null, "item_cost_inr": float|null, "new_daily_limit_inr": float|null, "split_note": str|null }, "latency_ms": { "stt_ms": int, "prism_ms": int, "extract_ms": int, "total_ms": int } }
5. POST /ai/assistant/respond (application/json: intent="log_expense|ask_ledger|judge_impulse|update_budget|nightly_audit", transcript, language_code="hi-IN", persona="strict_ca", daily_budget_inr, spent_today_inr, remaining_budget_inr, impulse_spent_today_inr=0, expense_count_today=0, streak_days=0, item_cost_inr=null, merchant=null)
   Returns: { "reply_text": str, "audio_base64": str, "language_code": str, "persona": str, "verdict": "approved|denied|null", "copium_score": float|null, "latency_ms": { "prism_ms": int, "chat_ms": int, "tts_ms": int, "total_ms": int } }
   - For intent="judge_impulse", runs Sarvam Prism with both `verdict` (choice: approved|denied) and `copium` (score 1..5).
   - For intent="nightly_audit", skips Prism and generates a crisp 2-sentence end-of-day IST financial wrap-up in native script with the active persona and live ledger figures, spoken via Bulbul v4 Flash.
   - Server-side strips any leaked `<expense_data>` / `</expense_data>` tags from LLM output before returning and synthesizing Bulbul v4 audio.

CRITICAL SARVAM PYTHON SDK GUARDRAILS (PREVENT HALLUCINATIONS):

- Chat uses client.chat.completions(...) — NEVER .create(). Use model="sarvam-105b-conversations".
- Decisions API (Sarvam Prism) uses client.decisions.create() with model="sarvam-prism" for calibrated probability scoring.
- Speech-to-Text uses client.speech_to_text.transcribe() with model="saaras:v4", mode="codemix", and keyterms=["Swiggy", "Zomato", "GPay", "PhonePe", "Paytm", "UPI", "Zepto", "Blinkit", "Chai", "Auto"].
- Text-to-Speech uses client.text_to_speech.convert() with model="bulbul:v4-flash" and full v4 persona IDs like "shubh_enhi_ads" (NEVER v3 short names like "shubh"). Prompt the LLM to write Hindi/Tamil words in native script, not romanized transliteration, so Bulbul speech stays natural.
- Document AI uses doc_ai.extract() with a strict JSON schema string for field extraction and confidence checking.
