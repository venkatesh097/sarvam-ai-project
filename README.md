# Sarvam AI Financial Enforcer

**Sarvam AI Year-End Hackathon — Resolution 03: Save More Money**

Passive expense trackers only show charts after your money is gone. This polyglot AI Financial Enforcer ingests messy Indian receipts and code-mixed voice notes, enforces hard daily budget caps in PostgreSQL, and delivers instant native-script regional-language voice accountability the moment you overspend.

---

## Architecture

```mermaid
flowchart LR
    Client["Client (curl / planned Day 3 Telegram Bot & Judge Dashboard)"]
    Core["core-backend (Java 21, Spring Boot 4.2.1, :8080)"]
    DB[("PostgreSQL 16 (sarvam_enforcer, :5432)")]
    AI["ai-service (Python 3.11+, FastAPI, :8000)"]
    DocAI["Sarvam Document AI (doc_ai.extract)"]
    Saaras["Saaras v4 (saaras:v4, codemix + keyterms)"]
    Prism["Sarvam Prism (sarvam-prism, category + regret)"]
    Chat["Sarvam 105B Conversations (sarvam-105b-conversations)"]
    Bulbul["Bulbul v4 Flash (bulbul:v4-flash, 11 langs: 10 Indic + en-IN)"]
    Planned["Planned Day 4: Impulse Justification Court (/ai/judge-excuse)"]

    Client -->|"REST / Multipart"| Core
    Core -->|"IST Budget Ledger + SHA-256 Dedupe"| DB
    Core -->|"HTTP/1.1 RestClient (5s connect / 45s read)"| AI
    AI -->|"Async Poll (0.5s interval, 30s max)"| DocAI
    AI -->|"STT"| Saaras
    AI -->|"Decisions API"| Prism
    AI -->|"Extraction & Native-Script Roast"| Chat
    AI -->|"Base64 WAV TTS"| Bulbul
    AI -.->|"Planned"| Planned
```

- **`core-backend`** is the system of record: owns budgets, expenses, SHA-256 duplicate blocking, IST (`Asia/Kolkata`) daily spend calculations, and graceful fallback when AI enforcement is unavailable.
- **`ai-service`** is a stateless FastAPI microservice wrapping all 5 live Sarvam AI products and reporting `latency_ms` on every AI endpoint.

---

## Repository Structure

```text
sarvam-ai-project/
├── ai-service/
│   ├── app/
│   │   ├── config.py             # pydantic-settings loader (.env)
│   │   ├── doc_ai_service.py     # Async Sarvam Document AI extract + normalization
│   │   ├── languages.py          # 11 languages (10 Indic + en-IN) + verified v4 personas
│   │   ├── main.py               # FastAPI routes (/health, /ai/*)
│   │   ├── roast_service.py      # Prism + 105B native-script roast + Bulbul v4 Flash TTS
│   │   ├── schemas.py            # Extraction JSON schema & Pydantic response models
│   │   └── voice_service.py      # Saaras v4 codemix STT + 105B JSON extraction
│   ├── .env.example              # AI service environment variable template
│   ├── requirements.txt          # Python dependencies
│   ├── test_receipts.py          # Batch smoke runner for samples/receipts/
│   └── test_voice_and_roast.py   # Live Day 2 test runner (roast HI/TA + parse-voice)
├── core-backend/
│   ├── mvnw / mvnw.cmd           # Maven Wrapper (no global Maven required)
│   ├── pom.xml                   # Java 21 + Spring Boot 4.2.1 dependencies
│   └── src/main/
│       ├── java/com/sarvamenforcer/
│       │   ├── config/           # AiClientConfig (RestClient timeouts), BudgetSeeder
│       │   ├── controller/       # HealthController, ExpenseController, BudgetController
│       │   ├── dto/              # SPEC JSON contracts, enforcement & budget records
│       │   ├── entity/           # Budget, Expense, ExpenseSourceType, ExpenseStatus
│       │   ├── exception/        # DuplicateReceiptException, AiServiceException, advice
│       │   ├── repository/       # BudgetRepository, ExpenseRepository (IST range sum)
│       │   └── service/          # AiClientService (non-reactive multipart/JSON), ExpenseService
│       └── resources/
│           └── application.properties
├── samples/
│   └── receipts/                 # invoice1.jpg .. invoice5.jpg (Kaggle test receipts)
├── compose.yaml                  # PostgreSQL 16 (postgres:16-alpine) Docker service
└── SPEC.md                       # Architecture rules & shared JSON contracts
```

