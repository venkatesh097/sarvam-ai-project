# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary — Sarvam AI hackathon judges:** Evaluating the submission in a ~30-second first impression with zero login, zero setup, no API keys, and optional zero-mic demo buttons (`demo-user` scope).
- **Primary — Indian daily spenders:** Tracking daily spending caps in `₹` (`Asia/Kolkata` / IST), logging Indian receipts or GPay/PhonePe UPI screenshots and code-mixed voice notes, splitting bills with friends, and getting multilingual spending accountability across 10 Indian languages plus `en-IN`.

## Product Purpose

Sarvam AI Financial Enforcer is a single, zero-login multilingual financial accountability PWA built for the **Sarvam AI Year-End Hackathon (Resolution 03: Save More Money)**. It turns passive expense logging into real-time enforcement: scanning receipts/UPI screenshots, understanding code-mixed Indic voice notes, putting impulse purchases on trial before overspending, enforcing daily IST spending caps in PostgreSQL, blocking duplicate bills via SHA-256 before wasting OCR quota, and speaking back—or running a live two-way voice call—in native script.

Success means a judge can experience core end-to-end flows within 30 seconds directly in the live workspace without logging in or granting microphone access, while an Indian daily spender can reliably track daily `₹` caps, review low-confidence parses, split bills, and hear native-script verdicts across all 11 supported languages.

## Positioning

A single zero-login PWA that combines **all six Sarvam AI products** (Document AI, Saaras v4, Sarvam Prism, Sarvam 105B, Bulbul v4 Flash, and Sarvam Voice Agents) with a **PostgreSQL-backed `Asia/Kolkata` system of record**—delivering pre-OCR SHA-256 duplicate blocking (`HTTP 409`), calibrated regret and Copium scoring, native-script spoken enforcement, a scheduled 9:30 PM IST Nightly Voice Audit, and a server-proxied live two-way voice hotline (`LiveCallWidget`) with zero API keys exposed in the browser.

## Operating Context

- **Single live workspace:** Zero-login experience combining the 1-Click Judge Mode toolbar and full daily spender workflows on one PWA surface (installable via `frontend/public/manifest.json` and `frontend/public/icon.svg`).
- **Real-world inputs & rituals:** Indian retail/GST invoices, GPay/PhonePe UPI screenshots (JPEG, PNG, TIFF, PDF up to 10 MB), code-mixed voice notes (Hinglish and 10 Indian languages, 16 kHz mono WAV ≤29s in-browser or uploaded audio up to 5 MB), short text queries (≤400 chars), bill splits (`2–10` ways) with copyable WhatsApp Split Reminder text, and a 9:30 PM IST end-of-day audit.
- **Deployment & runtime constraints:** Deployed on Render's free tier (`sarvam-financial-enforcer.onrender.com`), where idle wake-up takes ~45–60 seconds; mutating AI and `/api/sarvam/*` session routes are rate-limited to `15 req/min` per IP (`30 req/min` for `GET /api/sarvam/*`).

## Capabilities and Constraints

