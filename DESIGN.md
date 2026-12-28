---
name: Sarvam AI Financial Enforcer
description: High-contrast obsidian fintech command desk for real-time multilingual receipt scanning, voice accountability, and daily IST budget enforcement.
colors:
  obsidian-vault: "#070a12"
  surface-select: "#0b101b"
  surface-glass-top: "rgba(17, 24, 39, 0.78)"
  surface-glass-bottom: "rgba(10, 14, 24, 0.86)"
  surface-well: "rgba(0, 0, 0, 0.35)"
  border-hairline: "rgba(255, 255, 255, 0.085)"
  border-control: "rgba(255, 255, 255, 0.1)"
  ink-strong: "#ffffff"
  ink-primary: "#f1f5f9"
  ink-secondary: "#cbd5e1"
  ink-muted: "#94a3b8"
  ink-subtle: "#64748b"
  ink-on-accent: "#020617"
  guardrail-emerald: "#10b981"
  emerald-glow: "#34d399"
  emerald-soft: "#6ee7b7"
  teal-cta-end: "#2dd4bf"
  voice-signal-cyan: "#06b6d4"
  cyan-bright: "#22d3ee"
  sky-cta-end: "#38bdf8"
  duplicate-amber: "#f59e0b"
  amber-bright: "#fbbf24"
  amber-soft: "#fcd34d"
  breach-rose: "#f43f5e"
  rose-bright: "#fb7185"
  rose-deep: "#e11d48"
  audit-indigo: "#6366f1"
  indigo-soft: "#818cf8"
  budget-violet: "#8b5cf6"
typography:
  display-kpi:
    fontFamily: "Inter, Noto Sans, system-ui, -apple-system, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.025em"
    fontFeature: "\"tnum\" 1"
  headline:
    fontFamily: "Inter, Noto Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.025em"
    fontFeature: "\"tnum\" 1"
  title:
    fontFamily: "Inter, Noto Sans, Noto Sans Devanagari, Noto Sans Tamil, Noto Sans Telugu, Noto Sans Kannada, Noto Sans Malayalam, Noto Sans Bengali, Noto Sans Gujarati, Noto Sans Gurmukhi, Noto Sans Oriya, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.35
    letterSpacing: "-0.02em"
  quote-native:
    fontFamily: "Noto Sans, Noto Sans Devanagari, Noto Sans Tamil, Noto Sans Telugu, Noto Sans Kannada, Noto Sans Malayalam, Noto Sans Bengali, Noto Sans Gujarati, Noto Sans Gurmukhi, Noto Sans Oriya, Inter, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.72
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, Noto Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
  caption:
    fontFamily: "Noto Sans, Noto Sans Devanagari, Noto Sans Tamil, Noto Sans Telugu, Noto Sans Kannada, Noto Sans Malayalam, Noto Sans Bengali, Noto Sans Gujarati, Noto Sans Gurmukhi, Noto Sans Oriya, Inter, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.72
  eyebrow:
    fontFamily: "Inter, Noto Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.05em"
  micro-badge:
    fontFamily: "Inter, Noto Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.625rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.025em"
  mono-metric:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.4
    fontFeature: "\"tnum\" 1"
rounded:
  chip: "6px"
  control: "8px"
  input: "12px"
  card: "16px"
  pill: "9999px"
