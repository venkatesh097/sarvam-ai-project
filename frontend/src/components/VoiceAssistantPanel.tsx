import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Check,
  Clock3,
  Copy,
  Gavel,
  Globe2,
  Loader2,
  MessageSquareQuote,
  Mic,
  Moon,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Wallet,
} from "lucide-react";
import { tFormat, type TranslationKeys } from "../i18n/translations";
import type {
  AssistantIntent,
  AssistantResponse,
  LanguageOption,
  PersonaId,
} from "../types/api";
import {
  blobTo16kMonoWav,
  copyTextToClipboard,
  formatLatency,
  sanitizeRoastText,
} from "../utils/audio";
import { WaveformPlayer } from "./WaveformPlayer";

const MAX_RECORD_SECONDS = 29;
const MAX_TEXT_CHARS = 400;

export type AssistantDemoAction = "court" | "ask-ledger" | "nightly-audit";

interface VoiceAssistantPanelProps {
  t: TranslationKeys;
  languages: LanguageOption[];
  selectedPersona: PersonaId;
  autoDetectLanguage: boolean;
  onAutoDetectChange: (enabled: boolean) => void;
  activeResult: { data: AssistantResponse; receivedAt: number } | null;
  submitting: boolean;
  activeDemo: AssistantDemoAction | null;
  onSubmitVoiceOrText: (payload: { file?: File; textQuery?: string }) => Promise<void>;
  onDemoCourt: () => Promise<void>;
  onDemoAskLedger: () => Promise<void>;
  onNightlyAudit: () => Promise<void>;
  onError: (message: string) => void;
}

function getIntentLabel(intent: AssistantIntent, t: TranslationKeys): string {
  switch (intent) {
    case "log_expense":
      return t.intentExpenseLogged;
    case "ask_ledger":
      return t.intentLedgerAnswer;
    case "judge_impulse":
      return t.intentImpulseCourt;
    case "update_budget":
      return t.intentBudgetUpdated;
    case "nightly_audit":
      return t.intentNightlyAudit;
  }
}

function getPersonaLabel(persona: PersonaId, t: TranslationKeys): string {
  switch (persona) {
    case "indian_parent":
      return t.personaIndianParent;
    case "sarcastic_friend":
      return t.personaSarcasticFriend;
    default:
      return t.personaStrictCa;
  }
}

function getIntentBadgeClasses(intent: AssistantIntent): string {
  switch (intent) {
    case "log_expense":
      return "border-cyan-400/35 bg-cyan-500/15 text-cyan-200";
    case "ask_ledger":
      return "border-emerald-400/35 bg-emerald-500/15 text-emerald-200";
    case "judge_impulse":
      return "border-amber-400/40 bg-amber-500/15 text-amber-200";
    case "update_budget":
      return "border-violet-400/35 bg-violet-500/15 text-violet-200";
    case "nightly_audit":
      return "border-indigo-400/40 bg-indigo-500/15 text-indigo-200";
  }
}