- **Frontend build & delivery:** React 19 + TypeScript + Vite + Tailwind CSS v4 PWA in `frontend/`, compiled into `core-backend/src/main/resources/static/` via `npm run build:spring` inside `frontend/`.
- **Backend boundary (hard constraint):** Do **not** modify Java (`core-backend/`) or Python (`ai-service/`) backend code, `Dockerfile`, or weaken `Content-Security-Policy` headers (`RateLimitAndSecurityHeadersFilter.java`). No auth, signup, or login flows (`demo-user` scope).
- **11 languages with zero hardcoded English strings (hard constraint):** Keep all 11 supported languages in `frontend/src/i18n/translations.ts` (`en-IN`, `hi-IN`, `ta-IN`, `te-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `bn-IN`, `gu-IN`, `pa-IN`, `od-IN`) with native Indic scripts and `document.documentElement.lang` syncing. Zero hardcoded English UI strings outside the translation catalog. Auto-detect spoken language toggle supported in the Voice Assistant.
- **1-Click Judge Mode bar (hard constraint):** Keep the 4-button Judge Mode bar (`frontend/src/components/JudgeModeBanner.tsx` — Demo Receipt, Demo Voice, Test Duplicate `409`, Reset Demo) strictly on **1 clean desktop row (`lg:grid-cols-4`)**.
- **Core features that must remain fully functional (hard constraints):**
  - 3 Enforcer Personas (`strict_ca` / Strict CA, `indian_parent` / Indian Parent, `sarcastic_friend` / Sarcastic Friend), persisted in `localStorage`.
  - 32-bar Bulbul v4 waveform player (`WaveformPlayer.tsx`) with native-script audio playback.
  - Voice Assistant (`VoiceAssistantPanel.tsx`) with zero-mic demos (`Demo: Plead Impulse`, `Demo: Ask My Ledger`), **Impulse Court** verdict (`approved`/`denied`) + `1–5` **Copium Score** meter, and **Nightly Voice Audit** (`POST /api/audit/nightly`).
  - Inline daily IST budget cap editing (`PUT /api/budget`), Savings Streak, Expense Feed group-splitting (`2–10` ways) with WhatsApp reminder copy, and inline **HITL Confirm/Edit** flow for `PENDING_CONFIRMATION` low-confidence receipts (`PATCH /api/expenses/{id}/confirm`, plus `Test Low-Confidence Review`).
  - Fixed bottom-right `LiveCallWidget` (`@sarvam/voice-agents-sdk/browser`) communicating exclusively via `/api/sarvam/` proxy with live transcript, RMS indicator, Mute/Unmute, and End Call.
- **Known technical constraints & open limits:**
  - `SARVAM_VOICE_AGENT_API_KEY` is optional on the server; when unset, `/api/sarvam/**` safely returns `HTTP 503` while all other features keep working.
  - Browser microphone permission is required for live recording and `LiveCallWidget` (`Permissions-Policy: microphone=(self)`).
  - Legal GST entity names (e.g., `SCOOTSY LOGISTICS PRIVATE LIMITED`) can produce lower `sarvam-prism` category confidence (~54%).
  - Dense B2B/GST invoices take ~10–20s in Document AI versus faster mobile receipts.
  - `<expense_data>` wrapper tags are stripped both server-side and client-side (`sanitizeRoastText()` in `frontend/src/utils/audio.ts`).
  - **Explicitly undecided:** Hosting/video link for the 90-second walkthrough video (Day 5 checklist) and whether Day 4 UI screenshots will be captured before final submission.

## Brand Commitments

- **Name:** `Sarvam AI Financial Enforcer` (short name `Sarvam Enforcer` in `frontend/public/manifest.json`).
- **App mark:** Preserve `frontend/public/icon.svg` (referenced by `index.html` and `manifest.json`).
- **Voice & persona identities:** Preserve the 3 distinct enforcer voices (Strict CA, Indian Parent, Sarcastic Friend) and honest operational notices (cold-start wait, rate limits, duplicate-shield `409`, missing voice-agent key `503`).
- **Factual integrity:** Never fabricate testimonials, pricing tiers, user counts, press quotes, or benchmark numbers.

## Evidence on Hand

- **Bundled demo media (`core-backend/src/main/resources/demo-samples/`):** `invoice2.jpg`, `invoice4.jpg`, `demo_voice_hinglish.wav`.
- **Sample receipts (`samples/receipts/`):** `invoice1.jpg` through `invoice5.jpg` (real test receipts).
- **Existing Day 3 screenshots (`docs/screenshots/`):** `dashboard.png`, `duplicate-shield.png`, `mobile-tamil.png`, `pipeline-split.png`, `pipeline-streak.png`, `voice-recorder.png`, `voice-waveform.png`.
- **Measured benchmarks (`README.md`):** Separated by environment — Live Render Cloud (`2026-12-27`: voice total `2.78s`, receipt total `10.63s–12.82s`), Local Day 1 Doc AI batch (`5/5` HTTP `200`, `9.8s–19.9s`, avg `13.5s`), Local Day 2 E2E (Prism `68ms–93ms` warm, 105B `194ms–229ms`, Bulbul v4 `1.16s–1.35s`).
- **Live deployment:** `https://sarvam-financial-enforcer.onrender.com/` (repo: `https://github.com/venkatesh097/sarvam-ai-project`).
- **Pending / absent (do not fabricate):** 90-second walkthrough video (not yet recorded) and Day 4 UI screenshots (Voice Assistant, Impulse Court, Nightly Audit, HITL Review banner, Call Enforcer drawer). No testimonials, user adoption stats, or revenue claims exist.

## Product Principles

1. **Zero-friction proof within 30 seconds:** Every major capability must be demonstrably playable from the first screen without login, external keys, or microphone hardware.
2. **All 11 languages are first-class:** Never treat non-English Indic scripts as afterthoughts; keep every visible string, alert, ARIA label, and spoken verdict localized via `translations.ts` and native-script output.
3. **Honest guardrails over magic:** Show real OCR confidence, SHA-256 duplicate blocks, `HTTP 429`/`503` notices, cold-start delays, and measured stage latencies instead of masking failures or faking results.
4. **System-of-record separation:** Keep financial truth, IST budget math, duplicate blocking, and API key isolation in `core-backend`; treat the frontend as a resilient client compiled via `npm run build:spring`.
5. **Accountability before impulse:** Surface pre-purchase judgment (Impulse Court + Copium Score), daily cap discipline, and actionable splits directly alongside logging.

## Accessibility & Inclusion

- **Target standard:** WCAG 2.1 AA across desktop and mobile (`390px`+ viewports with zero horizontal overflow).
- **Keyboard, screen-reader & motion support:** Accessible labels (`aria-label`), `role="alert"` on error/alert banners, clear keyboard focus states, and full respect for `prefers-reduced-motion`.
- **Multilingual script inclusion:** Dynamic `<html lang="...">` matching the selected locale, proper Indic font shaping via Google `Noto Sans` scripts (already permitted in CSP), and generous line-height/wrapping (`overflow-wrap: anywhere`) so Devanagari, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati, Gurmukhi, and Odia scripts never clip or overlap.