spacing:
  micro: "6px"
  xs: "8px"
  sm: "10px"
  md: "12px"
  base: "16px"
  lg: "20px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.guardrail-emerald}"
    textColor: "{colors.ink-on-accent}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "10px 16px"
  button-voice-primary:
    backgroundColor: "{colors.cyan-bright}"
    textColor: "{colors.ink-on-accent}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "10px 16px"
  button-demo-receipt:
    backgroundColor: "rgba(16, 185, 129, 0.12)"
    textColor: "#d1fae5"
    typography: "{typography.caption}"
    rounded: "{rounded.input}"
    padding: "8px 12px"
    height: "44px"
  button-demo-voice:
    backgroundColor: "rgba(6, 182, 212, 0.11)"
    textColor: "#cffafe"
    typography: "{typography.caption}"
    rounded: "{rounded.input}"
    padding: "8px 12px"
    height: "44px"
  button-demo-duplicate:
    backgroundColor: "rgba(245, 158, 11, 0.06)"
    textColor: "#fde68a"
    typography: "{typography.caption}"
    rounded: "{rounded.input}"
    padding: "8px 12px"
    height: "44px"
  button-danger:
    backgroundColor: "{colors.breach-rose}"
    textColor: "{colors.ink-strong}"
    typography: "{typography.caption}"
    rounded: "{rounded.input}"
    padding: "8px 12px"
  card-glass:
    backgroundColor: "{colors.surface-glass-top}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "20px"
  input-field:
    backgroundColor: "rgba(0, 0, 0, 0.45)"
    textColor: "{colors.ink-strong}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "0 14px"
    height: "44px"
  persona-pill-active:
    backgroundColor: "rgba(16, 185, 129, 0.2)"
    textColor: "#d1fae5"
    typography: "{typography.eyebrow}"
    rounded: "{rounded.control}"
    padding: "4px 10px"
  chip-status:
    backgroundColor: "rgba(16, 185, 129, 0.15)"
    textColor: "#a7f3d0"
    typography: "{typography.micro-badge}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  fab-live-call:
    backgroundColor: "#0d1f1d"
    textColor: "#d1fae5"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "12px 16px"
---

# Design System: Sarvam AI Financial Enforcer

## Overview

**Creative North Star: "The Obsidian Accountability Desk"**

The interface operates as a crisp, high-contrast command console where AI enforcement feels immediate, trustworthy, and unmistakably Indian-fintech. Every visual choice serves rapid proof and daily discipline: dark translucent surfaces let semantic color states carry meaning on sight, tabular rupee figures anchor the eye without jitter, and native Indic scripts sit comfortably at the center of the experience rather than tucked into secondary UI.

It intentionally rejects generic light SaaS templates and cartoonish gamification. Instead of decorative illustrations or candy-colored badges, tension comes from precision hairline borders, quiet architectural background texture, frosted tonal layers, and glowing semantic edge signals that flip smoothly from emerald to amber to crimson as spending approaches or crosses the daily IST cap.

**Key Characteristics:**
- Dark obsidian ground layered with a masked dot-and-grid architectural texture and subtle top-edge radial washes.
- Frosted glass panels with crisp top-edge specular highlights and semantic border tints reacting to real ledger state.
- Strict semantic hue separation across six Sarvam AI workflows (emerald, cyan, amber, rose, indigo, violet) so state reads in under a second.
- First-class typography across Latin and all ten supported Indian scripts via paired `Inter` and `Noto Sans` script families with generous Indic line-height.
- Tabular numerals and monospace telemetry chips for rupee caps, SHA-256 hashes, regret/Copium meters, and per-stage millisecond timings.

## Colors

A restrained obsidian base keeps over 85% of the canvas dark neutral so six vivid, strictly assigned semantic hues carry instant operational meaning.

### Primary
- **Guardrail Emerald** (`#10b981`, with bright highlight `#34d399`, soft ink `#6ee7b7`, and CTA gradient end `#2dd4bf`): Brand shield, safe/under-budget states, receipt capture flows, confirmed actions, savings streak healthy state, and primary submit CTAs.

### Secondary
- **Voice Signal Cyan** (`#06b6d4`, with bright highlight `#22d3ee` and CTA gradient end `#38bdf8`): Speech and audio flows—Saaras v4 transcription, microphone recorder idle halo, Voice Assistant active border, transcript bubbles, and live call listening state.