---

## What's Working Today (Day 2 Verified)

### FastAPI `ai-service` (5 Live Sarvam Products, 11 Languages)
- **`POST /ai/parse-receipt` (Document AI)**: Async `doc_ai.extract` (`mode="basic"`, `output_format="json"`) using a strict JSON schema string (`0.5s` poll interval, `30.0s` cap). Accepts JPEG, PNG, TIFF, and PDF. Exposes per-field confidences in `X-Field-Confidences` while keeping the JSON body locked to the 7-key `SPEC.md` contract (`min_confidence` / `needs_review` gated on `merchant` and `amount_inr` at `0.75`). Normalizes dates to `YYYY-MM-DD` and payment modes to `upi`, `cash`, `card`, `bank_transfer`, or `unknown`.
- **`POST /ai/parse-voice` (Saaras v4 + Sarvam 105B Conversations)**: Accepts `.wav`, `.mp3`, `.m4a`, `.ogg`, `.opus`, and `.webm` (enforces 10 MB upload cap and 30s PCM WAV limit). Transcribes via `saaras:v4` with `mode="codemix"` and 15 Indian commerce/payment keyterms (`Swiggy`, `Zomato`, `GPay`, `PhonePe`, `Paytm`, `UPI`, `Zepto`, `Blinkit`, `Chai`, `Auto`, `Biryani`, `Maggi`, `Uber`, `Ola`, `Rapido`), then extracts `merchant` and `amount_inr` (summing multi-item utterances) via `sarvam-105b-conversations`. Sets `needs_review: true` on empty transcripts, parse failures, or non-positive/null amounts.
- **`POST /ai/evaluate-and-roast` (Sarvam Prism + Sarvam 105B Conversations + Bulbul v4 Flash)**:
  1. Single `client.decisions.create(model="sarvam-prism", ...)` call scoring `category` (`essential` / `impulse` / `recurring`) and `regret` (5-level scale shifted from Prism's `0..4` index to `1.0..5.0`), using top probability `probabilities[choice]` as `prism_confidence`.
  2. `sarvam-105b-conversations` generates a 1–2 sentence, <35-word native-script roast (impulse/over budget) or brief nod (essential within budget).
  3. `bulbul:v4-flash` synthesizes base64 WAV audio using the language's verified v4 persona ID (`ml-IN` and `od-IN` use the default v4 persona `shubh_enhi_ads` with their BCP-47 `language_code`).
  4. Returns per-stage `latency_ms`: `prism_ms`, `chat_ms`, `tts_ms`, and `total_ms`.
- **`GET /ai/languages`**: Returns the 11 supported languages (10 Indian languages + `en-IN`): `hi-IN`, `ta-IN`, `te-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `bn-IN`, `gu-IN`, `pa-IN`, `od-IN`, and `en-IN`. Unknown codes default safely to `hi-IN`.

### Spring Boot `core-backend` (Ledger, Enforcement & Fallback)
- **`POST /api/expenses/receipt` (Upgraded)**: Accepts `file` plus optional `userId` (`demo-user`), `language` (`en-IN` for OCR), and `languageCode` (`hi-IN` for roast/TTS). Runs SHA-256 duplicate blocking (`409 Conflict`) **before** calling FastAPI, persists the `Expense`, recomputes today's IST (`Asia/Kolkata`) budget including this expense, calls `/ai/evaluate-and-roast` when `amountInr > 0`, persists enforcement fields (`category`, `prismConfidence`, `regretScore`, `roastText`, `languageCode`), and returns `expense`, `budget`, `ai`, `enforcement`, and `warning`.
- **`POST /api/expenses/voice`**: Accepts `file` plus optional `userId` (`demo-user`) and `languageCode` (`hi-IN`). Calls `/ai/parse-voice` (no SHA-256 image dedupe; `image_sha256` is nullable and unique when non-null), stores `sourceType=VOICE` and `transcript`, recomputes IST budget, triggers `/ai/evaluate-and-roast`, and returns the same `expense`, `budget`, `ai`, `enforcement`, and `warning` structure.
- **Graceful Enforcement Fallback**: If `/ai/evaluate-and-roast` fails or times out (or amount is missing/non-positive), the saved `Expense` stays in PostgreSQL and the endpoint returns `enforcement: null` with a `warning` field instead of `500`.
- **`PUT /api/budget`**: Upserts `dailyLimitInr` for a `userId` (default `demo-user`) with Bean Validation and returns the refreshed IST `BudgetSummaryResponse` — useful for resetting the cap during demos.
- **IST Day-Bound Budget Math**: Sums `amountInr` over `createdAt` in `[startOfDay, nextStartOfDay)` in `Asia/Kolkata`, so uploading older Kaggle/printed bills during demos deducts immediately from today's ₹500.00 daily limit.
- **Startup Seeding & Non-Reactive Multipart Client**: Seeds `demo-user` at `₹500.00` on startup; uses Spring `RestClient` over HTTP/1.1 with `BufferingClientHttpRequestFactory`, `LinkedMultiValueMap` + `HttpEntity<ByteArrayResource>`, and `5s` connect / `45s` read timeouts.

### Day 1 Live Benchmark (5 Kaggle Invoices)

| Metric | Result |
| --- | --- |
| Invoices processed (`samples/receipts/invoice1.jpg`–`invoice5.jpg`) | **5/5** returned `HTTP 200 OK` |
| `needs_review` count | **0/5** (`needs_review: false` on all 5) |
| Critical-field `min_confidence` | **0.79 – 0.96** |
| End-to-end Document AI latency | **9.8s – 19.9s** (avg **13.5s**; `RestClient` read timeout set to **45s**) |
| Duplicate upload (`invoice4.jpg` re-uploaded to `core-backend`) | Blocked with **`HTTP 409 Conflict`** without calling FastAPI |

### Day 2 Live End-to-End Benchmark

| Stage / Endpoint | Verified Result |
| --- | --- |
| Document AI (`/ai/parse-receipt`) | **9.2s** (**0.93** confidence) |
| Voice Parse (`/ai/parse-voice`) | **392ms–728ms** (`Auto & Chai ₹100`) |
| Sarvam Prism (`sarvam-prism`) | **68ms–93ms** warm |
| Sarvam 105B (`sarvam-105b-conversations`) | **194ms–229ms** |
| Bulbul v4 Flash (`bulbul:v4-flash`) | **1.16s–1.35s** |
| Total roast + TTS (`/ai/evaluate-and-roast`) | **1.47s–1.67s** |

---

## Roadmap (Planned — Not Yet Implemented)

- **Day 3 — Telegram Bot / Judge Dashboard**: Interactive Telegram bot client for receipt/voice uploads and a Judge Dashboard showcasing supported languages, live budget status, Prism confidence/regret scores, and audio roast playback.
- **Day 4 — Impulse Justification Court (`POST /ai/judge-excuse`)**: Audio defense submission → transcript + `verdict` (`approved` / `denied`) + `copium_score` + spoken verdict via Bulbul v4 Flash.

---

## Quick Start (Local Setup)

### Prerequisites
- Python **3.11+** (with `uv` or `pip`)
- Java **21** (JDK) — no global Maven needed (`mvnw` / `mvnw.cmd` included)
- **Docker Desktop** (PostgreSQL 16 runs via `compose.yaml`)
- A **Sarvam AI API key**

### 1. Configure Environment Variables

Copy `ai-service/.env.example` to `ai-service/.env` and replace the key with your own `SARVAM_API_KEY`:

| Variable | File / Scope | Default |
| --- | --- | --- |
| `SARVAM_API_KEY` | `ai-service/.env` | *(required)* |
| `DOC_AI_POLL_INTERVAL_SECONDS` | `ai-service/.env` | `0.5` |
| `DOC_AI_MAX_POLL_SECONDS` | `ai-service/.env` | `30.0` |
| `DOC_AI_CONFIDENCE_THRESHOLD` | `ai-service/.env` | `0.75` |
| `POSTGRES_DB` | root `.env` / shell | `sarvam_enforcer` |
| `POSTGRES_USER` | root `.env` / shell | `postgres` |
| `POSTGRES_PASSWORD` | root `.env` / shell | `postgres` |
| `POSTGRES_PORT` | root `.env` / shell | `5432` |
| `POSTGRES_HOST` | `core-backend` env | `localhost` |
| `SPRING_DATASOURCE_URL` | `core-backend` env | `jdbc:postgresql://localhost:5432/sarvam_enforcer` |
| `SPRING_DATASOURCE_USERNAME` | `core-backend` env | `postgres` |
| `SPRING_DATASOURCE_PASSWORD` | `core-backend` env | `postgres` |
| `AI_SERVICE_BASE_URL` | `core-backend` env | `http://localhost:8000` |

> **Port `5432` already in use?** If a local PostgreSQL service is listening on `5432`, set `POSTGRES_PORT=5433` in a root `.env` (or in your shell before starting both Docker Compose and Spring Boot).

> **Upgrading an existing Day 1 PostgreSQL DB?** Hibernate `ddl-auto=update` adds the new nullable columns automatically, but usually does not drop the old `NOT NULL` constraint on `image_sha256`. Run once before uploading voice expenses:
> ```sql
> ALTER TABLE expenses ALTER COLUMN image_sha256 DROP NOT NULL;
> ```

### 2. Start PostgreSQL 16 (repo root)

```powershell
# Windows PowerShell
Copy-Item ai-service\.env.example ai-service\.env  # then set your own SARVAM_API_KEY
docker compose up -d
```

### 3. Start FastAPI `ai-service` (port `8000`)

```powershell
# Windows PowerShell (from repo root)
Set-Location ai-service
uv venv .venv; uv pip install -r requirements.txt   # one-time setup (or use python -m venv .venv && pip install -r requirements.txt)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

*(Live checks: `.\.venv\Scripts\python.exe test_receipts.py` for Day 1 receipts; `.\.venv\Scripts\python.exe test_voice_and_roast.py` for Day 2 roast + voice.)*

### 4. Start Spring Boot `core-backend` (port `8080`)

```powershell
# Windows PowerShell (from repo root; ensure JAVA_HOME points to JDK 21)
Set-Location core-backend
.\mvnw.cmd spring-boot:run
```

> **macOS / Linux (bash)**: Replace `Copy-Item` with `cp`, run `.venv/bin/uvicorn app.main:app --port 8000`, run `./mvnw spring-boot:run`, and use `curl` with forward slashes.

---

## Implemented API Endpoints

| Service | Method & Path | Purpose | Status Codes |
| --- | --- | --- | --- |
| `ai-service` (`:8000`) | `GET /health` | Service liveness check | `200` |
| `ai-service` (`:8000`) | `GET /ai/languages` | Supported 11 languages + verified `bulbul:v4-flash` speaker IDs | `200` |
| `ai-service` (`:8000`) | `POST /ai/parse-receipt` | Multipart receipt upload (`file`, optional `language="en-IN"`) → 7-key JSON + `X-Field-Confidences` header | `200`, `400`, `500`, `502`, `504` |
| `ai-service` (`:8000`) | `POST /ai/parse-voice` | Multipart audio upload (`file`) → `saaras:v4` codemix transcript + `merchant`, `amount_inr`, `needs_review`, `latency_ms` | `200`, `400`, `500`, `502` |
| `ai-service` (`:8000`) | `POST /ai/evaluate-and-roast` | JSON expense + budget status → Prism `category`/`regret_score`, native-script `roast_text`, base64 WAV `audio_base64`, per-stage `latency_ms` | `200`, `400`, `422`, `500`, `502` |
| `core-backend` (`:8080`) | `GET /health` | Service liveness check (`{"status":"ok"}`) | `200` |
| `core-backend` (`:8080`) | `POST /api/expenses/receipt` | Multipart upload (`file`, optional `userId`, `language`, `languageCode`): SHA-256 dedupe → OCR → save → IST budget → roast enforcement (+ fallback) | `201`, `400`, `409`, `413`, `502`, `504` |
| `core-backend` (`:8080`) | `POST /api/expenses/voice` | Multipart audio upload (`file`, optional `userId`, `languageCode`): voice parse → save → IST budget → roast enforcement (+ fallback) | `201`, `400`, `413`, `502`, `504` |
| `core-backend` (`:8080`) | `GET /api/expenses?userId=demo-user` | Stored expenses (newest first, including enforcement fields) + IST daily budget summary | `200` |
| `core-backend` (`:8080`) | `PUT /api/budget` | JSON `{userId, dailyLimitInr}` to reset/adjust daily cap and return refreshed IST budget summary | `200`, `400` |

### `curl.exe` Verification Commands (Windows PowerShell, from `core-backend/`)

```powershell
# Health & supported languages
curl.exe -sS http://localhost:8000/health
curl.exe -sS http://localhost:8000/ai/languages
curl.exe -sS http://localhost:8080/health

# Reset/set daily budget cap to ₹500.00
curl.exe -sS -X PUT http://localhost:8080/api/budget `
  -H "Content-Type: application/json" `
  -d '{"userId":"demo-user","dailyLimitInr":500.00}'

# Fresh receipt upload via Spring Boot (dedupe -> OCR -> IST budget -> roast + TTS)
curl.exe -sS -X POST http://localhost:8080/api/expenses/receipt `
  -F "file=@..\samples\receipts\invoice1.jpg" `
  -F "userId=demo-user" `
  -F "language=en-IN" `
  -F "languageCode=hi-IN"

# Duplicate upload of the same receipt (expect HTTP 409 Conflict immediately)
curl.exe -i -X POST http://localhost:8080/api/expenses/receipt `
  -F "file=@..\samples\receipts\invoice1.jpg"

# Voice expense upload via Spring Boot (uses tmp_voice_input.wav from test_voice_and_roast.py)
curl.exe -sS -X POST http://localhost:8080/api/expenses/voice `
  -F "file=@..\ai-service\tmp_voice_input.wav" `
  -F "userId=demo-user" `
  -F "languageCode=hi-IN"

# List stored expenses and current IST budget summary
curl.exe -sS "http://localhost:8080/api/expenses?userId=demo-user"
```

### Shared AI Contracts (`SPEC.md`)

**`POST /ai/parse-receipt`**
```json
{
  "merchant": "string | null",
  "amount_inr": 0.0,
  "date": "YYYY-MM-DD | null",
  "payment_mode": "upi | cash | card | bank_transfer | unknown",
  "min_confidence": 0.0,
  "needs_review": false,
  "latency_ms": 0
}
```

**`POST /ai/parse-voice`**
```json
{
  "transcript": "string",
  "merchant": "string | null",
  "amount_inr": 0.0,
  "needs_review": false,
  "latency_ms": 0
}
```

**`POST /ai/evaluate-and-roast`**
```json
{
  "category": "essential | impulse | recurring",
  "prism_confidence": 0.0,
  "regret_score": 0.0,
  "roast_text": "string",
  "audio_base64": "base64 WAV string",
  "latency_ms": {
    "prism_ms": 0,
    "chat_ms": 0,
    "tts_ms": 0,
    "total_ms": 0
  }
}
```
