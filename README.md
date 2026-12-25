# Sarvam AI Financial Enforcer

**Sarvam AI Year-End Hackathon — Resolution 03: Save More Money**

Passive expense trackers only show charts after your money is gone. This polyglot AI Financial Enforcer ingests messy Indian receipts (and, next, code-mixed voice notes), enforces hard daily budget caps in PostgreSQL, and will deliver instant regional-language voice accountability the moment you overspend.

---

## Architecture

```mermaid
flowchart LR
    Client["Client (curl / planned Telegram Bot & Judge Dashboard)"]
    Core["core-backend (Java 21, Spring Boot 4.2.1, :8080)"]
    DB[("PostgreSQL 16 (sarvam_enforcer, :5432)")]
    AI["ai-service (Python 3.11+, FastAPI, :8000)"]
    DocAI["Sarvam Document AI (doc_ai.extract - LIVE)"]
    Planned["Planned Day 2+: Saaras v4 | Sarvam Prism | Sarvam 105B | Bulbul v4 Flash"]

    Client -->|"REST / Multipart"| Core
    Core -->|"Budget & Expense Ledger + SHA-256 Dedupe"| DB
    Core -->|"HTTP/1.1 Multipart (5s connect / 45s read)"| AI
    AI -->|"Async Poll (0.5s interval, 30s max)"| DocAI
    AI -.->|"Roadmap"| Planned
```

- **`core-backend`** is the system of record: owns budgets, expenses, SHA-256 duplicate blocking, and daily spend calculations.
- **`ai-service`** is a stateless FastAPI microservice wrapping Sarvam AI APIs and reporting `latency_ms` on every AI endpoint.

---

## Repository Structure

```text
sarvam-ai-project/
├── ai-service/
│   ├── app/
│   │   ├── config.py          # pydantic-settings loader (.env)
│   │   ├── doc_ai_service.py  # Async Sarvam Document AI extract + normalization
│   │   ├── main.py            # FastAPI routes (/health, /ai/parse-receipt)
│   │   └── schemas.py         # Extraction JSON schema & Pydantic response models
│   ├── .env.example           # AI service environment variable template
│   ├── requirements.txt       # Python dependencies
│   └── test_receipts.py       # Batch smoke runner for samples/receipts/
├── core-backend/
│   ├── mvnw / mvnw.cmd        # Maven Wrapper (no global Maven required)
│   ├── pom.xml                # Java 21 + Spring Boot 4.2.1 dependencies
│   └── src/main/
│       ├── java/com/sarvamenforcer/
│       │   ├── config/        # AiClientConfig (RestClient timeouts), BudgetSeeder
│       │   ├── controller/    # HealthController, ExpenseController
│       │   ├── dto/           # 7-key ParseReceiptResponse + API response records
│       │   ├── entity/        # Budget, Expense, ExpenseStatus
│       │   ├── exception/     # DuplicateReceiptException, AiServiceException, advice
│       │   ├── repository/    # BudgetRepository, ExpenseRepository
│       │   └── service/       # AiClientService (non-reactive multipart), ExpenseService
│       └── resources/
│           └── application.properties
├── samples/
│   └── receipts/              # invoice1.jpg .. invoice5.jpg (Kaggle test receipts)
├── compose.yaml               # PostgreSQL 16 (postgres:16-alpine) Docker service
└── SPEC.md                    # Architecture rules & shared JSON contracts
```

---

## What's Working Today (Day 1 Verified)

- **Async Receipt Extraction (`/ai/parse-receipt`)**: Calls Sarvam Document AI (`doc_ai.extract`, `mode="basic"`, `output_format="json"`) using a strict JSON schema string and polls asynchronously (`0.5s` interval, `30.0s` cap). Accepts `image/jpeg`, `image/png`, `image/tiff`, and `application/pdf` (with filename extension fallback).
- **Critical-Field Confidence Gating**: Exposes per-field confidences in the `X-Field-Confidences` response header while keeping the JSON body locked to the 7-key `SPEC.md` contract. `min_confidence` and `needs_review` are gated on `merchant` and `amount_inr` against `DOC_AI_CONFIDENCE_THRESHOLD=0.75`; flagged receipts save as `PENDING_CONFIRMATION`, otherwise `CONFIRMED`.
- **Field Normalization**: Dates normalize to `YYYY-MM-DD`; payment modes map into `upi`, `cash`, `card`, `bank_transfer`, or `unknown`.
- **SHA-256 Duplicate Blocking**: `core-backend` hashes the raw upload bytes **before** calling FastAPI and rejects matches with `HTTP 409 Conflict` (saving both API quota and 10–20s of latency). A unique DB constraint on `image_sha256` also guards concurrent uploads.
- **Ledger & Startup Budget Seeding**: Seeds `userId="demo-user"` with `dailyLimitInr=500.00` on startup if absent, persists expenses to PostgreSQL 16, and computes `spentTodayInr` / `remainingBudgetInr` for `asOfDate` (today).
- **Resilient Multipart Client**: Uses Spring `RestClient` over HTTP/1.1 with `BufferingClientHttpRequestFactory`, `LinkedMultiValueMap` + `HttpEntity<ByteArrayResource>` (non-reactive Servlet stack), and `5s` connect / `45s` read timeouts.

