# Sarvam AI Financial Enforcer

**Sarvam AI Year-End Hackathon — Resolution 03: Save More Money**

A proactive multilingual financial accountability PWA that scans Indian bills/UPI screenshots, listens to code-mixed voice notes, puts impulse purchases on trial *before* you overspend, enforces daily IST spending caps in PostgreSQL, and talks back—or takes a live two-way voice call—across **10 Indian languages + `en-IN`**.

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
![Sarvam AI](https://img.shields.io/badge/Sarvam_AI-6_Products-10B981)

> **[Live Demo → sarvam-financial-enforcer.onrender.com](https://sarvam-financial-enforcer.onrender.com/)** &nbsp;•&nbsp; **[GitHub Repository → venkatesh097/sarvam-ai-project](https://github.com/venkatesh097/sarvam-ai-project)**
>
> *Note: Render's free tier sleeps when idle — the first request may take ~45–60 seconds to wake up.*

### How It Works in 3 Steps

1. **Snap, Speak, or Plead** — Drop a receipt / UPI screenshot (JPEG, PNG, TIFF, PDF), speak or type to the Voice Assistant, or plead an impulse purchase before buying.
2. **Enforce Daily IST Cap & Score Regret / Copium** — Spring Boot blocks duplicate bills via SHA-256, updates your `Asia/Kolkata` ledger in PostgreSQL, and **Sarvam Prism** routes intent, scores regret (`1–5`), or issues an Impulse Court verdict + Copium Score (`1–5`).
3. **Hear Native-Script Verdicts, Audits & Live Calls** — **Sarvam 105B** responds in your chosen persona & native script, **Bulbul v4 Flash** speaks it aloud in a 32-bar player, and **Sarvam Voice Agents** runs a live two-way **Call Enforcer** hotline.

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

> **90-second walkthrough video:** *(coming soon — Day 5)* &nbsp;•&nbsp; *Day 4 UI screenshots (Voice Assistant, Impulse Court verdict, Nightly Audit, HITL Review banner, Call Enforcer drawer) are slated for Day 5 polish.*

---

## Try the Live Demo in 60 Seconds (No Setup Required)

Open **[https://sarvam-financial-enforcer.onrender.com/](https://sarvam-financial-enforcer.onrender.com/)** — **no logins, files, or API keys needed.** Space clicks ~4–5 seconds apart so you stay under the `15 req/min` per-IP rate limit.

### A. Top 1-Click Judge Mode Bar

| Step | Button | What It Triggers | What to Look For |
| :---: | :--- | :--- | :--- |
| **1** | **Demo Hinglish Voice** | `POST /api/demo/voice` using bundled `demo_voice_hinglish.wav` (`Saaras v4` → `Prism` → `105B` → `Bulbul v4`) | Transcript, native-script roast in your active language & persona, Prism category/regret score, and playable Bulbul v4 waveform |
| **2** | **Demo Receipt** | `POST /api/demo/receipt` using bundled `invoice2.jpg` (`Document AI` → `Prism` → `105B` → `Bulbul v4`) | Extracted merchant & ₹ amount, OCR confidence, per-stage latency chips, updated Daily Budget Meter, and spoken enforcement |
| **3** | **Test Duplicate (409)** | `POST /api/demo/duplicate` re-submitting `invoice4.jpg` to the SHA-256 guard | Amber **SHA-256 Duplicate Shield** card (`HTTP 409`) with hash + existing entry `#id` — blocked before calling Document AI |
| **4** | **Reset Demo** | `POST /api/demo/reset` for `demo-user` | Clears expenses and alerts so `demo-user` returns cleanly to **`₹0 / ₹500`** (`0 entries`) for the next reviewer |

### B. Zero-Mic Day 4 Interactive Demos

| Button (Location) | Endpoint(s) | What It Demonstrates |
| :--- | :--- | :--- |
| **⚖️ Demo: Plead Impulse (₹6,000 Keyboard)** *(Voice Assistant)* | `POST /api/demo/court` | Impulse Justification Court verdict (`APPROVED`/`DENIED`) + 1–5 **Copium Score** + native-script Bulbul v4 audio in your active language & persona |
| **📊 Demo: Ask My Ledger** *(Voice Assistant)* | `POST /api/demo/ask-ledger` | Reads live PostgreSQL IST spend, remaining cap, impulse total & streak and speaks back in your chosen language & persona |
| **🌙 Nightly Voice Audit** *(Voice Assistant)* | `POST /api/audit/nightly` | Manual trigger for the scheduled 9:30 PM IST (`Asia/Kolkata`) 2-sentence end-of-day spoken wrap-up |
| **Test Low-Confidence Review** *(Expense Feed header)* | `POST /api/demo/low-confidence` + `PATCH /api/expenses/{id}/confirm` | Inserts a blurry `PENDING_CONFIRMATION` bill (`0.48` confidence) with zero OCR cost so you can edit merchant/₹ amount inline and click **Confirm & Save** |

> **Pro tip:** Switch the **11-language dropdown** or **3-Persona pill switcher** (`Strict CA`, `Indian Parent`, `Sarcastic Friend`) before clicking any demo, try the floating bottom-right **Call Enforcer** button for a live two-way voice call (requires browser mic), and click **Reset Demo** at the end so `demo-user` returns to `₹0 / ₹500`.

---

## Using the App With Your Own Receipts, Voice & Live Calls

- **11 Languages + Auto-Detect Spoken Language:** Pick any of the **11 languages** (10 Indian languages + `en-IN`) in the top bar for instant UI translation and native-script audio. Turn **Auto-Detect Spoken Language** ON in the Voice Assistant to speak a different supported Indian language and automatically get the reply in the detected language.
- **3 Enforcer Personas:** Toggle between **Strict CA** (blunt, numbers-first), **Indian Parent** (guilt-tripping FD/gold comparisons), and **Sarcastic Friend** (witty roast) — persisted in `localStorage` and applied across roasts, assistant replies, impulse court rulings, and nightly audits.
- **Inline Daily Budget Cap & Savings Streak:** Click **Daily Cap ₹500** in the top bar to edit your daily IST cap (`PUT /api/budget`); the Budget Meter and consecutive under-budget Savings Streak update immediately.
- **Receipts, UPI Screenshots & HITL Review:** Drop or pick any JPEG, PNG, TIFF, or PDF (max **10 MB**), including **GPay/PhonePe UPI screenshots** (try the 5 sample invoices in `samples/receipts/`). Low-confidence parses flag as `PENDING_CONFIRMATION` with an inline amber banner to edit merchant/amount and **Confirm & Save**.
- **Voice Assistant, Bill Splits & Copy Buttons:** Record **16 kHz mono WAV** (≤29s) or type (≤400 chars) to log expenses, ask ledger questions, plead an impulse buy, or change your daily budget cap. Speak group splits (e.g., *"Paid 1200 for dinner split among 4 friends"* → logs ₹300 as `Dinner (Split 1/4)`), split any Expense Feed row `2–10` ways (`PATCH /api/expenses/{id}/split`), copy any roast/verdict in 1 click, or copy a pre-formatted **WhatsApp Split Reminder**.
- **Live Call Enforcer (Floating Bottom-Right Hotline):** Click **Call Enforcer** for a real-time, interruptible two-way accountability call via `@sarvam/voice-agents-sdk/browser` — complete with live **You** / **Enforcer** transcript, RMS speaking indicator, **Mute / Unmute**, and **End Call**.

> **Good to Know**
> - **Cold start:** Render's free tier may take **~45–60s** to wake up on the first request.
> - **Rate limits:** Mutating AI endpoints (`POST /api/expenses/*`, `POST /api/demo/*`, `POST /api/assistant/*`, `POST /api/audit/*`, and `POST`/`PUT /api/sarvam/*`) allow **15 req/min per IP** (`HTTP 429` + `Retry-After`); `GET /api/sarvam/*` allows **30 req/min per IP**.
> - **Browser mic & autoplay:** If a browser blocks automatic playback, tap **Play** on the 32-bar waveform player. Live calls and browser mic recording require allowing microphone access (`Permissions-Policy: microphone=(self)`).
> - **Live call key:** Server-side **Call Enforcer** sessions require `SARVAM_VOICE_AGENT_API_KEY` on the backend; without it, `/api/sarvam/**` safely returns `HTTP 503` while every other feature works normally.
> - **Install as PWA:** Ships with `manifest.json` and `icon.svg` for **"Add to Home Screen"** on mobile browsers.

---

## Run Locally in ~3 Minutes (Copy-Paste Quickstart)

### Prerequisites
- **Docker Desktop** (for PostgreSQL 16 via `compose.yaml`)
- **Python 3.11+** (with `uv` or `pip`)
- **Java 21 JDK** (`mvnw` / `mvnw.cmd` is included — no global Maven install needed)
- A **Sarvam AI API key**
- *Optional:* **Node.js** (only needed if you edit and rebuild `frontend/`)

### 1. Clone & Configure Environment

```powershell
# Windows PowerShell
git clone https://github.com/venkatesh097/sarvam-ai-project.git
Set-Location sarvam-ai-project
Copy-Item ai-service\.env.example ai-service\.env
Copy-Item .env.example .env
# Edit ai-service\.env and set your real SARVAM_API_KEY
```

*(Keep `INTERNAL_API_KEY=dev-internal-key-change-me` for local dev so it matches `core-backend`'s default `AI_SERVICE_API_KEY`. `SARVAM_VOICE_AGENT_API_KEY` in root `.env` / shell is optional — without it, all features work and `/api/sarvam/**` safely returns `HTTP 503`.)*

### 2. Start PostgreSQL 16 (repo root)

```powershell
docker compose up -d
```

### 3. Start FastAPI `ai-service` (port `8000`)

```powershell
Set-Location ai-service
uv venv .venv; uv pip install -r requirements.txt   # one-time setup (or: python -m venv .venv; pip install -r requirements.txt)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 4. Start Spring Boot `core-backend` (port `8080`)

In a second terminal (repo root):

```powershell
Set-Location core-backend
# Optional: set $env:SARVAM_VOICE_AGENT_API_KEY = "your_voice_agent_key" for live Call Enforcer
.\mvnw.cmd spring-boot:run
```

`core-backend` already serves the pre-built React PWA from `core-backend/src/main/resources/static/` — **no `npm` build is required** just to run locally!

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
| Garbled Hindi/Indic text or alias errors in PowerShell | Use `curl.exe` (not PowerShell's `curl` alias) and run `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8` before printing Indic JSON. |
| `JAVA_HOME` / unsupported class version on `mvnw.cmd` | Confirm Java 21 is active (`java -version`) and `JAVA_HOME` points to JDK 21. |
| Port `5432` already in use | Set `$env:POSTGRES_PORT="5433"` (or in root `.env`) before `docker compose up -d` and `spring-boot:run`. |
| `HTTP 401` between Spring Boot and FastAPI | Ensure `INTERNAL_API_KEY` in `ai-service/.env` matches `AI_SERVICE_API_KEY` in `core-backend` (both default to `dev-internal-key-change-me`). |
| `HTTP 503 voice_agent_unconfigured` on **Call Enforcer** | Set `SARVAM_VOICE_AGENT_API_KEY` in the Spring Boot environment and restart; without it, the proxy intentionally refuses session requests. |

---

## Architecture & All 6 Sarvam AI Products

```mermaid
flowchart LR
    UI["Browser / PWA (frontend/ -> static/)"]
    SDK["Call Enforcer (@sarvam/voice-agents-sdk/browser)"]
    Core["core-backend (Java 21, Spring Boot 4.2.1, :8080)"]
    DB[("PostgreSQL 16 (IST Ledger + SHA-256)")]
    AI["ai-service (Python 3.11+, FastAPI, :8000)"]
    SarvamRT["Sarvam Voice Agents (apps.sarvam.ai)"]
    DocAI["Document AI (doc_ai.extract)"]
    Saaras["Saaras v4 (saaras:v4, codemix)"]
    Prism["Sarvam Prism (sarvam-prism)"]
    Chat["Sarvam 105B (sarvam-105b-conversations)"]
    Bulbul["Bulbul v4 Flash (bulbul:v4-flash)"]

    UI -->|"Same-origin /api/* + Rate Limit"| Core
    SDK -->|"/api/sarvam/** (no key in browser)"| Core
    Core -->|"IST Budget, HITL & 9:30 PM Cron"| DB
    Core -->|"X-API-Key Passthrough Proxy"| SarvamRT
    Core -->|"HTTP/1.1 + X-Internal-API-Key"| AI
    AI -->|"Async Poll (0.5s / 30s max)"| DocAI
    AI -->|"STT + Auto-Detect + Keyterms"| Saaras
    AI -->|"Decisions API"| Prism
    AI -->|"Extraction, Replies & Audits"| Chat
    AI -->|"Base64 WAV TTS"| Bulbul
```

| # | Sarvam Product | Model / SDK ID | Module / File Path | What It Does for the User |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Document AI** | `doc_ai.extract` (`mode="basic"`, `output_format="json"`) | `ai-service/app/doc_ai_service.py` | Extracts `merchant`, `amount_inr`, `date`, and `payment_mode` from Indian receipts/PDFs with per-field confidence gating (`0.75`). |
| **2** | **Saaras** | `saaras:v4` (`mode="codemix"`) | `ai-service/app/voice_service.py`, `ai-service/app/assistant_service.py` | Transcribes Hinglish/code-mixed Indic audio (≤30s) with 15 payment/food keyterms and optional spoken-language auto-detection. |
| **3** | **Sarvam Prism** | `sarvam-prism` (`client.decisions.create`) | `ai-service/app/roast_service.py`, `ai-service/app/assistant_service.py` | Classifies spending (`essential`/`impulse`/`recurring`) + regret (`1–5`), routes 4 assistant intents, and delivers Impulse Court `approved`/`denied` verdict + Copium Score (`1–5`). |
| **4** | **Sarvam 105B** | `sarvam-105b-conversations` | `ai-service/app/voice_service.py`, `roast_service.py`, `assistant_service.py`, `personas.py` | Extracts structured JSON & group-split shares and writes native-script persona roasts, ledger answers, court rulings, and 2-sentence nightly audits. |
| **5** | **Bulbul** | `bulbul:v4-flash` | `ai-service/app/roast_service.py`, `assistant_service.py`, `languages.py` | Synthesizes base64 WAV audio in native script across 11 languages using verified v4 persona speakers for the 32-bar waveform player. |
| **6** | **Sarvam Voice Agents** | `@sarvam/voice-agents-sdk/browser` (`^0.0.42`) | `frontend/src/components/LiveCallWidget.tsx`, `core-backend/.../SarvamWidgetProxyController.java` | Powers the floating **Call Enforcer** two-way voice hotline via server-side `/api/sarvam/**` passthrough proxy (zero API keys in browser). |

---

## Security, Guardrails & Measured Benchmarks

### Verified Guardrails
- **Server-side key isolation:** All `/ai/*` routes verify `X-Internal-API-Key` using constant-time `hmac.compare_digest` (only `/health` is public on `ai-service`). Live Voice Agent sessions pass through `SarvamWidgetProxyController` (`/api/sarvam/**`) with path-traversal and host-injection checks, attaching `X-API-Key` strictly server-side.
- **Pre-OCR SHA-256 duplicate blocking:** `core-backend` hashes receipt bytes and returns **`HTTP 409 Conflict`** before calling FastAPI — zero wasted Document AI quota.
- **Magic-byte & size/duration validation:** Sniffs actual file headers (JPEG, PNG, PDF, TIFF for receipts; WAV, MP3, OGG/OPUS, WebM, M4A for voice) with **10 MB** receipt / **5 MB** voice caps, **12 MB** multipart request limit, **30s** PCM WAV cap, **400-char** text-override cap, and **1 MB** proxy body cap.
- **Prompt-injection framing & XML tag stripping:** Untrusted merchant/transcript inputs are sanitized and wrapped in `<expense_data>...</expense_data>` delimiters (`app/security.py`). Leaked wrapper tags are stripped both **server-side** (`strip_expense_data_tags` in `roast_service.py` and `assistant_service.py`) and **client-side** (`sanitizeRoastText()` in `frontend/src/utils/audio.ts`).
- **Interactive HITL review guardrail:** Low-confidence receipts save as `PENDING_CONFIRMATION` and surface inline **Merchant** / **Amount (₹)** inputs with **Confirm & Save** (`PATCH /api/expenses/{id}/confirm`).
- **Rate limiting, CSP & permissions headers:** `RateLimitAndSecurityHeadersFilter` enforces `15 req/min` per IP on mutating AI & `/api/sarvam/*` session endpoints (`30 req/min` on `GET /api/sarvam/*`), plus `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy: microphone=(self)`, and a scoped `Content-Security-Policy` covering Google Fonts, `blob:`/`data:` audio worklets, and `*.sarvam.ai` / `*.livekit.cloud` WebSocket/WebRTC origins.
- **HTTP/1.1 timeouts & 512 MB container tuning:** `RestClient` forces HTTP/1.1 (`5s` connect / `45s` read); `SarvamWidgetProxyController` uses HTTP/1.1 (`10s` connect / `30s` request); `core-backend/Dockerfile` runs a multi-stage Java 21 Alpine build with `-XX:MaxRAMPercentage=65.0 -XX:+UseSerialGC -Dserver.port=${PORT:-8080}`.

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
| `GET /api/expenses?userId=demo-user` | Lists expenses (newest first) + IST `budget` + `streak` | `200` |
| `PUT /api/budget` | Upserts `{ userId, dailyLimitInr }` and returns refreshed IST budget summary | `200`, `400` |
| `POST /api/expenses/receipt` | Multipart receipt (`file`, optional `userId`, `language`, `languageCode`, `persona`): SHA-256 dedupe → OCR → save → roast/TTS | `201`, `400`, `409`, `413`, `429`, `502`, `504` |
| `POST /api/expenses/voice` | Multipart audio (`file`, optional `userId`, `languageCode`, `persona`): voice parse → save → roast/TTS | `201`, `400`, `413`, `429`, `502`, `504` |
| `PATCH /api/expenses/{id}/split` | JSON `{ splitCount }` or `{ myShareInr }` — recalculates share, budget & streak | `200`, `400`, `404` |
| `PATCH /api/expenses/{id}/confirm` | JSON `{ merchant?, amountInr }` — HITL confirms a `PENDING_CONFIRMATION` row and refreshes budget & streak | `200`, `400`, `404` |
| `POST /api/assistant/voice` | Multipart (`file` or `textQuery`, `userId`, `languageCode`, `persona`, `autoDetectLanguage`): routes intent, mutates ledger when needed, replies with audio | `200`, `400`, `413`, `429`, `502`, `504` |
| `POST /api/audit/nightly` | Manual trigger for the 9:30 PM IST nightly voice audit (`userId`, `languageCode`, `persona`) | `200`, `429`, `502`, `504` |
| `POST /api/demo/receipt` | Runs bundled `invoice2.jpg` (`userId`, `languageCode`, `persona`) | `201`, `429`, `502`, `504` |
| `POST /api/demo/voice` | Runs bundled `demo_voice_hinglish.wav` (`userId`, `languageCode`, `persona`) | `201`, `429`, `502`, `504` |
| `POST /api/demo/duplicate` | Re-submits seeded `invoice4.jpg` to demonstrate SHA-256 `HTTP 409` blocking | `409`, `201`, `429` |
| `POST /api/demo/court` | Runs ₹6,000 mechanical-keyboard Impulse Court appeal (`userId`, `languageCode`, `persona`) | `200`, `429`, `502`, `504` |
| `POST /api/demo/ask-ledger` | Runs live PostgreSQL ledger audit (`userId`, `languageCode`, `persona`) | `200`, `429`, `502`, `504` |
| `POST /api/demo/low-confidence` | Seeds a blurry `PENDING_CONFIRMATION` receipt (`0.48` conf, no OCR credit used) | `201`, `429` |
| `POST /api/demo/reset` | Resets `demo-user` expenses and restores ₹500 daily cap | `200`, `429` |
| `GET/POST/PUT/OPTIONS /api/sarvam/**` | Server-side passthrough proxy to `https://apps.sarvam.ai/api/app-runtime/*` attaching `X-API-Key` | Upstream, `400`, `413`, `429`, `502`, `503` |

#### `ai-service` (FastAPI — requires `X-Internal-API-Key` on `/ai/*`)

| Method & Path | Purpose | Status Codes |
| :--- | :--- | :--- |
| `GET /health` | Public liveness check (`{"status":"ok","service":"ai-service"}`) | `200` |
| `GET /ai/languages` | Returns 11 supported languages + verified `bulbul:v4-flash` speakers | `200`, `401` |
| `POST /ai/parse-receipt` | Multipart receipt (`file`, `language="en-IN"`) → 7-key JSON + `X-Field-Confidences` header | `200`, `400`, `401`, `413`, `500`, `502`, `504` |
| `POST /ai/parse-voice` | Multipart audio (`file`) → `transcript`, `merchant`, `amount_inr`, `needs_review`, `latency_ms` | `200`, `400`, `401`, `413`, `500`, `502` |
| `POST /ai/evaluate-and-roast` | JSON expense + budget + optional `persona` → `category`, `prism_confidence`, `regret_score`, `roast_text`, `audio_base64`, `latency_ms` | `200`, `400`, `401`, `422`, `500`, `502` |
| `POST /ai/assistant/transcribe-and-route` | Multipart (`file` or `text_override` ≤400 chars, `language_code`, `auto_detect_language`) → detected/effective language, Prism `intent` + confidence, extracted fields | `200`, `400`, `401`, `413`, `500`, `502` |
| `POST /ai/assistant/respond` | JSON (`intent` incl. `nightly_audit`, live ledger stats, `persona`, `language_code`) → optional Court `verdict` + `copium_score`, native-script `reply_text`, `audio_base64` | `200`, `400`, `401`, `422`, `500`, `502` |

</details>

<details>
<summary><b>Supported Languages (10 Indian + English) &amp; Enforcer Personas</b></summary>

<br>

#### Supported Languages (`ai-service/app/languages.py`; unknown codes default safely to `hi-IN`)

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

#### Enforcer Personas (`ai-service/app/personas.py`; unknown IDs default safely to `strict_ca`)

| ID | Display Name | Tone |
| :--- | :--- | :--- |
| `strict_ca` *(default)* | Strict CA | Blunt, numbers-first Indian Chartered Accountant leading with exact rupees, percentages, and budget discipline |
| `indian_parent` | Indian Parent | Dramatic, affectionate Indian parent comparing overspends to household savings, gold, or Fixed Deposits (FDs) |
| `sarcastic_friend` | Sarcastic Friend | Witty, playful Indian best friend roasting discretionary spends with relatable humor |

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
| `SARVAM_VOICE_AGENT_API_KEY` | root `.env` / `core-backend` env | *(optional)* Server-side key for `/api/sarvam/**` Call Enforcer sessions (`503` if unset) |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_PORT` | shell / root `.env` | Docker Compose & JDBC defaults (`sarvam_enforcer`, `postgres`, `postgres`, `5432`) |
| `POSTGRES_HOST` | `core-backend` env | PostgreSQL host *(default: `localhost`)* |
| `SPRING_DATASOURCE_URL` / `USERNAME` / `PASSWORD` | `core-backend` env | Optional direct JDBC overrides |
| `AI_SERVICE_BASE_URL` | `core-backend` env | FastAPI base URL *(default: `http://localhost:8000`)* |
| `AI_SERVICE_API_KEY` | `core-backend` env | Sent as `X-Internal-API-Key` *(default: `dev-internal-key-change-me`)* |
| `PORT` | Render / container env | Dynamic port bound in `core-backend/Dockerfile` *(default: `8080`)* |

#### Repository Layout

```text
sarvam-ai-project/
├── .env.example                  # Placeholder for SARVAM_VOICE_AGENT_API_KEY
├── compose.yaml                  # PostgreSQL 16 (postgres:16-alpine)
├── SPEC.md                       # Architecture rules & shared JSON contracts
├── ai-service/                   # Stateless Python FastAPI microservice (5 Sarvam APIs)
│   ├── app/
│   │   ├── assistant_service.py  # Saaras v4 + Prism routing, Court, Ledger Q&A, Nightly Audit
│   │   ├── config.py             # pydantic-settings loader
│   │   ├── doc_ai_service.py     # Document AI async extraction & normalization
│   │   ├── languages.py          # 11 languages + verified Bulbul v4 speakers
│   │   ├── main.py               # /health and /ai/* routes
│   │   ├── personas.py           # strict_ca, indian_parent, sarcastic_friend
│   │   ├── roast_service.py      # Prism + 105B roast + Bulbul v4 Flash TTS
│   │   ├── schemas.py            # Strict Pydantic & JSON extraction schemas
│   │   ├── security.py           # Key auth, magic bytes, <expense_data> guard & tag stripper
│   │   └── voice_service.py      # Saaras v4 codemix STT + 105B extraction & splits
│   ├── .env.example              # Copy to ai-service/.env
│   ├── requirements.txt
│   └── test_*.py                 # Unit (mocked SDK) & live smoke scripts
├── core-backend/                 # Spring Boot 4.2.1 (Java 21) system of record + static PWA
│   ├── Dockerfile                # Multi-stage Java 21 Alpine build (512 MB RAM tuned)
│   ├── mvnw / mvnw.cmd           # Maven Wrapper
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/sarvamenforcer/
│       │   ├── config/           # AiClientConfig, BudgetSeeder, RateLimitAndSecurityHeadersFilter
│       │   ├── controller/       # Health, Language, Budget, Expense, Demo, Assistant, Audit, SarvamWidgetProxy
│       │   ├── dto/              # Request/response records
│       │   ├── entity/           # Budget, Expense, enums
│       │   ├── exception/        # DuplicateReceiptException, GlobalExceptionHandler
│       │   ├── repository/       # JPA repositories (IST range sums, impulse totals)
│       │   └── service/          # AiClientService, AssistantService, ExpenseService, NightlyAuditService
│       └── resources/
│           ├── application.properties
│           ├── demo-samples/     # Bundled invoice2.jpg, invoice4.jpg, demo_voice_hinglish.wav
│           └── static/           # Pre-built React PWA served directly by Spring Boot
├── frontend/                     # React 19 + TypeScript + Vite + Tailwind CSS v4 PWA
│   ├── package.json              # Includes @sarvam/voice-agents-sdk (^0.0.42)
│   ├── public/                   # manifest.json, icon.svg
│   └── src/
│       ├── api/client.ts         # Same-origin /api/* client
│       ├── components/           # CommandBar, JudgeModeBanner, HeroKpiStrip, VoiceAssistantPanel,
│       │                         # CapturePanel, EnforcementCard, WaveformPlayer, ExpenseFeed,
│       │                         # DuplicateGuardCard, LiveCallWidget
│       ├── i18n/translations.ts  # Full 11-language UI strings
│       ├── types/api.ts
│       └── utils/audio.ts        # 16 kHz mono WAV encoder, clipboard helper, XML sanitizer
├── docs/screenshots/             # Verified README demo PNGs
└── samples/receipts/             # invoice1.jpg .. invoice5.jpg (test receipts)
```

</details>

---

## Known Limitations & Day 5 Polish

### Current Limitations
- **Render free-tier cold start & rate limits:** First request after idle sleep can take ~45–60s; mutating AI & session routes are capped at `15 req/min` per IP (`30 req/min` for `GET /api/sarvam/*`).
- **Prism confidence on legal GST entity names:** Formal billing names (e.g., `SCOOTSY LOGISTICS PRIVATE LIMITED` instead of `Swiggy`) can produce lower `sarvam-prism` category confidence (~54%).
- **Document AI latency variance:** Dense B2B/GST invoices take ~10–20s end-to-end versus faster mobile receipts.
- **Live Voice Agent prerequisites:** Two-way **Call Enforcer** calls require browser microphone permission, a committed Sarvam Voice Agent version, and `SARVAM_VOICE_AGENT_API_KEY` set on the backend (otherwise `/api/sarvam/**` safely returns `HTTP 503`).

### Final Day 5 Checklist
- Record and link the **90-second walkthrough video** showcasing the live demo, Impulse Court, Nightly Audit, HITL Confirm, and Call Enforcer hotline.
- Capture fresh **Day 4 screenshots** (Voice Assistant panel, Impulse Court verdict/Copium meter, Nightly Audit, HITL Confirm banner, and floating Call Enforcer call drawer) to complement the current Day 3 screenshots in `docs/screenshots/`.