### Tertiary
- **Duplicate Amber** (`#f59e0b`, with bright highlight `#fbbf24` and soft ink `#fcd34d`): Caution and review states—75% budget utilization warning, SHA-256 duplicate shield (`HTTP 409`), HITL `PENDING_CONFIRMATION` banners, Impulse Court demo trigger, and active savings streak gold halo.
- **Breach Rose** (`#f43f5e`, with bright highlight `#fb7185` and gradient end `#e11d48`): Breach and high-alert states—over-budget meter, impulse category, high regret/Copium scores (`>= 3.5 / 5`), denied Impulse Court verdict, active recording pulse, and hang-up controls.
- **Audit Indigo** (`#6366f1`, with soft highlight `#818cf8`): Reserved for the Nightly Voice Audit trigger, intent pill, and Live Call connecting state.
- **Budget Violet** (`#8b5cf6`): Reserved for the Voice Assistant `update_budget` intent badge.

### Neutral
- **Obsidian Vault** (`#070a12`): Root canvas background and browser `theme-color`.
- **Select Surface** (`#0b101b`): Solid dark dropdown option surface ensuring legible native `<select>` popovers.
- **Frosted Slate Glass** (`rgba(17, 24, 39, 0.78)` top to `rgba(10, 14, 24, 0.86)` bottom): Default card fill layered over the background texture; shifts subtly toward warm amber (`rgba(30, 22, 12, 0.74)`) on caution and deep rose (`rgba(34, 14, 22, 0.78)`) on breach.
- **Recessed Well** (`rgba(0, 0, 0, 0.35)`–`0.6`): Inset input tracks, waveform beds, pipeline steppers, transcript drawers, and pill-switcher housings.
- **Hairline Border** (`rgba(255, 255, 255, 0.085)` cards; `rgba(255, 255, 255, 0.1)` interactive controls): Separates layered surfaces without heavy outlines.
- **Ink Ramp** (`#ffffff` strong headings/KPIs, `#f1f5f9` primary body, `#cbd5e1` secondary controls, `#94a3b8` muted labels, `#64748b` subtle hints/footer, `#020617` dark ink on bright emerald/cyan gradient CTAs).

### Named Rules
**The One-Hue-One-Job Rule.** Emerald means safe, verified, or receipt-confirmed; cyan means live speech or assistant listening; amber means caution, duplicate, or human review; rose means breach, impulse, or active stop/recording; indigo means nightly audit. Never swap hues for decoration or mix cyan/emerald/rose arbitrarily on neutral actions.

**The Dark-Ink-On-Bright-Fill Rule.** Solid emerald-to-teal and cyan-to-sky gradient action buttons always pair with Obsidian Ink (`#020617`) bold text rather than white, maintaining crisp high-contrast legibility.

## Typography

**Display & UI Font:** `Inter`, backed by `Noto Sans`, nine Indic `Noto Sans` families (`Devanagari`, `Tamil`, `Telugu`, `Kannada`, `Malayalam`, `Bengali`, `Gujarati`, `Gurmukhi`, `Oriya`), and system sans fallbacks.
**Monospace Font:** `ui-monospace`, `SFMono-Regular`, `Menlo`, `Monaco`, `Consolas`, monospace for latencies, SHA-256 hashes, record timers, expense IDs, and meter readouts.

The pairing prioritizes crisp geometric numerals for Indian rupee figures (`₹`) while guaranteeing unbroken ligature shaping and tall ascender/descender clearance across all ten Indian scripts. Dynamic `<html lang="...">` updates synchronize browser script shaping whenever the user changes languages.

### Hierarchy
- **Display KPI** (Extrabold `800`, `2.25rem` mobile / `3rem` desktop, line-height `1.05`, tracking `-0.025em`, tabular numerals): Daily spent rupee figure in the Hero Budget Meter.
- **Headline** (Extrabold `800`, `1.875rem`, line-height `1.15`, tracking `-0.025em`, tabular numerals): Savings Streak day count.
- **Title** (Extrabold `800`, `1rem` mobile / `1.125rem` desktop, line-height `1.35`, tracking `-0.02em`): Application brand heading in the Command Bar.
- **Native Quote** (Semibold `600`, `1rem` mobile / `1.125rem` desktop, line-height `1.72`, `overflow-wrap: anywhere`): Active enforcement roast, Impulse Court ruling, and assistant replies in native Indic script.
- **Body** (Medium `500`, `0.875rem`, line-height `1.5`): Form inputs, primary CTA buttons, and standard expense titles.
- **Indic Caption** (Regular/Medium/Semibold, `0.75rem`, line-height `1.72`): Localized subtitles, demo buttons, alert explanations, and feed metadata.
- **Eyebrow** (Semibold `600`, `0.6875rem`, uppercase, tracking `0.05em`): Card headers, meter labels, and section dividers.
- **Micro Badge** (Semibold/Bold `600`–`700`, `0.625rem`, line-height `1.35`): Status pills, source tags (`RECEIPT`/`VOICE`), conflict codes (`HTTP 409`), and persona tags.
- **Mono Metric** (Semibold `600`, `0.6875rem`, tabular numerals): Pipeline stage durations, OCR confidence percentages, SHA-256 prefixes, timers, and regret/Copium readouts.

