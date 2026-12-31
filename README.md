# Sarvam AI Financial Enforcer

**Sarvam AI Year-End Hackathon — Resolution 03: Save More Money**

A proactive multilingual financial accountability **PWA & Android app (TWA)** that scans Indian bills and UPI screenshots, listens to code-mixed voice notes, puts impulse purchases on trial *before* you overspend, tracks daily IST spending caps and a 365-day discipline heatmap in PostgreSQL, and talks back — or takes a live two-way voice call — across **10 Indian languages + `en-IN`**.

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
![Android TWA](https://img.shields.io/badge/Android-TWA_APK_v1.0.0-3DDC84?logo=android&logoColor=white)
![Sarvam AI](https://img.shields.io/badge/Sarvam_AI-6_Products-10B981)

> **[Live Demo → sarvam-financial-enforcer.onrender.com](https://sarvam-financial-enforcer.onrender.com/)** &nbsp;•&nbsp; **[AI Service Health → /health](https://sarvam-ai-project.onrender.com/health)** &nbsp;•&nbsp; **[Android APK (`v1.0.0`) → GitHub Release](https://github.com/venkatesh097/sarvam-ai-project/releases/tag/v1.0.0)** &nbsp;•&nbsp; **[GitHub Repo → venkatesh097/sarvam-ai-project](https://github.com/venkatesh097/sarvam-ai-project)**
>
> **90-Second Demo Video:** *(coming soon — paste YouTube URL here once uploaded)*  
> **Wake-Up Note:** Both services run on Render's free tier and sleep independently after ~15 minutes idle. Open **[AI Service Health (`sarvam-ai-project.onrender.com/health`)](https://sarvam-ai-project.onrender.com/health)** first until it shows `{"status":"ok"}` (~45–60s), then open the main app so AI features respond immediately without a `502`.

### How It Works in 3 Steps

1. **Snap, Speak, or Plead** — Drop a receipt or UPI screenshot (JPEG, PNG, TIFF, PDF), speak or type to the Voice Assistant, or plead an impulse purchase before buying.
2. **Enforce Daily IST Cap, Heatmap & Score Regret/Copium** — Spring Boot blocks duplicate bills via SHA-256, updates your `Asia/Kolkata` ledger and 365-day discipline heatmap in PostgreSQL, and **Sarvam Prism** routes intent, scores regret (`1–5`), or issues an Impulse Court verdict + Copium Score (`1–5`).
3. **Hear Native-Script Verdicts, Audits & Live Calls** — **Sarvam 105B** responds in your chosen persona & native script, **Bulbul v4 Flash** speaks it aloud in a 32-bar waveform player, and **Sarvam Voice Agents** runs a real-time two-way **Call Enforcer** hotline.

---

## Visual Demo Preview

| Voice Assistant, Personas & Call Enforcer (`en-IN`) | Hindi Impulse Court & Copium Score (`hi-IN`) |
| :---: | :---: |
| ![Day 4 dashboard with 1-Click Judge Mode, Daily Budget Meter, Savings Streak, Voice Assistant, and floating Call Enforcer button](docs/screenshots/day4-voice-assistant.png) | ![Hindi Impulse Court ruling DENIED with Copium Score 4.0/5 and Bulbul v4 waveform player in Indian Parent persona](docs/screenshots/day4-impulse-court-hi.png) |
| **Main workspace** with quick-action bar, daily budget meter, streak, Voice Assistant, and floating **Call Enforcer** hotline pill. | **Impulse Court (`hi-IN`, Indian Parent):** verdict `नामंज़ूर` (DENIED), **Copium Score 4.0/5**, and playable native-script Bulbul v4 audio. |

| Tamil Live Ledger Q&A (`ta-IN`, Strict CA) | Auto-Detect Spoken Language & Budget Update |
| :---: | :---: |
| ![Tamil Ask My Ledger response displaying IST spend, remaining cap, impulse spend, and streak with waveform audio](docs/screenshots/day4-tamil-ledger.png) | ![Voice Assistant with Auto-Detect Spoken Language toggled on updating daily cap to ₹800 at 97% Prism confidence](docs/screenshots/day4-budget-autodetect.png) |
| **Ask My Ledger (`ta-IN`, Strict CA):** queries live PostgreSQL IST totals and speaks back in native Tamil script. | **Auto-Detect ON:** parses *"Set my daily budget to 800 rupees"* (`97%` confidence), updates PostgreSQL cap, and confirms aloud. |

| Mobile Tamil HITL Low-Confidence Review (`390px`) | Localized SHA-256 Duplicate Shield (`HTTP 409`, `hi-IN`) |
| :---: | :---: |
| ![Mobile Tamil viewport showing PENDING_CONFIRMATION receipt at 48% OCR confidence with inline edit and Confirm & Save button](docs/screenshots/day4-mobile-tamil-hitl.png) | ![Amber SHA-256 Duplicate Shield HTTP 409 card localized in Hindi with truncated hash and existing entry ID](docs/screenshots/duplicate-shield.png) |
| **Human-in-the-loop review (`ta-IN`, mobile):** flags blurry bills (`48%` OCR) with inline Merchant / ₹ Amount edit & **Confirm & Save**. | **SHA-256 Duplicate Shield (`HTTP 409`):** catches re-uploaded receipts *before* Document AI runs — zero quota wasted. |

<details>
<summary><b>More screenshots (Day 3: dashboard, voice waveform, live timings, bill split, recorder, mobile Tamil)</b></summary>

<br>

| Clean 11-Language Dashboard (`en-IN`) | Hinglish Voice Roast & 32-Bar Player (`hi-IN`) |
| :---: | :---: |
| ![Idle dashboard showing the 11-language selector, Judge Mode toolbar, and daily budget KPI strip](docs/screenshots/dashboard.png) | ![Hindi voice roast with Saaras v4 transcript, pipeline latencies, and 32-bar Bulbul v4 waveform player](docs/screenshots/voice-waveform.png) |

| Over-Budget Meter & Pipeline Timings | Inline Group-Split & WhatsApp Reminder |
| :---: | :---: |
| ![Daily budget meter over cap alongside pipeline stepper timings](docs/screenshots/pipeline-streak.png) | ![Expense feed showing an active 1/2 bill split and Copy WhatsApp Split Reminder button](docs/screenshots/pipeline-split.png) |

| Mobile Tamil UI (`390×844`, `ta-IN`) | In-Browser 16 kHz WAV Voice Recorder |
| :---: | :---: |
| ![Mobile 390px viewport showing Tamil localization with zero horizontal overflow](docs/screenshots/mobile-tamil.png) | ![Live Capture Voice tab with pulsing microphone button and audio upload fallback](docs/screenshots/voice-recorder.png) |

</details>

> **90-second walkthrough video:** *(coming soon — link to be added here once uploaded)*  
> *Note on screenshot freshness: The captures above show the verified Day 3 & Day 4 flows (the Day 4 shots use the earlier dark theme). Fresh Day 5 shots for the editorial welcome screen (`/`), 365-day discipline heatmap, Warm Light / Midnight Dark Ledger toggle, `/create-account` & `/signin` pages, custom brand seal icon, and updated consumer-friendly button labels can be dropped in next.*

---

## Try the Live Demo in 60 Seconds (No Setup Required)

Open **[https://sarvam-financial-enforcer.onrender.com/](https://sarvam-financial-enforcer.onrender.com/)** — the root `/` page shows a lightweight welcome screen with **`Open Workspace (No Account)`** leading straight to **`/app`** (default `demo-user` sandbox). **No signup, files, or API keys are required.** Space clicks ~4–5 seconds apart to stay under the `15 req/min` per-IP rate limit.

*(In the live UI, consumer-friendly labels like **Quick Actions**, **Try Sample Receipt**, **Try Hinglish Voice**, and **Clear Entries** power the underlying Judge Mode / `demo-user` endpoints below.)*

### Before You Click — 2-Step Cloud Wake-Up

| Step | Action | What to Expect |
| :---: | :--- | :--- |
| **1** | **Wake AI Service:** Open **[https://sarvam-ai-project.onrender.com/health](https://sarvam-ai-project.onrender.com/health)** | Wait up to ~45–60s until it returns `{"status":"ok"}`. *(Opening the bare root URL `/` returns `{"detail":"Not Found"}` by design because FastAPI serves API routes only — always use `/health`. All `/ai/*` routes remain protected by `X-Internal-API-Key`.)* |
| **2** | **Open Main App:** Open **[https://sarvam-financial-enforcer.onrender.com/](https://sarvam-financial-enforcer.onrender.com/)** *(or `/app` directly for zero-login Guest Mode)* | Wait for the page and the 11-language dropdown to load, then click the demo buttons below. |

> **If you see a hiccup:** If the language dropdown fails to populate or an AI button shows a temporary `HTTP 502` banner, wait ~30–60 seconds for the Python AI service to finish waking and click the button once more.

### A. Top 1-Click Judge Mode Bar *(labeled **Quick Actions** in the UI)*

| Step | Button (UI Label) | What It Triggers | What to Look For |
| :---: | :--- | :--- | :--- |
| **1** | **Try Hinglish Voice** *(Demo Hinglish Voice)* | `POST /api/demo/voice` using bundled `demo_voice_hinglish.wav` (`Saaras v4` → `Prism` → `105B` → `Bulbul v4`) | Transcript, native-script roast in your active language & persona, Prism category/regret score, and playable Bulbul v4 waveform |
| **2** | **Try Sample Receipt** *(Demo Receipt)* | `POST /api/demo/receipt` using bundled `invoice2.jpg` (`Document AI` → `Prism` → `105B` → `Bulbul v4`) | Extracted merchant & ₹ amount, OCR confidence, per-stage latency chips, updated Daily Budget Meter, and spoken enforcement |
| **3** | **Test Duplicate (409)** | `POST /api/demo/duplicate` re-submitting `invoice4.jpg` to the SHA-256 guard | Amber **SHA-256 Duplicate Shield** card (`HTTP 409`) with hash + existing entry `#id` — blocked before calling Document AI |
| **4** | **Clear Entries** *(Reset Demo)* | `POST /api/demo/reset` for `demo-user` | Clears expenses and alerts so `demo-user` returns cleanly to **`₹0 / ₹500`** (`0 entries`) for the next reviewer |

### B. Zero-Mic Interactive Demos

| Button (Location) | Endpoint(s) | What It Demonstrates |
| :--- | :--- | :--- |
| **⚖️ Try Impulse Court (₹6,000 Keyboard)** *(Voice Assistant)* | `POST /api/demo/court` | Impulse Justification Court verdict (`APPROVED`/`DENIED`) + 1–5 **Copium Score** + native-script Bulbul v4 audio in your active language & persona |
| **📊 Ask My Ledger** *(Voice Assistant)* | `POST /api/demo/ask-ledger` | Reads live PostgreSQL IST spend, remaining cap, impulse total & streak and speaks back in your chosen language & persona |
| **🌙 Nightly Voice Audit** *(Voice Assistant)* | `POST /api/audit/nightly` | Manual trigger for the scheduled 9:30 PM IST (`Asia/Kolkata`) end-of-day spoken wrap-up |
| **Test Low-Confidence Review** *(Expense Feed header)* | `POST /api/demo/low-confidence` + `PATCH /api/expenses/{id}/confirm` | Inserts a blurry `PENDING_CONFIRMATION` bill (`0.48` confidence) with zero OCR cost for inline Merchant / ₹ Amount editing and **Confirm & Save** |

> **Tip:** Try the **11-language dropdown** (smoothly crossfades), the **3-Persona sliding switcher** (`Strict CA`, `Indian Parent`, `Sarcastic Friend`), the **Warm Light / Midnight Dark Ledger toggle**, the **365-day discipline heatmap**, and the floating bottom-right **Call Enforcer** pill (requires mic). Finish with **Clear Entries** (`Reset Demo`) so `demo-user` returns to `₹0 / ₹500`.

---

## Using the App With Your Own Receipts, Voice, Accounts & Android App

- **Zero-Login Guest Mode vs. Personal Accounts:** Anyone can jump from `/` straight into `/app` as a guest (`demo-user`) with zero signup. Optionally create a personal ledger via **Email + Password** or **Google Identity Services** on `/create-account` and `/signin` (isolated per account in PostgreSQL), with dedicated `/faq` and `/privacy` routes explaining how data is handled.
- **11 Languages + Auto-Detect Spoken Language:** Switch between **10 Indian languages + `en-IN`** anytime for instant UI translation and native-script audio. Turn **Auto-Detect Spoken Language** ON in the Voice Assistant to speak any supported Indian language and get the reply back in the detected language.
- **3 Enforcer Personas:** Slide cleanly between **Strict CA** (blunt, numbers-first), **Indian Parent** (guilt-tripping FD/gold comparisons), and **Sarcastic Friend** (witty roast) — persisted in `localStorage` and applied across roasts, assistant replies, Impulse Court verdicts, and nightly audits.
- **Daily Budget Cap, Savings Streak & 365-Day Heatmap:** Click **Daily Cap ₹500** in the top bar to edit your daily IST cap (`PUT /api/budget`), track consecutive under-budget days, and inspect the full-width 52-week savings discipline calendar (`GET /api/expenses/heatmap`, levels `0–4` in `Asia/Kolkata`).
- **Receipts, UPI Screenshots & HITL Review:** Drop or select any JPEG, PNG, TIFF, or PDF (max **10 MB**), including GPay/PhonePe screenshots — try the 5 sample bills in `samples/receipts/` (`invoice1.jpg`–`invoice5.jpg`). Low-confidence parses flag as `PENDING_CONFIRMATION` for inline **Confirm & Save**.
- **Voice Assistant, Bill Splits & WhatsApp Reminders:** Record **16 kHz mono WAV** (≤30s) or type (≤400 chars) to log expenses, ask ledger questions, plead an impulse buy, update your daily cap, or split bills (e.g., *"Paid 1200 for dinner split among 4 friends"*). Split any Expense Feed row `2–10` ways (`PATCH /api/expenses/{id}/split`), copy any roast/verdict in one click, or copy a pre-formatted **WhatsApp Split Reminder**.
- **Live Call Enforcer (Floating Bottom-Right Hotline):** Click **Call Enforcer** for a real-time, interruptible two-way accountability call with **Mute / Unmute**, **End Call**, speaking indicator, and live **You** / **Enforcer** transcript.
- **Installable PWA & Android APK (`v1.0.0`):** Download `Financial Enforcer.apk` from the **[`v1.0.0` GitHub Release](https://github.com/venkatesh097/sarvam-ai-project/releases/tag/v1.0.0)** (Trusted Web Activity wrapping the live web app with `manifest.json`, `sw.js`, `offline.html`, custom `?v=2` PNG icons, and live `/.well-known/assetlinks.json` for `com.sarvamenforcer.app`), or use **"Add to Home Screen"** in mobile browsers. Self-signed APKs trigger Android's unknown-apps / Play Protect prompt; signing keys stay private and are never committed to Git.

> **Good to Know**
> - **Cold start (two separate services):** `core-backend` (Spring Boot + React UI) and `ai-service` (Python FastAPI) are **two separate Render Free web services** that spin down independently after ~15 minutes of inactivity. Waking only the main website can still trigger a brief `502 Bad Gateway` on the first AI call until **[`ai-service/health`](https://sarvam-ai-project.onrender.com/health)** finishes booting (~45–60s).
> - **Rate limits:** Intentional per-IP sliding-window limits protect cloud API quota (`10 req/min` on `POST /api/auth/register` and `/api/auth/login`, `15 req/min` on mutating AI and `POST`/`PUT /api/sarvam/*` routes, `30 req/min` on `GET /api/sarvam/*`).
> - **Browser mic & autoplay:** If autoplay is blocked, tap **Play** on the 32-bar waveform player. Live calls and browser mic recording require microphone permission (`Permissions-Policy: microphone=(self)`).
> - **Voice Agent key:** Live **Call Enforcer** sessions require `SARVAM_VOICE_AGENT_API_KEY` on the backend; without it, `/api/sarvam/**` safely returns `HTTP 503` while every other feature continues working.
> - **Optional Google Sign-In:** When `GOOGLE_CLIENT_ID` is unset, the Google button hides gracefully with no console errors; Guest Mode and Email + Password accounts still work.
> - **Password recovery:** There is no automated password-reset email yet for Email + Password accounts — save your password or use Google Sign-In.

---

## Run Locally in ~3 Minutes (Copy-Paste Quickstart)

### Prerequisites
- **Docker Desktop** (for PostgreSQL 16 via `compose.yaml`)
- **Python 3.11+** (with `uv` or `pip`)
- **Java 21 JDK** (`mvnw` / `mvnw.cmd` is included — no global Maven install needed)
- A **Sarvam AI API key**
- *Optional:* **Node.js** (only needed if you modify and rebuild `frontend/`)

### 1. Clone & Configure Environment

```powershell
# Windows PowerShell
git clone https://github.com/venkatesh097/sarvam-ai-project.git
Set-Location sarvam-ai-project
Copy-Item ai-service\.env.example ai-service\.env
Copy-Item .env.example .env
# Edit ai-service\.env and set your real SARVAM_API_KEY
```

- Keep `INTERNAL_API_KEY=dev-internal-key-change-me` for local dev so it matches `core-backend`'s default `AI_SERVICE_API_KEY`.
- `SARVAM_VOICE_AGENT_API_KEY`, `GOOGLE_CLIENT_ID`, and `SESSION_SIGNING_SECRET` are all **optional** for basic local runs:
  - Missing `SARVAM_VOICE_AGENT_API_KEY` → `/api/sarvam/**` returns `HTTP 503` (all other features work).
  - Missing `GOOGLE_CLIENT_ID` → Google button hides cleanly (Guest Mode & Email + Password auth work).
  - Missing/short `SESSION_SIGNING_SECRET` (`<16` chars) → `AuthService` generates a random 32-byte ephemeral key on startup (set a persistent 16+ char secret in production so cookies survive restarts).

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
# Optional: $env:SARVAM_VOICE_AGENT_API_KEY = "your_voice_agent_key"
.\mvnw.cmd spring-boot:run
```

`core-backend` already serves the pre-built React PWA from `core-backend/src/main/resources/static/` — **no `npm` build is required** just to run locally!

*(macOS / Linux bash: replace `Copy-Item` with `cp`, run `.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload`, and run `./mvnw spring-boot:run`.)*

### 5. Optional — Rebuild the Frontend Bundle

Only needed if you edit files inside `frontend/`:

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
| Upgrading an older DB fails saving voice expenses (`image_sha256` NOT NULL) | Voice expenses store `NULL` in `image_sha256` (PostgreSQL `UNIQUE` permits multiple `NULL`s). Run `ALTER TABLE expenses ALTER COLUMN image_sha256 DROP NOT NULL;` if your table predates that migration. |
| `HTTP 401` between Spring Boot and FastAPI | Ensure `INTERNAL_API_KEY` in `ai-service/.env` matches `AI_SERVICE_API_KEY` in `core-backend` (both default to `dev-internal-key-change-me`). |
| `HTTP 503 voice_agent_unconfigured` on **Call Enforcer** | Set `SARVAM_VOICE_AGENT_API_KEY` in the Spring Boot environment and restart; without it, the proxy refuses session requests. |
| Google Sign-In button does not appear | Expected when `GOOGLE_CLIENT_ID` is empty — set it on the backend (and allow your origin in Google Cloud Console) to enable GIS Sign-In. |

---

## Architecture & All 6 Sarvam AI Products

```mermaid
flowchart LR
    UI["Browser / PWA / Android TWA (static/ + sw.js)"]
    SDK["Call Enforcer (@sarvam/voice-agents-sdk/browser)"]
    Core["core-backend (Java 21, Spring Boot 4.2.1, :8080)"]
    DB[("PostgreSQL 16 (Ledger, Heatmap, Users, SHA-256)")]
    AI["ai-service (Python 3.11+, FastAPI, :8000)"]
    SarvamRT["Sarvam Voice Agents (apps.sarvam.ai)"]
    DocAI["Document AI (doc_ai.extract)"]
    Saaras["Saaras v4 (saaras:v4, codemix)"]
    Prism["Sarvam Prism (sarvam-prism)"]
    Chat["Sarvam 105B (sarvam-105b-conversations)"]
    Bulbul["Bulbul v4 Flash (bulbul:v4-flash)"]

    UI -->|"Same-origin /api/* + Rate Limit"| Core
    SDK -->|"/api/sarvam/** (no key in browser)"| Core
    Core -->|"IST Budget, Auth, SPA & 9:30 PM Cron"| DB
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
| **2** | **Saaras** | `saaras:v4` (`mode="codemix"`) | `ai-service/app/voice_service.py`, `ai-service/app/assistant_service.py` | Transcribes Hinglish/code-mixed Indic audio (≤30s) with payment/food keyterms and optional spoken-language auto-detection. |
| **3** | **Sarvam Prism** | `sarvam-prism` (`client.decisions.create`) | `ai-service/app/roast_service.py`, `ai-service/app/assistant_service.py` | Classifies spending (`essential`/`impulse`/`recurring`) + regret (`1–5`), routes 4 assistant intents, and delivers Impulse Court `approved`/`denied` verdict + Copium Score (`1–5`). |
| **4** | **Sarvam 105B** | `sarvam-105b-conversations` | `ai-service/app/voice_service.py`, `roast_service.py`, `assistant_service.py`, `personas.py` | Extracts structured JSON & group-split shares and writes native-script persona roasts, ledger answers, court rulings, and end-of-day nightly audits. |
| **5** | **Bulbul** | `bulbul:v4-flash` | `ai-service/app/roast_service.py`, `assistant_service.py`, `languages.py` | Synthesizes base64 WAV audio in native script across 11 languages using verified v4 persona speakers for the 32-bar waveform player. |
| **6** | **Sarvam Voice Agents** | `@sarvam/voice-agents-sdk/browser` (`^0.0.42`) | `frontend/src/components/LiveCallWidget.tsx`, `core-backend/.../SarvamWidgetProxyController.java` | Powers the floating **Call Enforcer** two-way voice hotline via server-side `/api/sarvam/**` passthrough proxy (zero API keys in browser). |

---

## Security Guardrails, UX Polish & Measured Benchmarks

### Verified Production Guardrails
- **Server-side key isolation:** Every `/ai/*` endpoint verifies `X-Internal-API-Key` using constant-time `hmac.compare_digest` (only `/health` is public on `ai-service`). Live Voice Agent traffic passes through `SarvamWidgetProxyController` (`/api/sarvam/**`) with multi-pass URL-decode path-traversal checks, redirect blocking (`Redirect.NEVER`), host/scheme validation, and a `1 MB` body cap, attaching `X-API-Key` strictly server-side.
- **Hybrid auth & session safety:** Supports Google Identity Services ID token verification (`GoogleIdTokenVerifier`, issuer + audience checks) **and** local Email + Password accounts using JDK 21 `PBKDF2WithHmacSHA256` (`210,000` iterations, `16`-byte `SecureRandom` salt, `256`-bit derived key, constant-time `MessageDigest.isEqual`, `8–128` char bounds, no password trimming). Duplicate emails across *either* `local` or `google` providers return `HTTP 409 Conflict` to prevent account hijacking; wrong/Google-only password logins return generic `HTTP 401`. Sessions use HMAC-SHA256 signed **`HttpOnly; SameSite=Lax`** cookies (`Secure` over HTTPS / `X-Forwarded-Proto: https`, 7-day TTL) with case-insensitive unique email indexing (`ux_app_users_email_lower`) via `AuthSchemaInitializer`.
- **Pre-OCR SHA-256 duplicate blocking:** `core-backend` hashes receipt bytes and returns **`HTTP 409 Conflict`** before calling FastAPI — zero wasted Document AI quota.
- **Magic-byte & payload limits:** Sniffs real headers (JPEG, PNG, PDF, TIFF; WAV, MP3, OGG/OPUS, WebM, M4A) with **10 MB** receipt / **5 MB** voice / **12 MB** multipart request limits, **30s** WAV cap, and **400-char** text-override cap.
- **Prompt-injection framing & XML stripping:** Untrusted merchant/transcript strings are wrapped in `<expense_data>...</expense_data>` delimiters (`app/security.py`); wrapper tags are stripped server-side (`strip_expense_data_tags`) and client-side (`sanitizeRoastText()` in `frontend/src/utils/audio.ts`).
- **Interactive HITL review:** Low-confidence receipts persist as `PENDING_CONFIRMATION` and surface inline **Merchant** / **Amount (₹)** inputs with **Confirm & Save** (`PATCH /api/expenses/{id}/confirm`).
- **Rate limiting, headers & CSP:** `RateLimitAndSecurityHeadersFilter` enforces:
  - `10 req/min` per IP (`auth:<ip>`) on `POST /api/auth/register` and `POST /api/auth/login`
  - `15 req/min` per IP on other mutating AI/auth endpoints and `POST`/`PUT /api/sarvam/*`
  - `30 req/min` per IP (`sarvam-read:<ip>`) on `GET /api/sarvam/*`
  - Plus `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=(), usb=()`, `Strict-Transport-Security` (HTTPS), `Cache-Control: no-store` on `/api/**`, `Cache-Control: no-cache` on `/sw.js`, and scoped CSP with `manifest-src 'self'`, `worker-src 'self' blob: data:`, Google GSI, Fonts, `*.googleusercontent.com`, `*.sarvam.ai`, and `*.livekit.cloud`.
- **Clean SPA & TWA routing:** `SpaForwardController` maps explicit routes (no wildcards so `/api/**` and `/health` keep real `404` JSON responses); `WellKnownController` serves `/.well-known/assetlinks.json` as `HTTP 200` `application/json`.
- **Render 512 MB tuning & reliable Docker builds:** `core-backend/Dockerfile` uses a multi-stage Java 21 Alpine build routing Maven Central through Google Cloud's mirror (avoiding shared-IP `429`s), single-line LF-safe `RUN` steps, and `-XX:MaxRAMPercentage=65.0 -XX:+UseSerialGC -Dserver.port=${PORT:-8080}`.

### UX & PWA Polish
- **Dual Ledger Themes:** Warm Indian Financial Ledger (light) & Midnight Ledger (dark, crisp `#070B12` / `#101827` surfaces with Obsidian emerald/brass/vermilion accents) initialized pre-mount without inline scripts.
- **Brand Icons & Offline Shell:** Custom octagonal forest-green Rupee seal PNG set (`?v=2` — `32×32`, `180×180` Apple touch, `192×192`, `512×512`, and maskable `512×512`), `manifest.json`, API-safe `sw.js` (`finenforcer-shell-v1`, network-first navigations), and standalone `offline.html`.
- **Tactile Controls & Motion:** Sliding segmented 3-Persona switcher, custom accessible `LanguageDropdown` (replacing native OS `<select>`), View Transitions language crossfade, full-width 365-day heatmap, centered `75% Caution` tick marker, dark-framed Google Sign-In button, and scroll-linked parallax honoring `prefers-reduced-motion`.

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
<summary><b>API &amp; Page Route Reference (Spring Boot <code>:8080</code> &amp; FastAPI <code>:8000</code>)</b></summary>

<br>

#### SPA Page Routes (`SpaForwardController` → `forward:/index.html`)

| Path(s) | Page | Notes |
| :--- | :--- | :--- |
| `/` | Welcome / Account Entry | Shows `Open Workspace (No Account)` CTA, Sign In / Create Account / FAQ / Privacy links |
| `/app` | Main Workspace | Full Financial Enforcer dashboard + floating **Call Enforcer** hotline |
| `/create-account`, `/signup` | Create Account | Email + Password + Confirm Password + optional Google Sign-In + Privacy consent |
| `/signin`, `/login` | Sign In | Returning Email + Password or Google Sign-In + Privacy notice |
| `/faq` | FAQ | Accessible accordion covering Guest Mode, accounts, 6 AI tools, 11 languages, heatmap, APK |
| `/privacy` | Privacy Policy | Grounded data-flow, cookie, AI processing, and user-control policy |
| `*` | 404 | Styled fallback with links back to `/app` and `/` |

#### `core-backend` (Spring Boot — public UI/API gateway)

| Method & Path | Purpose | Status Codes |
| :--- | :--- | :--- |
| `GET /health` | Liveness check (`{"status":"ok"}`) | `200` |
| `GET /.well-known/assetlinks.json` | Android TWA Digital Asset Links (`application/json`, no redirect) | `200` |
| `GET /api/auth/me` | Current auth status (`authenticated`, `provider`, user summary, GIS enabled flag) | `200` |
| `POST /api/auth/register` | Create local account (`PBKDF2WithHmacSHA256`, default ₹500 cap, `409` on email collision) | `201`, `400`, `409`, `429` |
| `POST /api/auth/login` | Sign in with email & password (generic `401` on invalid/Google-only account) | `200`, `400`, `401`, `429` |
| `POST /api/auth/google` | Verify Google ID token & issue signed `HttpOnly` session cookie | `200`, `401`, `429`, `503` |
| `POST /api/auth/logout` | Clear session cookie & return guest auth status | `200`, `429` |
| `GET /api/languages` | Proxies the 11 supported languages from `ai-service` | `200` |
| `GET /api/expenses?userId=demo-user` | Lists expenses (newest first) + IST `budget` + `streak` | `200` |
| `GET /api/expenses/heatmap?userId=demo-user&days=365` | Returns 365-day IST discipline calendar (`levels 0–4`, totals) | `200` |
| `PUT /api/budget` | Upserts `{ userId, dailyLimitInr }` and returns refreshed IST budget summary | `200`, `400` |
| `POST /api/expenses/receipt` | Multipart receipt (`file`, `userId`, `language`, `languageCode`, `persona`): SHA-256 → OCR → save → roast/TTS | `201`, `400`, `409`, `413`, `429`, `502`, `504` |
| `POST /api/expenses/voice` | Multipart audio (`file`, `userId`, `languageCode`, `persona`): voice parse → save → roast/TTS | `201`, `400`, `413`, `429`, `502`, `504` |
| `PATCH /api/expenses/{id}/split` | JSON `{ splitCount }` or `{ myShareInr }` — recalculates share, budget & streak | `200`, `400`, `404` |
| `PATCH /api/expenses/{id}/confirm` | JSON `{ merchant?, amountInr }` — HITL confirms `PENDING_CONFIRMATION` row | `200`, `400`, `404` |
| `POST /api/assistant/voice` | Multipart (`file` or `textQuery`, `userId`, `languageCode`, `persona`, `autoDetectLanguage`) | `200`, `400`, `413`, `429`, `502`, `504` |
| `POST /api/audit/nightly` | Manual trigger for the 9:30 PM IST nightly voice audit (`userId`, `languageCode`, `persona`) | `200`, `429`, `502`, `504` |
| `POST /api/demo/receipt` | Runs bundled `invoice2.jpg` (`userId`, `languageCode`, `persona`) | `201`, `429`, `502`, `504` |
| `POST /api/demo/voice` | Runs bundled `demo_voice_hinglish.wav` (`userId`, `languageCode`, `persona`) | `201`, `429`, `502`, `504` |
| `POST /api/demo/duplicate` | Re-submits seeded `invoice4.jpg` to demonstrate SHA-256 `HTTP 409` blocking | `409`, `201`, `429` |
| `POST /api/demo/court` | Runs ₹6,000 mechanical-keyboard Impulse Court appeal | `200`, `429`, `502`, `504` |
| `POST /api/demo/ask-ledger` | Runs live PostgreSQL ledger audit | `200`, `429`, `502`, `504` |
| `POST /api/demo/low-confidence` | Seeds a blurry `PENDING_CONFIRMATION` receipt (`0.48` conf, no OCR credit used) | `201`, `429` |
| `POST /api/demo/reset` | Resets `demo-user` expenses and restores ₹500 daily cap | `200`, `429` |
| `GET/POST/PUT/OPTIONS /api/sarvam/**` | Server-side passthrough proxy to `https://apps.sarvam.ai/api/app-runtime/*` attaching `X-API-Key` | Upstream, `400`, `413`, `429`, `502`, `503` |

#### `ai-service` (FastAPI — requires `X-Internal-API-Key` on `/ai/*`)

| Method & Path | Purpose | Status Codes |
| :--- | :--- | :--- |
| `GET /health` | Public liveness check (`{"status":"ok","service":"ai-service"}`) | `200` |
| `GET /ai/languages` | Returns 11 supported languages + verified `bulbul:v4-flash` speakers | `200`, `401` |
| `POST /ai/parse-receipt` | Multipart receipt (`file`, `language="en-IN"`) → extracted JSON + `X-Field-Confidences` header | `200`, `400`, `401`, `413`, `500`, `502`, `504` |
| `POST /ai/parse-voice` | Multipart audio (`file`) → `transcript`, `merchant`, `amount_inr`, `needs_review`, `latency_ms` | `200`, `400`, `401`, `413`, `500`, `502` |
| `POST /ai/evaluate-and-roast` | JSON expense + budget + `persona` → category, regret, native-script roast, `audio_base64` | `200`, `400`, `401`, `422`, `500`, `502` |
| `POST /ai/assistant/transcribe-and-route` | Multipart (`file` or `text_override` ≤400 chars, `language_code`, `auto_detect_language`) → intent & extracted fields | `200`, `400`, `401`, `413`, `500`, `502` |
| `POST /ai/assistant/respond` | JSON (`intent` incl. `nightly_audit`, ledger stats, `persona`, `language_code`) → verdict/copium, `reply_text`, `audio_base64` | `200`, `400`, `401`, `422`, `500`, `502` |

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
| `indian_parent` | Indian Parent | Dramatic, loving yet disappointed Indian parent comparing overspends to household savings, gold, or Fixed Deposits (FDs) |
| `sarcastic_friend` | Sarcastic Friend | Witty, brutally honest Indian best friend roasting discretionary spends with playful relatable humor |

</details>

<details>
<summary><b>Environment Variables &amp; Repository Layout</b></summary>

<br>

#### Environment Variables *(names & defaults only — never commit real values)*

| Variable | Where Set | Purpose / Default |
| :--- | :--- | :--- |
| `SARVAM_API_KEY` | `ai-service/.env` | *(required)* Your Sarvam AI subscription key |
| `INTERNAL_API_KEY` | `ai-service/.env` | Shared secret verified against `X-Internal-API-Key` *(dev default: `dev-internal-key-change-me`)* |
| `ALLOWED_ORIGINS` | `ai-service/.env` | Comma-separated FastAPI CORS origins *(default: `http://localhost:8080`)* |
| `DOC_AI_POLL_INTERVAL_SECONDS` | `ai-service/.env` | Async Document AI poll interval *(default: `0.5`)* |
| `DOC_AI_MAX_POLL_SECONDS` | `ai-service/.env` | Max Document AI wait before `504` *(default: `30.0`)* |
| `DOC_AI_CONFIDENCE_THRESHOLD` | `ai-service/.env` | Critical-field review gate *(default: `0.75`)* |
| `SARVAM_VOICE_AGENT_API_KEY` | root `.env` / `core-backend` env | *(optional)* Server-side key for `/api/sarvam/**` Call Enforcer sessions (`503` if unset) |
| `GOOGLE_CLIENT_ID` | `core-backend` env | *(optional)* Google Identity Services OAuth client ID (hides Google button when empty) |
| `SESSION_SIGNING_SECRET` | `core-backend` env | *(optional locally)* HMAC-SHA256 cookie secret (`16+` chars recommended in prod; ephemeral random key generated if blank/short) |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_PORT` | shell / root `.env` | Docker Compose & JDBC defaults (`sarvam_enforcer`, `postgres`, `postgres`, `5432`) |
| `POSTGRES_HOST` | `core-backend` env | PostgreSQL host *(default: `localhost`)* |
| `SPRING_DATASOURCE_URL` / `USERNAME` / `PASSWORD` | `core-backend` env | Optional direct JDBC overrides |
| `AI_SERVICE_BASE_URL` | `core-backend` env | FastAPI base URL *(default: `http://localhost:8000`)* |
| `AI_SERVICE_API_KEY` | `core-backend` env | Sent as `X-Internal-API-Key` *(default: `dev-internal-key-change-me`)* |
| `APP_ALLOWED_ORIGINS` | `core-backend` env | Comma-separated CORS origins (wildcards rejected) |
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
├── core-backend/                 # Spring Boot 4.2.1 (Java 21) gateway + ledger + static PWA
│   ├── Dockerfile                # Multi-stage Java 21 Alpine build (GCS Maven mirror, 512 MB tuned)
│   ├── mvnw / mvnw.cmd           # Maven Wrapper
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/sarvamenforcer/
│       │   ├── config/           # AiClientConfig, AuthSchemaInitializer, BudgetSeeder,
│       │   │                     # RateLimitAndSecurityHeadersFilter, WebCorsConfig
│       │   ├── controller/       # Assistant, Audit, Auth, Budget, Demo, Expense, Health,
│       │   │                     # Language, SarvamWidgetProxy, SpaForward, WellKnown
│       │   ├── dto/              # Request/response records (incl. Auth, Heatmap, Splits)
│       │   ├── entity/           # AppUser, Budget, Expense, enums
│       │   ├── exception/        # DuplicateReceiptException, GlobalExceptionHandler
│       │   ├── repository/       # JPA repositories
│       │   └── service/          # AiClient, Assistant, Auth, Expense, NightlyAudit, PasswordHasher
│       ├── main/resources/
│       │   ├── application.properties
│       │   ├── demo-samples/     # invoice2.jpg, invoice4.jpg, demo_voice_hinglish.wav
│       │   └── static/           # Pre-built React PWA, sw.js, offline.html, .well-known/assetlinks.json
│       └── test/java/com/sarvamenforcer/
│           └── *Tests.java       # Unit & hardening tests (auth, heatmap, SPA forwarding, security)
├── frontend/                     # React 19 + TypeScript + Vite + Tailwind CSS v4 PWA
│   ├── package.json              # Includes @sarvam/voice-agents-sdk (^0.0.42)
│   ├── public/                   # manifest.json, sw.js, offline.html, ?v=2 PNG icons, .well-known/
│   └── src/
│       ├── api/client.ts         # Same-origin /api/* client
│       ├── components/           # StarterScreen, AuthPage, EmailAuthForm, GoogleAuthControl,
│       │                         # CommandBar, LanguageDropdown, JudgeModeBanner, HeroKpiStrip,
│       │                         # DisciplineHeatmap, VoiceAssistantPanel, CapturePanel,
│       │                         # EnforcementCard, WaveformPlayer, ExpenseFeed, DuplicateGuardCard,
│       │                         # LiveCallWidget, FaqPage, PrivacyPage, NotFoundPage, SiteFooter
│       ├── i18n/translations.ts  # Full 11-language UI strings
│       ├── types/api.ts
│       └── utils/                # audio.ts, router.ts, user.ts
├── docs/screenshots/             # Verified Day 3 & Day 4 demo PNGs
└── samples/receipts/             # invoice1.jpg .. invoice5.jpg (sample bills)
```

</details>

---

## Known Limitations & Honest Engineering Notes

- **Render free-tier cold start & rate limits:** `core-backend` (Spring Boot + React UI) and `ai-service` (Python FastAPI) run as **two separate Render Free web services** that spin down independently after ~15 minutes of inactivity, so waking only the main website can still trigger a brief `502 Bad Gateway` on the first AI call until [`ai-service/health`](https://sarvam-ai-project.onrender.com/health) finishes booting (~45–60s). Per-IP limits cap local auth mutations at `10 req/min`, other mutating AI/session routes at `15 req/min`, and `GET /api/sarvam/*` at `30 req/min`.
- **Prism confidence on legal GST billing entity names:** Formal invoice entity names (e.g., `SCOOTSY LOGISTICS PRIVATE LIMITED` rather than `Swiggy`) can produce lower `sarvam-prism` category confidence (~54%).
- **Document AI latency variance:** Dense B2B/GST invoices take ~10–20s end-to-end versus faster mobile screenshots/receipts.
- **No automated password-reset email yet:** Local Email + Password accounts store salted `PBKDF2WithHmacSHA256` hashes only, with no email delivery service wired for self-service password reset — save your password or use Google Sign-In.
- **Voice Agent tool scoping & prerequisites:** For security, the external Sarvam Voice Agents HTTP ledger tool is scoped to `demo-user` (live agent tool calls do not carry browser session cookies). Two-way **Call Enforcer** sessions also require browser microphone permission, a committed Sarvam Voice Agent version, and `SARVAM_VOICE_AGENT_API_KEY` set on the backend (otherwise `/api/sarvam/**` safely returns `HTTP 503`).
- **Self-signed Android APK warning:** Installing `Financial Enforcer.apk` from the `v1.0.0` GitHub Release triggers Android's standard unknown-apps / Google Play Protect prompt because it is self-signed rather than Play Store–distributed; all signing keys remain strictly private.
