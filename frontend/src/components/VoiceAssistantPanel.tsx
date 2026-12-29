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
      return "border-[var(--teal-border)] bg-[var(--teal-wash)] text-[var(--teal-ink)]";
    case "ask_ledger":
      return "border-[var(--green-border)] bg-[var(--green-wash)] text-[var(--green-ink)]";
    case "judge_impulse":
      return "border-[var(--brass-border)] bg-[var(--brass-wash)] text-[var(--brass-ink)]";
    case "update_budget":
      return "border-[var(--green-border)] bg-[var(--green-wash)] text-[var(--green-ink)]";
    case "nightly_audit":
      return "border-[var(--indigo-border)] bg-[var(--indigo-wash)] text-[var(--indigo-ink)]";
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
  const latency = res?.latencyMs ?? {};

  const cardSurfaceClass = !res
    ? "ledger-card"
    : isCourt && isApproved
    ? "ledger-card ledger-card-safe"
    : isCourt && !isApproved
    ? "ledger-card ledger-card-danger"
    : "ledger-card ledger-card-teal";

  const waveformAccent: "rose" | "amber" | "emerald" | "cyan" =
    isCourt ? (isApproved ? "emerald" : "rose") : "cyan";

  const latencyPills = [
    { key: "stt_ms", label: "Voice STT", value: latency.stt_ms },
    {
      key: "prism_ms",
      label: "Classifier",
      value:
        typeof latency.prism_ms === "number" && latency.prism_ms > 0
          ? latency.prism_ms
          : latency.route_prism_ms,
    },
    {
      key: "chat_ms",
      label: "AI Coach",
      value:
        typeof latency.chat_ms === "number" && typeof latency.extract_ms === "number"
          ? latency.chat_ms + latency.extract_ms
          : latency.chat_ms,
    },
    { key: "tts_ms", label: "Voice Reply", value: latency.tts_ms },
    { key: "total_ms", label: t.latencyTotal, value: latency.total_ms },
  ].filter((p) => typeof p.value === "number" && p.value > 0);

  return (
    <section className={`${cardSurfaceClass} rounded-xl p-5 sm:p-6`}>
      <div className="flex flex-col gap-3.5 border-b border-[var(--border-subtle)] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <Sparkles className="mt-1 h-4 w-4 shrink-0 text-[var(--teal-ink)]" aria-hidden="true" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--ink)] sm:text-lg">
                {t.assistantTitle}
              </h2>
              <span className="indic-text rounded-full border border-[var(--teal-border)] bg-[var(--teal-wash)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--teal-ink)]">
                {getPersonaLabel(selectedPersona, t)}
              </span>
            </div>
            <p className="indic-text text-xs text-[var(--ink-muted)]">{t.assistantSubtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDemoCourt}
            disabled={isBusy || isRecording}
            className="indic-text inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[var(--brass-border)] bg-[var(--brass-wash)] px-3.5 py-2 text-xs font-semibold text-[var(--brass-ink)] transition-colors duration-150 hover:border-[var(--brass)] hover:bg-[var(--brass)] hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeDemo === "court" ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : (
              <Gavel className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{t.demoCourtBtn}</span>
          </button>

          <button
            type="button"
            onClick={onDemoAskLedger}
            disabled={isBusy || isRecording}
            className="indic-text inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[var(--green-border)] bg-[var(--green-wash)] px-3.5 py-2 text-xs font-semibold text-[var(--green-ink)] transition-colors duration-150 hover:border-[var(--green)] hover:bg-[var(--green)] hover:text-[var(--green-fg)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeDemo === "ask-ledger" ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : (
              <BarChart3 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{t.demoAskLedgerBtn}</span>
          </button>

          <button
            type="button"
            onClick={onNightlyAudit}
            disabled={isBusy || isRecording}
            className="indic-text inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[var(--indigo-border)] bg-[var(--indigo-wash)] px-3.5 py-2 text-xs font-semibold text-[var(--indigo-ink)] transition-colors duration-150 hover:border-[var(--indigo)] hover:bg-[var(--indigo)] hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeDemo === "nightly-audit" ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : (
              <Moon className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{t.nightlyAuditBtn}</span>
          </button>
        </div>
      </div>

      <form
        onSubmit={handleTextSubmit}
        className="ledger-well mt-4 flex flex-col gap-2.5 rounded-xl p-2 sm:flex-row sm:items-center sm:p-2.5"
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isBusy}
            aria-label={isRecording ? t.stopRecordingAria : t.startRecordingAria}
            title={isRecording ? t.stopRecordingAria : t.startRecordingAria}
            className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 active:scale-95 disabled:opacity-50 ${
              isRecording
                ? "recording-pulse bg-[var(--vermilion)] text-white"
                : "bg-[var(--teal)] text-white hover:bg-[var(--teal-hover)]"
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

          <button
            type="button"
            role="switch"
            aria-checked={autoDetectLanguage}
            onClick={() => onAutoDetectChange(!autoDetectLanguage)}
            className={`indic-text inline-flex h-auto min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold leading-snug transition-colors duration-150 sm:flex-initial ${
              autoDetectLanguage
                ? "border-[var(--green-border)] bg-[var(--green-wash)] text-[var(--green-ink)]"
                : "border-[var(--border)] bg-[var(--card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            }`}
          >
            <Globe2 className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 flex-1">{t.autoDetectLabel}</span>
            <span
              className={`inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                autoDetectLanguage ? "bg-[var(--green)]" : "bg-[var(--bar-track-muted)]"
              }`}
            >
              <span
                className={`h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
            className="indic-text h-11 min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none transition focus:border-[var(--green-ink)] disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={!textQuery.trim() || isBusy || isRecording}
            className="indic-text inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--green)] px-4 text-sm font-semibold text-[var(--green-fg)] transition-colors hover:bg-[var(--green-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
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

      {isBusy && (
        <div className="animate-enter mt-4 overflow-hidden rounded-lg border border-[var(--teal-border)] bg-[var(--teal-wash)] px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--teal-ink)]">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            <span className="indic-text">{t.assistantProcessing}</span>
          </div>
          <div className="pipeline-shimmer mt-2.5 h-[2px] w-full rounded-full" />
        </div>
      )}

      {res && !isBusy && (
        <div
          key={activeResult?.receivedAt}
          role="status"
          aria-live="polite"
          className="animate-enter mt-4 space-y-3.5 rounded-xl border border-[var(--border)] bg-[var(--paper)] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`indic-text inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getIntentBadgeClasses(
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

              <span className="indic-text rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                {getPersonaLabel(res.persona, t)}
              </span>

              {autoDetectLanguage && res.detectedLanguageCode && detectedLangLabel && (
                <span className="indic-text inline-flex items-center gap-1 rounded-full border border-[var(--green-border)] bg-[var(--green-wash)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--green-ink)]">
                  <Globe2 className="h-3 w-3 shrink-0" />
                  {tFormat(t.detectedLanguageBadge, {
                    language: detectedLangLabel,
                    code: res.detectedLanguageCode,
                  })}
                </span>
              )}
            </div>

            {res.intentConfidence < 1 && (
              <span className="indic-text font-tabular-mono rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
                {tFormat(t.confidenceLabel, { pct: Math.round(res.intentConfidence * 100) })}
              </span>
            )}
          </div>

          <div className="indic-text rounded-lg border border-[var(--border-subtle)] bg-[var(--card)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
            <span className="font-semibold text-[var(--teal-ink)]">{t.transcriptLabel}:</span>{" "}
            <span>&ldquo;{res.transcript}&rdquo;</span>
          </div>

          {isCourt && res.verdict && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-4 ${
                  isApproved
                    ? "border-[var(--green-border)] bg-[var(--green-wash)]"
                    : "border-[var(--vermilion-border)] bg-[var(--vermilion-wash)]"
                }`}
              >
                <div>
                  <p className="indic-text text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                    {t.courtVerdictLabel}
                  </p>
                  <div className="mt-2">
                    <span
                      className={`court-stamp rounded-sm bg-[var(--card)] text-xl sm:text-2xl ${
                        isApproved
                          ? "border-[var(--green-ink)] text-[var(--green-ink)]"
                          : "border-[var(--vermilion-ink)] text-[var(--vermilion-ink)]"
                      }`}
                    >
                      <Gavel className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{isApproved ? t.verdictApproved : t.verdictDenied}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="indic-text text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                    {t.copiumScoreLabel}
                  </span>
                  <span className="font-tabular-mono text-lg font-bold text-[var(--ink)]">
                    {copiumScore !== null ? `${copiumScore.toFixed(1)} / 5` : "—"}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-5 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((seg) => {
                    const active = copiumScore !== null && copiumScore >= seg - 0.35;
                    const segColor =
                      seg >= 4
                        ? "bg-[var(--vermilion)]"
                        : seg === 3
                        ? "bg-[var(--brass)]"
                        : "bg-[var(--green)]";
                    return (
                      <span
                        key={seg}
                        className={`h-3 rounded-sm transition-colors duration-300 ${
                          active ? segColor : "bg-[var(--well)] ring-1 ring-[var(--border-subtle)]"
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="font-tabular-mono mt-1.5 flex justify-between text-[10px] font-medium text-[var(--ink-muted)]">
                  <span>1</span>
                  <span>2</span>
                  <span>3</span>
                  <span>4</span>
                  <span>5</span>
                </div>
              </div>
            </div>
          )}

          <div
            className={`rounded-xl border bg-[var(--card)] p-4 sm:p-5 ${
              isCourt
                ? isApproved
                  ? "border-[var(--green-border)]"
                  : "border-[var(--vermilion-border)]"
                : "border-[var(--teal-border)]"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
              <div className="flex min-w-0 items-start gap-3">
                <MessageSquareQuote
                  className={`mt-1 h-5 w-5 shrink-0 ${
                    isCourt
                      ? isApproved
                        ? "text-[var(--green-ink)]"
                        : "text-[var(--vermilion-ink)]"
                      : "text-[var(--teal-ink)]"
                  }`}
                />
                <p className="indic-text text-lg font-semibold leading-[1.72] tracking-tight text-[var(--ink)] sm:text-[1.25rem]">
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
                className="indic-text inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--well)] px-3 py-1.5 text-[11px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--green-border)] hover:bg-[var(--green-wash)] hover:text-[var(--green-ink)] active:scale-[0.98]"
              >
                {copiedReply ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--green-ink)]" />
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

          {latencyPills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
              <Clock3 className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              {latencyPills.map((pill) => (
                <span
                  key={pill.key}
                  className="font-tabular-mono inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]"
                >
                  <span className="text-[var(--ink-muted)]">{pill.label}:</span>
                  <span className="text-[var(--green-ink)]">{formatLatency(pill.value)}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