### Named Rules
**The Generous Indic Leading Rule.** Every localized prose block, button label, and native-script quote must carry generous vertical breathing room (`1.72` line-height and `overflow-wrap: anywhere`) so Devanagari matras, Tamil loops, and Malayalam/Telugu conjuncts never clip or collide with borders.

**The Tabular Rupee Rule.** Every currency amount, percentage, timer, score, hash, and latency readout uses tabular numerals (`tabular-nums`) so numbers align cleanly and never shift horizontally during live updates or audio playback.

## Layout

A single centered responsive workspace (`max-w-7xl`, `1280px` max width) stacks clean horizontal command bands over a masked architectural dot-and-grid backdrop (`28px` dots, `56px` hairline grid).

- **Outer gutters:** `12px` mobile, `20px` small tablets (`640px`), `32px` desktop (`1024px+`), with `16px` (`gap-4`) vertical rhythm between primary bands and bottom clearance (`96px` mobile / `80px` desktop) so the fixed `LiveCallWidget` launcher never obscures the footer or last feed item.
- **Vertical band sequence:**
  1. `CommandBar` (brand + 6-product pill on left; language dropdown, 3-persona pill group, and inline budget cap editor on right).
  2. `JudgeModeBanner` (single clean desktop row of 4 equal demo actions at `1024px+`; balanced 2×2 grid below `1024px`).
  3. Transient alert banners (`statusToast`, `errorBanner`, `DuplicateGuardCard`).
  4. `HeroKpiStrip` (12-column grid at `1024px+`: 7 columns Daily Budget Meter, 5 columns Savings Streak).
  5. `VoiceAssistantPanel` (full-width band with header demo chips, mic + auto-detect switch + text prompt row, and expandable verdict/reply card).
  6. Main 2-column command grid (12-column grid at `1024px+`: 5 columns `CapturePanel`, 7 columns `EnforcementCard`).
  7. `ExpenseFeed` (full-width list with inline HITL review banners, group-split drawer, and expandable roast/transcript drawer).
  8. Footer + fixed bottom-right `LiveCallWidget` (`right: 16px`, `bottom: 16px` mobile; `20px` desktop; `z-50`).
- **Breakpoints:** Mobile-first single column below `640px` (verified down to `390px` with zero horizontal overflow), `sm` (`640px`) for expanded horizontal steppers and inline rows, and `lg` (`1024px`) for 12-column grids and the 4-column Judge Mode bar.

## Elevation & Depth

Surfaces sit in **layered obsidian glass**: frosted tonal panels hover over the deep `#070a12` vault using translucent vertical gradients, `18px` backdrop blur, razor-sharp `1px` top-edge specular highlights, and semantic edge-glow shadows that deepen only when state warrants attention.