### Day 1 Live Benchmark (5 Kaggle Invoices)

| Metric | Result |
| --- | --- |
| Invoices processed (`samples/receipts/invoice1.jpg`–`invoice5.jpg`) | **5/5** returned `HTTP 200 OK` |
| `needs_review` count | **0/5** (`needs_review: false` on all 5) |
| Critical-field `min_confidence` | **0.79 – 0.96** |
| End-to-end Document AI latency | **9.8s – 19.9s** (avg **13.5s**; `RestClient` read timeout set to **45s**) |
| Duplicate upload (`invoice4.jpg` re-uploaded to `core-backend`) | Blocked with **`HTTP 409 Conflict`** without calling FastAPI |

---

## Roadmap (Planned — Not Yet Implemented)

These features are defined in `SPEC.md` and scheduled for Days 2–5:

- **Day 2 — Voice Logging**: `POST /ai/parse-voice` using Sarvam Speech-to-Text (`saaras:v4`, `mode="codemix"` with Indian payment/merchant keyterms).
- **Day 3 — Judgment & Regional Roast**: `POST /ai/evaluate-and-roast` using `sarvam-prism` (calibrated category & regret scoring), `sarvam-105b-conversations` (native-script roast generation), and `bulbul:v4-flash` (regional TTS audio).
- **Day 4 — Impulse Justification Court**: `POST /ai/judge-excuse` (audio defense → `approved` / `denied` verdict + copium score + spoken response).
- **Day 5 — Channels & Demo UI**: Telegram Bot client, Judge Dashboard, and end-to-end demo polish.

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
.\.venv\Scripts\uvicorn.exe app.main:app --port 8000
```

*(Optional batch check against all 5 sample invoices: `.\.venv\Scripts\python.exe test_receipts.py`)*

### 4. Start Spring Boot `core-backend` (port `8080`)

```powershell
# Windows PowerShell (from repo root; ensure JAVA_HOME points to JDK 21)
Set-Location core-backend
.\mvnw.cmd spring-boot:run
```

> **macOS / Linux (bash)**: Replace `Copy-Item` with `cp`, run `.venv/bin/uvicorn app.main:app --port 8000`, run `./mvnw spring-boot:run`, and use `curl` with forward slashes (`../samples/receipts/invoice4.jpg`).

---

## Implemented API Endpoints

| Service | Method & Path | Purpose | Status Codes |
| --- | --- | --- | --- |
| `ai-service` (`:8000`) | `GET /health` | Service liveness check | `200` |
| `ai-service` (`:8000`) | `POST /ai/parse-receipt` | Multipart receipt upload (`file`, optional `language="en-IN"`) → 7-key JSON + `X-Field-Confidences` header | `200`, `400`, `500`, `502`, `504` |
| `core-backend` (`:8080`) | `GET /health` | Service liveness check (`{"status":"ok"}`) | `200` |
| `core-backend` (`:8080`) | `POST /api/expenses/receipt` | Multipart upload (`file`, optional `userId="demo-user"`, `language="en-IN"`): SHA-256 check → FastAPI → save → budget summary | `201`, `400`, `409`, `413`, `502`, `504` |
| `core-backend` (`:8080`) | `GET /api/expenses?userId=demo-user` | Stored expenses (newest first) + daily budget summary | `200` |

### `curl.exe` Verification Commands (Windows PowerShell, from `core-backend/`)

```powershell
# Health checks
curl.exe -i http://localhost:8000/health
curl.exe -i http://localhost:8080/health

# Direct FastAPI extraction (returns 7-key SPEC JSON + X-Field-Confidences header)
curl.exe -i -X POST http://localhost:8000/ai/parse-receipt `
  -F "file=@..\samples\receipts\invoice4.jpg" `
  -F "language=en-IN"

# Fresh receipt upload via Spring Boot (expect HTTP 201 Created)
curl.exe -i -X POST http://localhost:8080/api/expenses/receipt `
  -F "file=@..\samples\receipts\invoice4.jpg"

# Duplicate upload of the same receipt (expect HTTP 409 Conflict immediately)
curl.exe -i -X POST http://localhost:8080/api/expenses/receipt `
  -F "file=@..\samples\receipts\invoice4.jpg"

# List stored expenses and current budget summary (expect HTTP 200 OK)
curl.exe -i "http://localhost:8080/api/expenses?userId=demo-user"
```

### `POST /ai/parse-receipt` Contract (`SPEC.md`)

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