export function VoiceAssistantPanel({
  t,
  languages,
  selectedPersona,
  autoDetectLanguage,
  onAutoDetectChange,
  activeResult,
  submitting,
  activeDemo,
  onSubmitVoiceOrText,
  onDemoCourt,
  onDemoAskLedger,
  onNightlyAudit,
  onError,
}: VoiceAssistantPanelProps) {
  const [textQuery, setTextQuery] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [convertingWav, setConvertingWav] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [copiedReply, setCopiedReply] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const submitRef = useRef(onSubmitVoiceOrText);
  submitRef.current = onSubmitVoiceOrText;

  const isBusy = submitting || activeDemo !== null || convertingWav;

  const stopMediaTracks = () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  };

  useEffect(() => {
    return () => {
      stopMediaTracks();
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const stopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onError(t.micNotSupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      chunksRef.current = [];

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ];
      const supportedType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        stopMediaTracks();
        const blobType = recorder.mimeType || "audio/webm";
        const recordedBlob = new Blob(chunksRef.current, { type: blobType });
        if (recordedBlob.size === 0) {
          onError(t.noAudioCaptured);
          return;
        }
        setConvertingWav(true);
        try {
          const wavFile = await blobTo16kMonoWav(recordedBlob, `assistant-${Date.now()}.wav`);
          await submitRef.current({ file: wavFile });
        } catch {
          onError(t.wavConvertFailed);
        } finally {
          setConvertingWav(false);
        }
      };

      setRecordSeconds(0);
      recorder.start();
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setRecordSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORD_SECONDS) {
            stopRecording();
          }
          return next;
        });
      }, 1000);
    } catch {
      stopMediaTracks();
      onError(t.micDenied);
    }
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textQuery.trim();
    if (!clean || isBusy || isRecording) return;
    setTextQuery("");
    await onSubmitVoiceOrText({ textQuery: clean });
  };

  const formatTimer = (secs: number) => {
    const mm = String(Math.floor(secs / 60)).padStart(2, "0");
    const ss = String(secs % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  };

  const res = activeResult?.data ?? null;
  const audioSrc = useMemo(() => {
    if (!res?.audioBase64) return null;
    return `data:audio/wav;base64,${res.audioBase64}`;
  }, [res]);

  const detectedLangLabel = useMemo(() => {
    if (!res?.detectedLanguageCode) return null;
    const match = languages.find(
      (l) => l.code.toLowerCase() === res.detectedLanguageCode?.toLowerCase()
    );
    return match ? match.name : res.detectedLanguageCode;
  }, [res, languages]);

  const isCourt = res?.intent === "judge_impulse";
  const isApproved = res?.verdict === "approved";
  const copiumScore = res?.copiumScore ?? null;
  const copiumPct = copiumScore !== null ? Math.max(0, Math.min(100, (copiumScore / 5) * 100)) : 0;
  const latency = res?.latencyMs ?? {};

  const cardSurfaceClass = !res
    ? "glass-card"
    : isCourt && isApproved
    ? "glass-card glass-card-safe"
    : isCourt && !isApproved
    ? "glass-card glass-card-danger"
    : "glass-card border-cyan-400/25";

  const waveformAccent: "rose" | "amber" | "emerald" | "cyan" =
    isCourt ? (isApproved ? "emerald" : "rose") : "cyan";

  const latencyPills = [
    { key: "stt_ms", label: "Saaras v4", value: latency.stt_ms },
    {
      key: "prism_ms",
      label: "Prism",
      value:
        typeof latency.prism_ms === "number" && latency.prism_ms > 0
          ? latency.prism_ms
          : latency.route_prism_ms,
    },
    {
      key: "chat_ms",
      label: "105B",
      value:
        typeof latency.chat_ms === "number" && typeof latency.extract_ms === "number"
          ? latency.chat_ms + latency.extract_ms
          : latency.chat_ms,
    },
    { key: "tts_ms", label: "Bulbul v4", value: latency.tts_ms },
    { key: "total_ms", label: t.latencyTotal, value: latency.total_ms },
  ].filter((p) => typeof p.value === "number" && p.value > 0);

  return (
    <section className={`${cardSurfaceClass} rounded-2xl p-5`}>
      {/* Header + 1-Click Assistant Demo Chips */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/25 via-emerald-500/15 to-amber-500/15 text-cyan-200 ring-1 ring-cyan-400/35 shadow-[0_0_24px_-8px_rgba(6,182,212,0.7)]">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="indic-text text-sm font-bold tracking-tight text-white sm:text-base">
                {t.assistantTitle}
              </h2>
              <span className="indic-text rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200">
                {getPersonaLabel(selectedPersona, t)}
              </span>
            </div>
            <p className="indic-text text-xs text-slate-400">{t.assistantSubtitle}</p>
          </div>
        </div>

        {/* 2 One-Click Demo Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDemoCourt}
            disabled={isBusy || isRecording}
            className="indic-text inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/[0.11] px-3 py-2 text-xs font-semibold text-amber-100 transition-all duration-200 hover:border-amber-300/60 hover:bg-amber-500/[0.2] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeDemo === "court" ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-300" />
            ) : (
              <Gavel className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            )}
            <span>{t.demoCourtBtn}</span>
          </button>

          <button
            type="button"
            onClick={onDemoAskLedger}
            disabled={isBusy || isRecording}
            className="indic-text inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/[0.11] px-3 py-2 text-xs font-semibold text-emerald-100 transition-all duration-200 hover:border-emerald-300/60 hover:bg-emerald-500/[0.2] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeDemo === "ask-ledger" ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-300" />
            ) : (
              <BarChart3 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            )}
            <span>{t.demoAskLedgerBtn}</span>
          </button>

          <button
            type="button"
            onClick={onNightlyAudit}
            disabled={isBusy || isRecording}
            className="indic-text inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/[0.14] px-3 py-2 text-xs font-semibold text-indigo-100 transition-all duration-200 hover:border-indigo-300/60 hover:bg-indigo-500/[0.22] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeDemo === "nightly-audit" ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-300" />
            ) : (
              <Moon className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
            )}
            <span>{t.nightlyAuditBtn}</span>
          </button>
        </div>
      </div>

      {/* Voice Mic + Auto-Detect Toggle + Text Input Row */}
      <form
        onSubmit={handleTextSubmit}
        className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isBusy}
            aria-label={isRecording ? t.stopRecordingAria : t.startRecordingAria}
            title={isRecording ? t.stopRecordingAria : t.startRecordingAria}
            className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 disabled:opacity-50 ${
              isRecording
                ? "recording-pulse bg-gradient-to-br from-rose-500 to-rose-600 text-white"
                : "bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/45 hover:bg-cyan-500/30"
            }`}
          >
            {convertingWav ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : isRecording ? (
              <Square className="h-4.5 w-4.5 fill-current" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </button>

          {/* Auto-Detect Spoken Language Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={autoDetectLanguage}
            onClick={() => onAutoDetectChange(!autoDetectLanguage)}
            className={`indic-text inline-flex h-auto min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold leading-snug transition-all duration-200 sm:flex-initial ${
              autoDetectLanguage
                ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-100"
                : "border-white/10 bg-black/40 text-slate-300 hover:border-white/20 hover:text-white"
            }`}
          >
            <Globe2
              className={`h-3.5 w-3.5 shrink-0 ${
                autoDetectLanguage ? "text-emerald-300" : "text-slate-400"
              }`}
            />
            <span className="min-w-0 flex-1">{t.autoDetectLabel}</span>
            <span
              className={`inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                autoDetectLanguage ? "bg-emerald-400" : "bg-slate-600"
              }`}
            >
              <span
                className={`h-3 w-3 rounded-full bg-slate-950 transition-transform ${
                  autoDetectLanguage ? "translate-x-3" : "translate-x-0"
                }`}
              />
            </span>
          </button>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <input
            type="text"
            value={textQuery}
            onChange={(e) => setTextQuery(e.target.value)}
            maxLength={MAX_TEXT_CHARS}
            disabled={isBusy || isRecording}
            aria-label={t.assistantInputPlaceholder}
            placeholder={
              isRecording
                ? tFormat(t.recordingTimer, {
                    time: formatTimer(recordSeconds),
                    max: MAX_RECORD_SECONDS,
                  })
                : convertingWav
                ? t.convertingWav
                : t.assistantInputPlaceholder
            }
            className="indic-text h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/45 px-3.5 text-sm text-white placeholder:text-slate-400 outline-none transition focus:border-cyan-400/55 focus:bg-black/60 focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={!textQuery.trim() || isBusy || isRecording}
            className="indic-text inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 text-sm font-bold text-slate-950 shadow-[0_10px_24px_-12px_rgba(6,182,212,0.7)] transition-all hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {submitting && !activeDemo ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">{t.assistantSendBtn}</span>
          </button>
        </div>
      </form>

      {/* Processing shimmer */}
      {isBusy && (
        <div className="animate-enter mt-4 overflow-hidden rounded-xl border border-cyan-400/25 bg-cyan-500/[0.06] px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs font-medium text-cyan-200">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-300" />
            <span className="indic-text">{t.assistantProcessing}</span>
          </div>
          <div className="pipeline-shimmer mt-2.5 h-[2px] w-full rounded-full" />
        </div>
      )}

      {/* Assistant Conversation / Impulse Court Verdict Card */}
      {res && !isBusy && (
        <div
          key={activeResult?.receivedAt}
          role="status"
          aria-live="polite"
          className="animate-enter mt-4 space-y-3 rounded-2xl bg-black/30 p-4"
        >
          {/* Badges row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`indic-text inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${getIntentBadgeClasses(
                  res.intent
                )}`}
              >
                {res.intent === "judge_impulse" ? (
                  <Gavel className="h-3.5 w-3.5 shrink-0" />
                ) : res.intent === "ask_ledger" ? (
                  <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                ) : res.intent === "nightly_audit" ? (
                  <Moon className="h-3.5 w-3.5 shrink-0" />
                ) : res.intent === "update_budget" ? (
                  <Wallet className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                )}
                {getIntentLabel(res.intent, t)}
              </span>

              <span className="indic-text rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
                {getPersonaLabel(res.persona, t)}
              </span>

              {autoDetectLanguage && res.detectedLanguageCode && detectedLangLabel && (
                <span className="indic-text inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  <Globe2 className="h-3 w-3 shrink-0" />
                  {tFormat(t.detectedLanguageBadge, {
                    language: detectedLangLabel,
                    code: res.detectedLanguageCode,
                  })}
                </span>
              )}
            </div>

            {res.intentConfidence < 1 && (
              <span className="indic-text tabular-nums rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {tFormat(t.confidenceLabel, { pct: Math.round(res.intentConfidence * 100) })}
              </span>
            )}
          </div>

          {/* Transcript bubble */}
          <div className="indic-text rounded-xl bg-white/[0.04] px-3 py-2 text-xs text-slate-300">
            <span className="font-semibold text-cyan-300">{t.transcriptLabel}:</span>{" "}
            <span>&ldquo;{res.transcript}&rdquo;</span>
          </div>

          {/* Impulse Court Gavel Verdict + Copium Meter */}
          {isCourt && res.verdict && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 ${
                  isApproved
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                    : "border-rose-400/45 bg-rose-500/15 text-rose-100"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${
                      isApproved
                        ? "bg-emerald-500/20 text-emerald-300 ring-emerald-400/40"
                        : "bg-rose-500/20 text-rose-300 ring-rose-400/45"
                    }`}
                  >
                    <Gavel className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="indic-text text-[10px] font-semibold uppercase tracking-wider opacity-80">
                      {t.courtVerdictLabel}
                    </p>
                    <p className="indic-text text-base font-extrabold tracking-wide">
                      {isApproved ? t.verdictApproved : t.verdictDenied}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-white/[0.035] px-3.5 py-3">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider">
                  <span className="indic-text text-slate-400">{t.copiumScoreLabel}</span>
                  <span className="tabular-nums font-mono text-sm font-bold text-white">
                    {copiumScore !== null ? `${copiumScore.toFixed(1)} / 5` : "—"}
                  </span>
                </div>
                <div className="relative mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08] ring-1 ring-white/[0.06]">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out ${
                      copiumScore !== null && copiumScore >= 3.5
                        ? "from-amber-400 via-rose-500 to-rose-600"
                        : copiumScore !== null && copiumScore >= 2.2
                        ? "from-emerald-400 via-amber-400 to-amber-500"
                        : "from-emerald-500 to-cyan-400"
                    }`}
                    style={{ width: `${copiumPct}%` }}
                  />
                </div>
                <div className="tabular-nums mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                  <span>1</span>
                  <span>2</span>
                  <span>3</span>
                  <span>4</span>
                  <span>5</span>
                </div>
              </div>
            </div>
          )}

          {/* Native-Script Reply + Bulbul v4 Waveform Player */}
          <div className="rounded-xl bg-gradient-to-br from-white/[0.045] to-black/35 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <MessageSquareQuote
                  className={`mt-1 h-5 w-5 shrink-0 ${
                    isCourt
                      ? isApproved
                        ? "text-emerald-400"
                        : "text-rose-400"
                      : "text-cyan-400"
                  }`}
                />
                <p className="indic-text text-base font-semibold tracking-tight text-white sm:text-lg">
                  {sanitizeRoastText(res.replyText)}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextToClipboard(sanitizeRoastText(res.replyText));
                  if (ok) {
                    setCopiedReply(true);
                    window.setTimeout(() => setCopiedReply(false), 2000);
                  }
                }}
                className="indic-text inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-white/20 hover:bg-white/[0.1] active:scale-95"
              >
                {copiedReply ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    {t.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    {t.copyVerdictBtn}
                  </>
                )}
              </button>
            </div>

            {audioSrc && (
              <WaveformPlayer
                t={t}
                audioSrc={audioSrc}
                accent={waveformAccent}
                receivedAt={activeResult?.receivedAt ?? 0}
              />
            )}
          </div>

          {/* Stage Latency Pills */}
          {latencyPills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-2.5">
              <Clock3 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              {latencyPills.map((pill) => (
                <span
                  key={pill.key}
                  className="tabular-nums inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] font-medium text-slate-300"
                >
                  <span className="text-slate-400">{pill.label}:</span>
                  <span className="text-emerald-200">{formatLatency(pill.value)}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