### Shadow Vocabulary
- **Base Glass Card:** Deep ambient grounding (`0 20px 50px -28px rgba(0, 0, 0, 0.92)`), subtle inner rim (`0 1px 0 0 rgba(255, 255, 255, 0.04) inset`), and crisp top specular edge (`inset 0 1px 0 rgba(255, 255, 255, 0.1)`).
- **Safe Glass Glow:** Emerald ambient edge (`0 22px 54px -30px rgba(16, 185, 129, 0.24)`) with tinted top highlight (`inset 0 1px 0 rgba(167, 243, 208, 0.14)`).
- **Caution Glass Glow:** Warm amber ambient edge (`0 24px 60px -30px rgba(245, 158, 11, 0.26)`) with soft amber highlight (`inset 0 1px 0 rgba(253, 230, 138, 0.18)`).
- **Danger Glass Glow:** Breach rose ambient edge (`0 24px 60px -30px rgba(244, 63, 94, 0.3)`) with soft rose highlight (`inset 0 1px 0 rgba(254, 205, 211, 0.18)`).
- **Floating Hotline FAB / Drawer:** High-elevation obsidian separation (`0 16px 40px -10px rgba(0, 0, 0, 0.9), 0 0 28px -10px rgba(16, 185, 129, 0.65)`), shifting to rose glow during active calls.
- **Icon & Streak Halos:** Tight glowing rings on active status badges—`streak-halo-emerald`, `streak-halo-gold`, and `streak-halo-rose`—plus breathing cyan mic halo and pulsing rose recording ring.

### Named Rules
**The Specular Top-Edge Rule.** Every glass card earns its depth from a crisp `1px` bright top inner edge combined with a dark ambient shadow underneath, never from thick solid drop shadows or high-opacity borders.

**The Semantic Glow Escalation Rule.** Resting panels stay calm and neutral; colored edge washes and ambient halos escalate only to signal live AI execution, audio activity, caution (`>= 75%`), duplicate blocks, or budget breach.

## Shapes

A soft, disciplined rounded geometry keeps the console approachable without softening into bubbly consumer cards.

- **Primary Cards & Dropzones (`16px` radius):** All top-level glass panels, upload dropzones, active roast quote boxes, and the floating call drawer.
- **Interactive Controls & Nested Wells (`12px` radius):** Action buttons, demo toolbar buttons, text/number inputs, pipeline containers, recessed metric cards, and inline alert banners.
- **Compact Inner Elements (`8px` radius):** Segmented tab active pills, persona buttons, icon square badges, pipeline stage tiles, and split-drawer buttons.
- **Micro Feed Badges (`6px` radius):** Source labels (`RECEIPT`/`VOICE`), category chips, regret chips, and review badges inside expense rows.
- **Full Pills & Circles (`9999px` radius):** Status badges, latency chips, progress tracks, equalizer waveform bars, split-count selector dots, microphone buttons, play/pause buttons, and the fixed `LiveCallWidget` launcher.
- **Motion & Tactility:** Entrances lift subtly (`translateY(10px) scale(0.992)` over `340ms cubic-bezier(0.22, 1, 0.36, 1)`), presses compress slightly (`scale(0.985)` buttons, `scale(0.95)` circular controls), progress bars ease over `700ms`, and `prefers-reduced-motion` disables looping animations (`animate-enter`, `recording-pulse`, `mic-halo`, `waveform-bar-active`, `pipeline-shimmer`).

## Components

Every component inherits the layered obsidian glass language, `indic-text` wrapping safeguards, and semantic color discipline.

### Command Bar (`CommandBar.tsx`)
Single top header anchoring identity, language, persona, and daily budget cap.
- Frosted glass card (`16px` radius, `14px 16px` mobile / `14px 20px` desktop padding).
- Left: `44px × 44px` rounded-square shield mark (`12px` radius) over a subtle emerald-cyan-rose wash, brand heading, and full-pill 6-product indicator dot (`#34d399`).
- Right: 11-language `<select>` inside a dark well (`#0b101b` options), 3-persona segmented pill switcher (active button fills `rgba(16, 185, 129, 0.2)` with emerald hairline ring), and click-to-edit inline `₹` cap button switching smoothly to a numeric input + confirm/cancel square buttons.

