# Sarvam AI Financial Enforcer

**Sarvam AI Year-End Hackathon — Resolution 03: Save More Money**

Upload an Indian bill/UPI screenshot or speak a code-mixed expense note, enforce your daily IST spending cap in PostgreSQL, and get an instant native-script voice roast or nudge across **10 Indian languages + `en-IN`**.

![React 19](https://img.shields.io/badge/React-19.1-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white)
![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.2.1-6DB33F?logo=springboot&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)
![Render](https://img.shields.io/badge/Deployed-Render-46E3B7?logo=render&logoColor=black)

> **[Live Demo → sarvam-financial-enforcer.onrender.com](https://sarvam-financial-enforcer.onrender.com/)** &nbsp;•&nbsp; **[GitHub Repository → venkatesh097/sarvam-ai-project](https://github.com/venkatesh097/sarvam-ai-project)**
>
> *Note: Render's free tier sleeps when idle — the first request may take ~45–60 seconds to wake up.*

### How It Works in 3 Steps

1. **Snap or Speak** — Drop a receipt / UPI screenshot (JPEG, PNG, TIFF, PDF) or record a code-mixed voice note (up to 30s).
2. **Check Daily Cap & Score Regret** — Spring Boot checks duplicates via SHA-256, updates your IST (`Asia/Kolkata`) budget ledger in PostgreSQL, and **Sarvam Prism** classifies the expense and scores regret (`1–5`).
3. **Get Roasted in Your Language** — **Sarvam 105B** writes a short tough-love roast (or friendly nod for smart essentials) in native script, and **Bulbul v4 Flash** speaks it aloud.

---

## Visual Demo Preview

| Clean 11-Language Dashboard (`en-IN`) | Hinglish Voice Roast & 32-Bar Bulbul v4 Player (`hi-IN`) |
| :---: | :---: |
| ![Idle dashboard showing the 11-language selector, 1-Click Judge Mode toolbar, and daily budget KPI strip](docs/screenshots/dashboard.png) | ![Hindi voice roast with Saaras v4 transcript, Sarvam AI pipeline latencies, and 32-bar Bulbul v4 waveform player](docs/screenshots/voice-waveform.png) |
| **11-language dashboard** with 1-Click Judge Mode, Daily Budget Meter, and Savings Streak. | **Hinglish voice roast** (`hi-IN`) with Saaras v4 transcript, native-script roast, and 32-bar Bulbul v4 waveform player. |

| Live Pipeline Timings & Over-Budget Meter | Expense Feed, Group-Split & WhatsApp Reminder |
| :---: | :---: |
| ![Daily budget meter over cap alongside the Sarvam AI pipeline stepper showing Document AI, Prism, 105B, and Bulbul v4 timings](docs/screenshots/pipeline-streak.png) | ![Expense feed showing an active 1/2 bill split, pill selector, and Copy WhatsApp Split Reminder button](docs/screenshots/pipeline-split.png) |
| **Live pipeline timings** (`Document AI`, `Prism`, `105B`, `Bulbul v4`, end-to-end `Total`) and crimson over-budget meter. | **Inline Group-Split** (`2–10` ways) immediately recalculating totals with one-click WhatsApp reminder copy. |

| Localized SHA-256 Duplicate Shield (`HTTP 409`, `hi-IN`) | Mobile Responsive Tamil UI (`390×844`, `ta-IN`) |
| :---: | :---: |
| ![Amber SHA-256 Duplicate Shield HTTP 409 card localized in Hindi with truncated hash and existing entry ID](docs/screenshots/duplicate-shield.png) | ![Mobile 390px viewport showing Tamil script localization with zero horizontal overflow](docs/screenshots/mobile-tamil.png) |
| **SHA-256 Duplicate Shield (`HTTP 409`)** localized in Hindi — zero Document AI quota wasted. | **Mobile responsive UI (`390×844`)** in Tamil (`ta-IN`) with zero horizontal overflow and clean Indic shaping. |

| Live Browser Voice Recorder (16 kHz Mono WAV) |
| :---: |
| ![Live Capture Voice tab with pulsing microphone button, audio upload fallback, and idle Sarvam AI pipeline stepper](docs/screenshots/voice-recorder.png) |
| **In-browser Voice tab** recording 16 kHz mono WAV (≤29s) with audio file upload fallback. |

> **90-second walkthrough video:** *(link coming soon — Day 5)*

---

## Try the Live Demo in 60 Seconds (No Setup Required)

Open **[https://sarvam-financial-enforcer.onrender.com/](https://sarvam-financial-enforcer.onrender.com/)** — **no logins, files, microphones, or API keys are needed.** Use the **1-Click Judge Mode** toolbar in order (space clicks ~4–5 seconds apart so you stay under the `15 req/min` rate limit):

| Step | Button | What It Triggers | What to Look For |
| :---: | :--- | :--- | :--- |
| **1** | **Demo Hinglish Voice** | `POST /api/demo/voice` using bundled `demo_voice_hinglish.wav` (`Saaras v4` → `Prism` → `105B` → `Bulbul v4`) | Transcript, native-script roast matching your selected language, Prism category/regret score, and playable Bulbul v4 audio waveform |
| **2** | **Demo Receipt** | `POST /api/demo/receipt` using bundled `invoice2.jpg` (`Document AI` → `Prism` → `105B` → `Bulbul v4`) | Extracted merchant & ₹ amount, OCR confidence, per-stage latency chips, updated Daily Budget Meter, and spoken enforcement |
| **3** | **Test Duplicate (409)** | `POST /api/demo/duplicate` re-submitting `invoice4.jpg` to the SHA-256 guard | Amber **SHA-256 Duplicate Shield** card (`HTTP 409`) showing the hash + existing entry `#id` — blocked before calling Document AI |
| **4** | **Reset Demo** | `POST /api/demo/reset` for `demo-user` | Clears expenses and alerts so `demo-user` returns cleanly to **`₹0 / ₹500`** (`0 entries`) for the next reviewer |

---

## Using the App With Your Own Receipts & Voice

1. **Switch languages anytime (top bar):** Choose any of the **11 languages** (10 Indian languages + `en-IN`). All UI labels update immediately, and subsequent AI roasts and Bulbul v4 voice audio are generated in that language.
2. **Edit your daily ₹ cap inline:** Click **Daily Cap ₹500** in the top bar, enter a new amount, and save (`PUT /api/budget`). The Budget Meter and Savings Streak recalculate immediately.
3. **Upload a receipt or UPI screenshot (`Live Capture → Receipt`):** Drag & drop or pick a JPEG, PNG, TIFF, or PDF (max **10 MB**), including **GPay/PhonePe UPI screenshots**. To test quickly locally, try the 5 sample invoices in `samples/receipts/` (`invoice1.jpg`–`invoice5.jpg`).
4. **Record or upload a voice note (`Live Capture → Voice`):** Tap the mic button to record directly in the browser (automatically encoded to **16 kHz mono 16-bit PCM WAV**, max **29s**), or use **Upload audio file** (`.wav`, `.mp3`, `.m4a`, `.ogg`, `.opus`, `.webm`, max **5 MB**). Group splits work in speech too — for example: *"Paid 1200 for dinner split among 4 friends"* logs your personal share (**₹300**) as `Dinner (Split 1/4)`.
5. **Split a bill & remind friends:** On any row in the **Expense Feed**, click **Split Bill**, pick `2–10` ways, apply (`PATCH /api/expenses/{id}/split`), and click **Copy WhatsApp Split Reminder** to copy a pre-formatted UPI reminder message.

> **Good to Know**
> - **Cold start:** Render's free tier may take **~45–60s** to wake up on the first hit.
> - **Rate limit:** `POST /api/expenses/*` and `POST /api/demo/*` intentionally allow **15 requests/minute per IP** (returning `HTTP 429` with `Retry-After`).
> - **Audio autoplay:** Some browsers block automatic audio playback — if audio pauses, simply tap the **Play** button on the waveform player.
> - **Install as PWA:** Because the app ships with `manifest.json` and `icon.svg`, you can use **"Add to Home Screen"** on mobile browsers.

---

## Run Locally in ~3 Minutes (Copy-Paste Quickstart)

### Prerequisites
- **Docker Desktop** (for PostgreSQL 16 via `compose.yaml`)
- **Python 3.11+** (with `uv` or `pip`)
- **Java 21 JDK** (Maven Wrapper `mvnw` / `mvnw.cmd` is included — no global Maven needed)
- A **Sarvam AI API key**
- *Optional:* **Node.js** (only needed if you edit and rebuild `frontend/`)

### 1. Clone & Configure Environment

```powershell
# Windows PowerShell
git clone https://github.com/venkatesh097/sarvam-ai-project.git
Set-Location sarvam-ai-project
Copy-Item ai-service\.env.example ai-service\.env
# Open ai-service\.env and set your real SARVAM_API_KEY
```

*(Keep `INTERNAL_API_KEY=dev-internal-key-change-me` for local dev — it matches `core-backend`'s default `AI_SERVICE_API_KEY` automatically.)*

### 2. Start PostgreSQL 16 (repo root)

```powershell
docker compose up -d
```

### 3. Start FastAPI `ai-service` (port `8000`)

```powershell
Set-Location ai-service
uv venv .venv; uv pip install -r requirements.txt   # one-time setup (or: python -m venv .venv && pip install -r requirements.txt)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 4. Start Spring Boot `core-backend` (port `8080`)

In a second terminal (repo root):

```powershell
Set-Location core-backend
.\mvnw.cmd spring-boot:run
```

`core-backend` already serves the pre-built React PWA from `core-backend/src/main/resources/static/` — **no `npm` build is required** just to run the app locally!

*(macOS / Linux bash: replace `Copy-Item` with `cp`, run `.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload`, and run `./mvnw spring-boot:run`.)*

### 5. Optional — Rebuild the Frontend Bundle

Only needed if you modify files inside `frontend/`:

```powershell
Set-Location frontend
npm install
npm run build:spring   # runs tsc -b && vite build into core-backend/src/main/resources/static/
```

### Verify It Works

```powershell
curl.exe -sS http://localhost:8000/health
curl.exe -sS http://localhost:8080/health
```

Then open **`http://localhost:8080`** in your browser.

### Quick Troubleshooting

| Symptom | Fix |
| :--- | :--- |
| Garbled Hindi/Indic output or alias errors in PowerShell | Use `curl.exe` (not PowerShell's `curl` alias) and set `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8` when viewing Devanagari/Indic JSON in the terminal. |
| `JAVA_HOME` / unsupported class version on `mvnw.cmd` | Confirm Java 21 is active (`java -version`) and `JAVA_HOME` points to your JDK 21 installation. |
| Port `5432` already in use | Set `$env:POSTGRES_PORT="5433"` (or define it in a root `.env`) before running `docker compose up -d` and `spring-boot:run`. |
| Upgrading an older Day 1 Postgres DB fails on voice insert | Hibernate `ddl-auto=update` won't drop the legacy `NOT NULL` on `image_sha256`. Run once: `ALTER TABLE expenses ALTER COLUMN image_sha256 DROP NOT NULL;` |
| `HTTP 401` between Spring Boot and FastAPI | Ensure `INTERNAL_API_KEY` in `ai-service/.env` matches `AI_SERVICE_API_KEY` in `core-backend` (both default to `dev-internal-key-change-me`). |

---

## Architecture & All 5 Sarvam AI Models

```mermaid
flowchart LR
    UI["Browser / PWA (frontend/ -> static/)"]
    Core["core-backend (Java 21, Spring Boot 4.2.1, :8080)"]
    DB[("PostgreSQL 16 (IST Ledger + SHA-256)")]
    AI["ai-service (Python 3.11+, FastAPI, :8000)"]
    DocAI["Document AI (doc_ai.extract)"]
    Saaras["Saaras v4 (saaras:v4, codemix)"]
    Prism["Sarvam Prism (sarvam-prism)"]
    Chat["Sarvam 105B (sarvam-105b-conversations)"]
    Bulbul["Bulbul v4 Flash (bulbul:v4-flash)"]

    UI -->|"REST / Multipart + Rate Limit"| Core
    Core -->|"IST Budget + Dedupe"| DB
    Core -->|"HTTP/1.1 RestClient + X-Internal-API-Key"| AI
    AI -->|"Async Poll (0.5s / 30s max)"| DocAI
    AI -->|"STT + 15 Keyterms"| Saaras
    AI -->|"Decisions API"| Prism
    AI -->|"Extraction & Native-Script Roast"| Chat
    AI -->|"Base64 WAV TTS"| Bulbul
```

| # | Sarvam Product | Model / API | Module in `ai-service/` | What It Does for the User |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Document AI** | `doc_ai.extract` (`mode="basic"`, `output_format="json"`) | `app/doc_ai_service.py` | Extracts `merchant`, `amount_inr`, `date`, and `payment_mode` from messy Indian receipts/PDFs with per-field confidence gating (`0.75`). |
| **2** | **Saaras** | `saaras:v4` (`mode="codemix"`) | `app/voice_service.py` | Transcribes Hinglish/code-mixed Indic voice notes (≤30s) boosted by 15 Indian commerce keyterms (`Swiggy`, `Zomato`, `UPI`, `Chai`, `Auto`, etc.). |
| **3** | **Sarvam Prism** | `sarvam-prism` (`client.decisions.create`) | `app/roast_service.py` | Classifies spending (`essential` / `impulse` / `recurring`) with calibrated probability confidence and scores regret (`1.0–5.0`). |
| **4** | **Sarvam 105B** | `sarvam-105b-conversations` | `app/voice_service.py`, `app/roast_service.py` | Extracts JSON merchant + personal group-split share from voice transcripts and writes <35-word native-script roasts or nods. |
| **5** | **Bulbul** | `bulbul:v4-flash` | `app/roast_service.py`, `app/languages.py` | Synthesizes base64 WAV spoken accountability in the selected language using verified v4 persona speakers. |

---

## Security, Guardrails & Measured Benchmarks

### Verified Guardrails
- **Internal service auth:** All `/ai/*` routes verify `X-Internal-API-Key` using constant-time `hmac.compare_digest` (only `/health` is public on `ai-service`).
- **Pre-OCR SHA-256 duplicate blocking:** `core-backend` hashes receipt bytes and returns **`HTTP 409 Conflict`** before calling FastAPI — zero wasted Document AI credits.
- **Upload & magic-byte validation:** Enforces actual file signatures (JPEG, PNG, PDF, TIFF for receipts; WAV, MP3, OGG/OPUS, WebM, M4A for voice) and byte limits (**10 MB** receipt / **5 MB** voice; **12 MB** multipart request cap; **30s** PCM WAV limit).
- **Prompt-injection framing & output sanitization:** Untrusted merchant/transcript strings are control-char stripped and wrapped inside `<expense_data>...</expense_data>` delimiters (`app/security.py`); the frontend also runs `sanitizeRoastText()` so leaked tags never render.
- **Rate limiting & security headers:** `RateLimitAndSecurityHeadersFilter` limits `POST /api/expenses/*` and `POST /api/demo/*` to **15 req/min per IP** (`HTTP 429` + `Retry-After`) and sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`.
- **CORS, error hygiene & graceful fallback:** Wildcard `*` origins are rejected (`ALLOWED_ORIGINS`); unhandled errors return sanitized JSON without stack traces; if AI enforcement fails/times out, the saved expense stays in PostgreSQL and returns `enforcement: null` with a `warning`.
- **HTTP/1.1 timeouts & 512 MB container tuning:** `RestClient` forces HTTP/1.1 with `BufferingClientHttpRequestFactory` (`5s` connect / `45s` read). `core-backend/Dockerfile` runs a multi-stage Java 21 Alpine build with `-XX:MaxRAMPercentage=65.0 -XX:+UseSerialGC -Dserver.port=${PORT:-8080}`.

### Measured Benchmarks

*Results are kept strictly separate by environment and run source.*

| Environment & Source | Flow / Stage | Measured Result |
| :--- | :--- | :--- |
| **Live Render Cloud** *(captured `2026-12-27`, `post3_voice_meta.json`)* | `Demo Hinglish Voice` (`hi-IN`) | Saaras v4 + extract **910ms**, Prism **252ms**, 105B **261ms**, Bulbul v4 **1.30s**, **Total 2.78s** *(audio `8.80s`)* |
| **Live Render Cloud** *(captured `2026-12-27`, `post4_receipt_meta.json`)* | `Demo Receipt` (`hi-IN` audio / `en-IN` UI shot) | Doc AI **9.88s** (`OCR 93%`), Prism **261ms**, 105B **325ms**, Bulbul v4 **2.28s**, **Total 12.82s** *(audio `16.08s`)* |
| **Live Render Cloud** *(browser run `2026-12-27`, `en-IN`)* | `Demo Receipt` (`invoice2.jpg`) | Doc AI **8.18s** (`OCR 93%`), Prism **517ms**, 105B **290ms**, Bulbul v4 **1.59s**, **Total 10.63s** |
| **Local Day 1 Benchmark** *(`samples/receipts/invoice1.jpg`–`invoice5.jpg`)* | Document AI batch (`5/5` HTTP `200`) | `0/5` `needs_review`, `min_confidence` **0.79–0.96**, latency **9.8s–19.9s** (avg **13.5s**); duplicate `invoice4.jpg` → **`HTTP 409`** |
| **Local Day 2 E2E Benchmark** | Voice & enforcement stages | Doc AI **9.2s** (**0.93** conf), Voice Parse **392ms–728ms**, Prism **68ms–93ms** warm, 105B **194ms–229ms**, Bulbul v4 **1.16s–1.35s**, roast+TTS **1.47s–1.67s** |

---

## Technical Reference

<details>
<summary><b>API Reference (Spring Boot <code>:8080</code> &amp; FastAPI <code>:8000</code>)</b></summary>

<br>

#### `core-backend` (Spring Boot — public UI/API gateway)

| Method & Path | Purpose | Status Codes |
| :--- | :--- | :--- |
| `GET /health` | Liveness check (`{"status":"ok"}`) | `200` |
| `GET /api/languages` | Proxies the 11 supported languages from `ai-service` | `200` |
| `GET /api/expenses?userId=demo-user` | Lists stored expenses (newest first) + IST `budget` + `streak` | `200` |
| `PUT /api/budget` | Upserts `{ userId, dailyLimitInr }` and returns refreshed IST budget summary | `200`, `400` |
| `POST /api/expenses/receipt` | Multipart receipt (`file`, optional `userId`, `language`, `languageCode`): SHA-256 dedupe → OCR → save → roast/TTS | `201`, `400`, `409`, `413`, `429`, `502`, `504` |
| `POST /api/expenses/voice` | Multipart audio (`file`, optional `userId`, `languageCode`): voice parse → save → roast/TTS | `201`, `400`, `413`, `429`, `502`, `504` |
| `PATCH /api/expenses/{id}/split` | JSON `{ splitCount }` or `{ myShareInr }` — recalculates share, budget, and streak | `200`, `400`, `404` |
| `POST /api/demo/receipt` | Runs bundled `invoice2.jpg` (`userId`, `languageCode` query params) | `201`, `429`, `502`, `504` |
| `POST /api/demo/voice` | Runs bundled `demo_voice_hinglish.wav` (`userId`, `languageCode` query params) | `201`, `429`, `502`, `504` |
| `POST /api/demo/duplicate` | Re-submits seeded `invoice4.jpg` to demonstrate SHA-256 `HTTP 409` blocking | `409`, `201`, `429` |
| `POST /api/demo/reset` | Resets `demo-user` expenses and restores ₹500 daily cap | `200`, `429` |

#### `ai-service` (FastAPI — requires `X-Internal-API-Key` on `/ai/*`)

| Method & Path | Purpose | Status Codes |
| :--- | :--- | :--- |
| `GET /health` | Public liveness check (`{"status":"ok","service":"ai-service"}`) | `200` |
| `GET /ai/languages` | Returns 11 supported languages + verified `bulbul:v4-flash` speakers | `200`, `401` |
| `POST /ai/parse-receipt` | Multipart receipt (`file`, `language="en-IN"`) → 7-key JSON + `X-Field-Confidences` header | `200`, `400`, `401`, `413`, `500`, `502`, `504` |
| `POST /ai/parse-voice` | Multipart audio (`file`) → `transcript`, `merchant`, `amount_inr`, `needs_review`, `latency_ms` | `200`, `400`, `401`, `413`, `500`, `502` |
| `POST /ai/evaluate-and-roast` | JSON expense + budget → `category`, `prism_confidence`, `regret_score`, `roast_text`, `audio_base64`, `latency_ms` | `200`, `400`, `401`, `422`, `500`, `502` |

</details>

<details>
<summary><b>Supported Languages (10 Indian Languages + English)</b></summary>

<br>

Source of truth: `ai-service/app/languages.py` (unknown codes default safely to `hi-IN`).

| Code | Language | Native Script | `bulbul:v4-flash` Speaker ID |
| :--- | :--- | :--- | :--- |
| `hi-IN` | Hindi | Devanagari | `aparna_hi_customer` |
| `ta-IN` | Tamil | Tamil | `gokul_ta_narration` |
| `te-IN` | Telugu | Telugu | `kavitha_te_conversation` |
| `kn-IN` | Kannada | Kannada | `chaitra_kn_conversation` |
| `ml-IN` | Malayalam | Malayalam | `shubh_enhi_ads` *(default v4 persona + `ml-IN` code)* |
| `mr-IN` | Marathi | Devanagari | `ishita_mr_conversational` |
| `bn-IN` | Bengali | Bengali | `roopa_bn_conversational` |
| `gu-IN` | Gujarati | Gujarati | `bhavik_gu_conversation` |
| `pa-IN` | Punjabi | Gurmukhi | `anand_pa_conversation` |
| `od-IN` | Odia | Odia | `shubh_enhi_ads` *(default v4 persona + `od-IN` code)* |
| `en-IN` | English | Latin | `simran_en_customer` |

</details>

<details>
<summary><b>Environment Variables &amp; Repository Layout</b></summary>

<br>

#### Environment Variables

| Variable | Where Set | Purpose / Default |
| :--- | :--- | :--- |
| `SARVAM_API_KEY` | `ai-service/.env` | *(required)* Your Sarvam AI subscription key |
| `INTERNAL_API_KEY` | `ai-service/.env` | Shared secret verified against `X-Internal-API-Key` *(dev default: `dev-internal-key-change-me`)* |
| `ALLOWED_ORIGINS` | `ai-service/.env` | Comma-separated CORS origins, `*` ignored *(default: `http://localhost:8080`)* |
| `DOC_AI_POLL_INTERVAL_SECONDS` | `ai-service/.env` | Async Document AI poll interval *(default: `0.5`)* |
| `DOC_AI_MAX_POLL_SECONDS` | `ai-service/.env` | Max Document AI wait before `504` *(default: `30.0`)* |
| `DOC_AI_CONFIDENCE_THRESHOLD` | `ai-service/.env` | Critical-field review gate *(default: `0.75`)* |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_PORT` | shell / root `.env` | Docker Compose & JDBC defaults (`sarvam_enforcer`, `postgres`, `postgres`, `5432`) |
| `POSTGRES_HOST` | `core-backend` env | PostgreSQL host *(default: `localhost`)* |
| `SPRING_DATASOURCE_URL` / `USERNAME` / `PASSWORD` | `core-backend` env | Optional direct JDBC overrides |
| `AI_SERVICE_BASE_URL` | `core-backend` env | FastAPI base URL *(default: `http://localhost:8000`)* |
| `AI_SERVICE_API_KEY` | `core-backend` env | Sent as `X-Internal-API-Key` *(default: `dev-internal-key-change-me`)* |
| `PORT` | Render / container env | Dynamic port bound in `core-backend/Dockerfile` *(default: `8080`)* |

#### Repository Layout

```text
sarvam-ai-project/
├── ai-service/                   # Stateless Python FastAPI wrapper around 5 Sarvam APIs
│   ├── app/
│   │   ├── config.py             # pydantic-settings loader
│   │   ├── doc_ai_service.py     # Document AI async extraction & normalization
│   │   ├── languages.py          # 11 languages + verified Bulbul v4 speakers
│   │   ├── main.py               # /health and /ai/* routes
│   │   ├── roast_service.py      # Prism + 105B roast + Bulbul v4 Flash TTS
│   │   ├── schemas.py            # Strict Pydantic & JSON extraction schemas
│   │   ├── security.py           # Key auth, magic bytes, prompt-injection delimiters
│   │   └── voice_service.py      # Saaras v4 codemix STT + 105B extraction & splits
│   ├── .env.example              # Copy to ai-service/.env
│   ├── requirements.txt
│   └── test_*.py                 # Live & unit smoke scripts
├── core-backend/                 # Spring Boot 4.2.1 (Java 21) system of record + static PWA
│   ├── Dockerfile                # Multi-stage Java 21 Alpine build (512 MB RAM tuned)
│   ├── mvnw / mvnw.cmd           # Maven Wrapper
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/sarvamenforcer/
│       │   ├── config/           # AiClientConfig, BudgetSeeder, RateLimitAndSecurityHeadersFilter
│       │   ├── controller/       # Health, Language, Budget, Expense, Demo controllers
│       │   ├── dto/              # API request/response records
│       │   ├── entity/           # Budget, Expense, enums
│       │   ├── exception/        # DuplicateReceiptException, GlobalExceptionHandler
│       │   ├── repository/       # JPA repositories (IST range sums)
│       │   └── service/          # AiClientService, ExpenseService
│       └── resources/
│           ├── application.properties
│           ├── demo-samples/     # Bundled invoice2.jpg, invoice4.jpg, demo_voice_hinglish.wav
│           └── static/           # Pre-built React PWA served directly by Spring Boot
├── frontend/                     # React 19 + TypeScript + Vite + Tailwind CSS v4 PWA
│   ├── public/                   # manifest.json, icon.svg
│   └── src/                      # Components, 11-language i18n, 16 kHz WAV encoder, API client
├── docs/screenshots/             # README demo screenshots
├── samples/receipts/             # invoice1.jpg .. invoice5.jpg (Kaggle test receipts)
├── compose.yaml                  # PostgreSQL 16 (postgres:16-alpine)
└── SPEC.md                       # Architecture rules & shared JSON contracts
```

</details>

---

## Known Limitations & Planned Next

### Current Limitations
- **Render free-tier cold start & rate limit:** First request after idle sleeps can take ~45–60s; `POST /api/expenses/*` and `POST /api/demo/*` are capped at `15 req/min` per IP.
- **Prism confidence on legal GST entity names:** Formal billing entity names (e.g., `SCOOTSY LOGISTICS PRIVATE LIMITED` rather than consumer brand names like `Swiggy`) can produce lower `sarvam-prism` category confidence (~54%).
- **Occasional `<expense_data>` tag leakage in Tamil LLM output:** Historical `sarvam-105b-conversations` Tamil replies occasionally echoed the wrapper tag; mitigated client-side by `sanitizeRoastText()` in `frontend/src/utils/audio.ts`.
- **Document AI latency variance:** Dense B2B/GST invoices take ~10–20s end-to-end versus faster mobile receipts.

### Planned (Not Yet Built)
- **Impulse Justification Court (`POST /ai/judge-excuse`)** — speak an excuse to get a `verdict` (`approved` / `denied`), `copium_score`, and spoken ruling via Bulbul v4 Flash.
- **"Ask My Ledger" voice query** — conversational Q&A over stored IST expenses.
- **`@Scheduled` nightly voice audit** — end-of-day spoken budget recap.
- **Hosted 90-second demo video link** *(Day 5)*.