### 1-Click Judge Mode Bar (`JudgeModeBanner.tsx`)
Instant zero-mic demonstration toolbar positioned immediately below the Command Bar.
- Header row with `36px × 36px` emerald-to-cyan icon tile, title, and emerald full-pill badge.
- Action grid strictly locked to **4 equal columns on desktop (`1024px+`)** and **2×2 below**, minimum `44px` button height, `12px` radius, single-line desktop labels: emerald receipt demo, cyan voice demo, amber duplicate `409` demo, and neutral ghost reset button.
- Hover deepens tint and border brightness; active press scales to `0.985`; disabled dims to `50%` opacity; slow requests (>4s) reveal an inline amber spinner notice.

### Hero Budget Meter & Savings Streak (`HeroKpiStrip.tsx`)
Dual KPI headline pairing live spend pressure with positive streak reinforcement.
- **Budget Meter (7 cols):** Morphs card surface class (`safe` / `caution` at `>= 75%` / `danger` when over cap or `>= 100%`), pairs bold `tabular-nums` rupee spend against daily cap, displays remaining/over status pill, and renders a `14px`-tall glowing pill progress bar with `75%` amber and `100%` rose tick markers.
- **Savings Streak (5 cols):** `48px × 48px` flame badge with state-matched halo (`emerald` idle, `gold` active streak, `rose` over-budget), streak day count, status pill, and two recessed metric wells (`Saved Today`, `Total Saved`).

### Voice Assistant & Impulse Court (`VoiceAssistantPanel.tsx`)
Unified voice/text command strip with zero-mic Impulse Court, Ask My Ledger, and Nightly Audit demos.
- Three header demo chips (`38px` min height): amber gavel (`Demo: Plead Impulse`), emerald bar chart (`Demo: Ask My Ledger`), and indigo moon (`Nightly Voice Audit`).
- Input row: `44px` circular mic button (cyan resting, pulsing rose while recording), pill switch for Auto-Detect Spoken Language, dark recessed text input (`44px` height, `400`-char cap), and cyan-to-emerald gradient submit button.
- Result card adapts its border/wash to Court verdict (`approved` emerald, `denied` rose), displays intent/persona/detected-language pills, `1–5` gradient **Copium Score** meter, native-script quote with 1-click copy, Bulbul v4 waveform player, and mono stage latency chips.

### Live Capture & Active Enforcement (`CapturePanel.tsx`, `EnforcementCard.tsx`)
Side-by-side 5/7 split turning raw receipts or voice recordings into spoken verdicts.
- **Capture Panel:** Segmented Receipt/Voice tab switcher in a dark recessed well. Receipt mode uses a dashed dropzone (`16px` radius) shifting to emerald wash on drag-over, image preview thumbnail or PDF tile, and emerald-to-teal submit CTA. Voice mode centers a `64px` circular mic button (`mic-halo` idle, `recording-pulse` active with 7-bar rose equalizer), `<audio>` WAV preview, audio upload fallback, and cyan-to-sky submit CTA.
- **Enforcement Card:** Horizontal 4-stage `Sarvam AI Pipeline` stepper (`Document AI`/`Saaras v4` → `Prism` → `105B` → `Bulbul v4`) with animated bottom shimmer bar while running and checkmarks plus monospace latencies when done. Below: optional transcript pill, split-count pill, dramatic quote container with `4px` glowing left accent bar, copy button, 32-bar waveform player, Prism classification chip, and `0–5` Regret Score meter.

### 32-Bar Bulbul v4 Waveform Player (`WaveformPlayer.tsx`)
Signature audio accountability scrubber rendered inside both Enforcement and Assistant cards.
- Recessed dark housing (`rgba(0, 0, 0, 0.35)`, `12px` radius, `12px` padding).
- `44px` circular gradient play/pause/replay button matching parent semantic accent (`emerald`, `cyan`, `amber`, or `rose`).
- 32 vertical rounded bars representing normalized amplitude, transitioning from muted translucent white (`rgba(255, 255, 255, 0.14)`) to accent gradient as playback advances, bouncing when playing, overlaid with an invisible keyboard-accessible range input displaying a focus ring (`2px` emerald outline) on keyboard navigation.
- Companion `3px` progress track, monospace `M:SS / M:SS` timer, `32px` replay square button, and inline amber autoplay-blocked pill when browsers defer audio.

### Duplicate Shield & Expense Feed (`DuplicateGuardCard.tsx`, `ExpenseFeed.tsx`)
Accountability ledger with pre-OCR duplicate alerts, inline HITL review, and bill splitting.
- **Duplicate Shield (`HTTP 409`):** Amber-to-rose gradient alert banner (`role="alert"`) with `40px` amber icon tile, `HTTP 409` pill, copyable truncated monospace SHA-256 chip, and existing entry `#id` chip.
- **Expense Rows:** `12px` radius translucent cards (`rgba(255, 255, 255, 0.025)`) brightening on hover, source icon tile (`36px`), truncated merchant name, micro-badges (`RECEIPT`/`VOICE`, category, regret score, `PENDING_CONFIRMATION`), right-aligned tabular rupee amount and `#id`.
- **Inline HITL Review:** Amber-bordered banner inside `PENDING_CONFIRMATION` rows with confidence badge, editable merchant and amount inputs (`36px` height), and emerald confirm button.
- **Inline Group-Split Drawer:** Dark recessed box with circular/pill count buttons (`2`–`10`, active emerald fill with glow), per-person share readout, Apply Split CTA, and copyable WhatsApp Split Reminder button.

### Floating Call Enforcer Widget (`LiveCallWidget.tsx`)
Fixed bottom-right live two-way voice hotline launcher and compact transcript drawer (`z-50`).
- **Launcher Pill:** Full-pill button with dual-layer pulsing live dot (`emerald` idle, `white` on rose background when live), phone icon, and localized label.
- **Call Drawer (`max-width: 360px`, responsive to `100vw - 32px`):** Emerald-tinted obsidian header with RMS-scaled pulsing phone halo and semantic state pill (`connecting` indigo, `listening` cyan, `speaking` emerald, `muted` amber, `error` rose), 7-bar reactive level indicator, scrollable `#070a12` transcript log (cyan right-aligned user bubbles, neutral left-aligned enforcer bubbles), and Mute / End Call or Call Again controls.

## Do's and Don'ts

### Do:
- **Do** keep every visible string, placeholder, ARIA label, and error banner inside `frontend/src/i18n/translations.ts` across all 11 supported languages (`en-IN` and 10 Indian languages).
- **Do** apply `indic-text` (`line-height: 1.72`, `overflow-wrap: anywhere`) to every localized heading, button, badge, and native-script quote so Indic scripts never clip or overflow at `390px` viewports.
- **Do** apply `tabular-nums` to all rupee (`₹`) values, percentages, timers, scores, expense IDs, and millisecond pipeline timings.
- **Do** pair bright emerald (`#10b981`→`#2dd4bf`) and cyan (`#22d3ee`→`#38bdf8`) gradient CTAs with dark Obsidian Ink (`#020617`) text for strong contrast.
- **Do** preserve the single 4-column desktop row (`lg:grid-cols-4`) on `JudgeModeBanner.tsx` and keep bottom clearance (`pb-24` / `sm:pb-20`) so `LiveCallWidget` never covers content.
- **Do** guard every animated halo, entrance, waveform bounce, and pipeline shimmer under `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** introduce light-mode white cards, flat opaque gray boxes, or cartoonish gamification that breaks the Obsidian Accountability Desk atmosphere.
- **Don't** put hardcoded English UI copy in JSX components or break native-script Indic rendering by dropping `Noto Sans` fallback stacks.
- **Don't** reuse semantic alert hues (amber `#f59e0b`, rose `#f43f5e`, indigo `#6366f1`) decoratively on neutral actions; keep hue tied strictly to operational state.
- **Don't** drop `1px` top-edge specular highlights (`inset 0 1px 0`) in favor of heavy dark drop shadows or thick bright borders.
- **Don't** hide operational truth—always surface real OCR confidence, SHA-256 hashes, `HTTP 409`/`429`/`503` notices, and measured latencies honestly.
- **Don't** modify `core-backend/`, `ai-service/`, `Dockerfile`, or weaken `Content-Security-Policy` headers while making frontend design changes.
