import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Brain,
  Check,
  Clock3,
  Loader2,
  MessageSquareQuote,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ScanText,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { tFormat, type TranslationKeys } from "../i18n/translations";
import type { ActiveEnforcementView, ExpenseSourceType } from "../types/api";
import {
  extractSplitCount,
  formatInr,
  formatLatency,
  sanitizeRoastText,
} from "../utils/audio";

interface EnforcementCardProps {
  t: TranslationKeys;
  active: ActiveEnforcementView | null;
  loadingSource?: ExpenseSourceType | null;
  isOverBudget?: boolean;
  budgetRatio?: number;
}

const WAVEFORM_BARS = [
  28, 46, 72, 54, 88, 66, 38, 94, 78, 52, 64, 96, 70, 44, 84, 92,
  58, 40, 76, 86, 62, 48, 90, 74, 56, 82, 60, 42, 68, 50, 36, 26,
];

function getCategoryLabel(category: string, t: TranslationKeys): string {
  switch (category) {
    case "essential":
      return t.categoryEssential;
    case "impulse":
      return t.categoryImpulse;
    case "recurring":
      return t.categoryRecurring;
    default:
      return category;
  }
}

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

interface PipelineStage {
  id: string;
  label: string;
  ms: number | null;
  state: "idle" | "running" | "done";
  icon: typeof ScanText;
  extra?: string | null;
}

function PipelineStepper({
  stages,
  totalLabel,
  totalMs,
  isLoading,
}: {
  stages: PipelineStage[];
  totalLabel: string;
  totalMs: number | null;
  isLoading: boolean;
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-black/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
        <span className="indic-text inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <Clock3 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          Sarvam AI Pipeline
        </span>
        {totalMs !== null && !isLoading && (
          <span className="indic-text tabular-nums rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
            {totalLabel}: {formatLatency(totalMs)}
          </span>
        )}
      </div>

      {/* Horizontal stepper (wraps cleanly into 2x2 on narrow mobile) */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-nowrap sm:items-center sm:gap-1.5">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isDone = stage.state === "done";
          const isRunning = stage.state === "running";

          return (
            <div key={stage.id} className="flex min-w-0 flex-1 items-center gap-1.5">
              <div
                className={`relative flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-lg border px-2.5 py-2 transition-all duration-300 ${
                  isDone
                    ? "border-emerald-400/25 bg-emerald-500/[0.08]"
                    : isRunning
                    ? "border-cyan-400/35 bg-cyan-500/[0.09]"
                    : "border-white/[0.07] bg-white/[0.02]"
                }`}
              >
                {isRunning && (
                  <div
                    aria-hidden="true"
                    className="pipeline-shimmer pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
                  />
                )}
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ring-1 ${
                    isDone
                      ? "bg-emerald-500/20 text-emerald-300 ring-emerald-400/35"
                      : isRunning
                      ? "bg-cyan-500/20 text-cyan-200 ring-cyan-400/40"
                      : "bg-slate-800/80 text-slate-400 ring-white/10"
                  }`}
                >
                  {isRunning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isDone ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold leading-tight text-slate-100">
                    {stage.label}
                  </p>
                  <p className="tabular-nums truncate font-mono text-[10px] leading-tight text-slate-400">
                    {isRunning ? "…" : stage.ms !== null ? formatLatency(stage.ms) : "—"}
                    {stage.extra ? ` • ${stage.extra}` : ""}
                  </p>
                </div>
              </div>

              {idx < stages.length - 1 && (
                <ArrowRight
                  className={`hidden h-3.5 w-3.5 shrink-0 sm:block ${
                    isDone ? "text-emerald-400/70" : "text-slate-600"
                  }`}
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface WaveformPlayerProps {
  t: TranslationKeys;
  audioSrc: string;
  accent: "rose" | "amber" | "emerald";
  receivedAt: number;
}

function WaveformPlayer({ t, audioSrc, accent, receivedAt }: WaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setAutoplayBlocked(false);
    setIsPlaying(false);
    setHasEnded(false);
    setCurrentTime(0);
    setDuration(0);

    const el = audioRef.current;
    if (!el || !audioSrc) return;

    el.load();
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => {
          setIsPlaying(true);
          setAutoplayBlocked(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
    }
  }, [audioSrc, receivedAt]);

  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  const togglePlayPause = () => {
    const el = audioRef.current;
    if (!el) return;

    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }

    if (hasEnded || (duration > 0 && el.currentTime >= duration - 0.05)) {
      el.currentTime = 0;
      setHasEnded(false);
    }

    setAutoplayBlocked(false);
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
    }
  };

  const handleReplay = () => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    setHasEnded(false);
    setAutoplayBlocked(false);
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
    }
  };

  const seekToRatio = (ratio: number) => {
    const el = audioRef.current;
    if (!el || !duration || !Number.isFinite(duration)) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    el.currentTime = clamped * duration;
    setCurrentTime(el.currentTime);
    setHasEnded(false);
  };

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    seekToRatio((e.clientX - rect.left) / rect.width);
  };

  const btnClasses =
    accent === "rose"
      ? "bg-gradient-to-br from-rose-400 to-rose-600 text-white shadow-[0_0_24px_-4px_rgba(244,63,94,0.75)] hover:from-rose-300 hover:to-rose-500"
      : accent === "amber"
      ? "bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-[0_0_24px_-4px_rgba(245,158,11,0.7)] hover:from-amber-200 hover:to-amber-400"
      : "bg-gradient-to-br from-emerald-300 to-teal-500 text-slate-950 shadow-[0_0_24px_-4px_rgba(16,185,129,0.75)] hover:from-emerald-200 hover:to-teal-400";

  const activeBarColor =
    accent === "rose"
      ? "bg-gradient-to-t from-rose-500 to-amber-300"
      : accent === "amber"
      ? "bg-gradient-to-t from-amber-500 to-yellow-200"
      : "bg-gradient-to-t from-emerald-500 to-cyan-300";

  const progressFill =
    accent === "rose"
      ? "bg-rose-400"
      : accent === "amber"
      ? "bg-amber-400"
      : "bg-emerald-400";

  const primaryAriaLabel = isPlaying
    ? t.pauseAudio
    : hasEnded
    ? t.replay
    : t.playRoast;

  return (
    <div className="mt-4 rounded-xl border border-white/[0.08] bg-black/35 p-3">
      {/* Hidden native audio element driving playback */}
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="metadata"
        className="hidden"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setDuration(d);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => {
          setIsPlaying(true);
          setHasEnded(false);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setHasEnded(true);
        }}
      />

      <div className="flex items-center gap-3">
        {/* Prominent Play / Pause / Replay circle button */}
        <button
          type="button"
          onClick={togglePlayPause}
          aria-label={primaryAriaLabel}
          title={primaryAriaLabel}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${btnClasses}`}
        >
          {isPlaying ? (
            <Pause className="h-4.5 w-4.5 fill-current" />
          ) : hasEnded ? (
            <RotateCcw className="h-4.5 w-4.5" />
          ) : (
            <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
          )}
        </button>

        {/* Interactive equalizer waveform + seek slider */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="relative flex h-9 cursor-pointer items-center gap-[3px] select-none" onClick={handleBarClick}>
            {WAVEFORM_BARS.map((heightPct, idx) => {
              const barRatio = idx / (WAVEFORM_BARS.length - 1);
              const isPlayed = barRatio <= progress;
              const delayMs = (idx % 7) * 90;

              return (
                <div
                  key={idx}
                  className={`waveform-bar flex-1 rounded-full ${
                    isPlaying ? "waveform-bar-active" : ""
                  } ${isPlayed ? activeBarColor : "bg-white/[0.14]"}`}
                  style={{
                    height: `${heightPct}%`,
                    animationDelay: isPlaying ? `${delayMs}ms` : undefined,
                    animationDuration: isPlaying ? `${0.75 + (idx % 4) * 0.14}s` : undefined,
                  }}
                />
              );
            })}

            {/* Accessible transparent range scrubber overlaid for keyboard/touch seeking */}
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.05}
              value={Math.min(currentTime, duration > 0 ? duration : 1)}
              onChange={(e) => seekToRatio(Number(e.target.value) / (duration > 0 ? duration : 1))}
              aria-label={t.seekAudioAria}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className={`h-full rounded-full transition-[width] duration-100 ${progressFill}`}
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <span className="tabular-nums shrink-0 font-mono text-[11px] font-medium text-slate-300">
              {formatAudioTime(currentTime)} / {formatAudioTime(duration)}
            </span>
          </div>
        </div>

        {/* Secondary Replay button */}
        <button
          type="button"
          onClick={handleReplay}
          aria-label={t.replay}
          title={t.replay}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-white/20 hover:bg-white/[0.09] hover:text-white active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Footer badge row: Bulbul v4 tag + optional autoplay notice */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-400">
          <Volume2 className={`h-3.5 w-3.5 shrink-0 ${isPlaying ? "text-emerald-400" : "text-slate-500"}`} />
          Bulbul v4
        </span>

        {autoplayBlocked && (
          <span className="indic-text inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
            <VolumeX className="h-3 w-3 shrink-0" />
            {t.autoplayBlocked}
          </span>
        )}
      </div>
    </div>
  );
}

export function EnforcementCard({
  t,
  active,
  loadingSource = null,
  isOverBudget = false,
  budgetRatio = 0,
}: EnforcementCardProps) {
  const audioSrc = useMemo(() => {
    const b64 = active?.enforcement?.audioBase64;
    if (!b64) return null;
    return `data:audio/wav;base64,${b64}`;
  }, [active]);

  // Empty or in-flight pipeline loading state
  if (!active || loadingSource) {
    const displaySource: ExpenseSourceType = loadingSource ?? "RECEIPT";
    const isRunning = loadingSource !== null;
    const idleStages: PipelineStage[] = [
      {
        id: "extract",
        label: displaySource === "VOICE" ? "Saaras v4" : "Document AI",
        ms: null,
        state: isRunning ? "running" : "idle",
        icon: displaySource === "VOICE" ? Mic : ScanText,
      },
      {
        id: "prism",
        label: "Prism",
        ms: null,
        state: isRunning ? "running" : "idle",
        icon: ShieldCheck,
      },
      {
        id: "chat",
        label: "105B",
        ms: null,
        state: isRunning ? "running" : "idle",
        icon: Brain,
      },
      {
        id: "tts",
        label: "Bulbul v4",
        ms: null,
        state: isRunning ? "running" : "idle",
        icon: Volume2,
      },
    ];

    return (
      <section className="glass-card flex h-full min-h-[290px] flex-col justify-between rounded-2xl p-5">
        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl ring-1 transition-all ${
              isRunning
                ? "bg-cyan-500/15 text-cyan-300 ring-cyan-400/40 shadow-[0_0_32px_-8px_rgba(6,182,212,0.7)]"
                : "bg-white/[0.04] text-slate-400 ring-white/10"
            }`}
          >
            {isRunning ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <Volume2 className="h-6 w-6" />
            )}
          </div>
          <h2 className="indic-text mt-4 text-sm font-bold text-slate-100">
            {t.emptyEnforcementTitle}
          </h2>
          <p className="indic-text mt-1.5 max-w-md text-xs text-slate-400">
            {t.emptyEnforcementHint}
          </p>
        </div>

        <PipelineStepper
          stages={idleStages}
          totalLabel={t.latencyTotal}
          totalMs={null}
          isLoading={isRunning}
        />
      </section>
    );
  }

  const { expense, enforcement, warning, sourceType, transcript, extractionLatencyMs } = active;
  const splitCount = extractSplitCount(expense.merchant);
  const category = (enforcement?.category ?? expense.category ?? "").toLowerCase();
  const confidencePct = enforcement
    ? Math.round(enforcement.prismConfidence * 100)
    : expense.prismConfidence !== null
    ? Math.round(expense.prismConfidence * 100)
    : null;
  const regretScore = enforcement?.regretScore ?? expense.regretScore ?? null;
  const regretPct = regretScore !== null ? Math.max(0, Math.min(100, (regretScore / 5) * 100)) : 0;

  const isEssential = category === "essential";
  const isImpulse = category === "impulse";
  const isCaution = !isOverBudget && !isImpulse && (category === "recurring" || budgetRatio >= 0.75);

  const quoteAccent: "rose" | "amber" | "emerald" =
    isOverBudget || isImpulse ? "rose" : isCaution ? "amber" : "emerald";

  const cardSurfaceClass =
    quoteAccent === "rose"
      ? "glass-card glass-card-danger"
      : quoteAccent === "amber"
      ? "glass-card glass-card-caution"
      : "glass-card glass-card-safe";

  const quoteAccentBar =
    quoteAccent === "rose"
      ? "bg-gradient-to-b from-rose-400 via-rose-500 to-amber-500 shadow-[0_0_18px_rgba(244,63,94,0.65)]"
      : quoteAccent === "amber"
      ? "bg-gradient-to-b from-amber-300 via-amber-500 to-orange-500 shadow-[0_0_18px_rgba(245,158,11,0.55)]"
      : "bg-gradient-to-b from-emerald-300 via-emerald-500 to-cyan-500 shadow-[0_0_18px_rgba(16,185,129,0.55)]";

  const quoteWash =
    quoteAccent === "rose"
      ? "from-rose-500/[0.1] via-black/40 to-black/50 border-rose-400/20"
      : quoteAccent === "amber"
      ? "from-amber-500/[0.09] via-black/40 to-black/50 border-amber-400/20"
      : "from-emerald-500/[0.09] via-black/40 to-black/50 border-emerald-400/20";

  const categoryClasses = isEssential
    ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
    : isImpulse
    ? "border-rose-400/35 bg-rose-500/15 text-rose-200"
    : "border-amber-400/30 bg-amber-500/15 text-amber-200";

  const regretColor =
    regretScore !== null && regretScore >= 3.5
      ? "from-amber-400 via-rose-500 to-rose-600 shadow-[0_0_14px_-2px_rgba(244,63,94,0.7)]"
      : regretScore !== null && regretScore >= 2.2
      ? "from-emerald-400 via-amber-400 to-amber-500 shadow-[0_0_14px_-2px_rgba(245,158,11,0.6)]"
      : "from-emerald-500 via-teal-400 to-cyan-300 shadow-[0_0_14px_-2px_rgba(16,185,129,0.6)]";

  const latencyMap = enforcement?.latencyMs ?? {};
  const endToEndTotalMs =
    typeof latencyMap.total_ms === "number"
      ? latencyMap.total_ms + (extractionLatencyMs ?? 0)
      : extractionLatencyMs ?? null;

  const pipelineStages: PipelineStage[] = [
    {
      id: "extract",
      label: sourceType === "VOICE" ? "Saaras v4" : "Document AI",
      ms: extractionLatencyMs ?? null,
      state: "done",
      icon: sourceType === "VOICE" ? Mic : ScanText,
      extra:
        active.minConfidence !== undefined
          ? tFormat(t.ocrConfLabel, { pct: Math.round(active.minConfidence * 100) })
          : null,
    },
    {
      id: "prism",
      label: "Prism",
      ms: typeof latencyMap.prism_ms === "number" ? latencyMap.prism_ms : null,
      state: typeof latencyMap.prism_ms === "number" ? "done" : "idle",
      icon: ShieldCheck,
    },
    {
      id: "chat",
      label: "105B",
      ms: typeof latencyMap.chat_ms === "number" ? latencyMap.chat_ms : null,
      state: typeof latencyMap.chat_ms === "number" ? "done" : "idle",
      icon: Brain,
    },
    {
      id: "tts",
      label: "Bulbul v4",
      ms: typeof latencyMap.tts_ms === "number" ? latencyMap.tts_ms : null,
      state: typeof latencyMap.tts_ms === "number" ? "done" : "idle",
      icon: Volume2,
    },
  ];

  return (
    <section
      key={active.receivedAt}
      className={`${cardSurfaceClass} animate-enter space-y-4 rounded-2xl p-5`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 ${
              quoteAccent === "rose"
                ? "bg-rose-500/15 text-rose-300 ring-rose-400/35"
                : quoteAccent === "amber"
                ? "bg-amber-500/15 text-amber-300 ring-amber-400/35"
                : "bg-emerald-500/15 text-emerald-300 ring-emerald-400/35"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <h2 className="indic-text text-sm font-bold tracking-wide text-white">
            {t.activeEnforcementTitle}
          </h2>
          <span className="indic-text rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
            {sourceType === "VOICE" ? t.sourceVoice : t.sourceReceipt}
          </span>
          {active.isDemo && (
            <span className="indic-text rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              {t.judgeDemoBadge}
            </span>
          )}
        </div>

        <div className="inline-flex flex-wrap items-baseline gap-1.5">
          <span className="text-xs font-medium text-slate-400">
            {expense.merchant || t.unknownMerchant}
          </span>
          <span className="text-slate-600">•</span>
          <span className="tabular-nums text-base font-extrabold tracking-tight text-white">
            {formatInr(expense.amountInr)}
          </span>
        </div>
      </div>

      {/* 5-Model Sarvam Pipeline Strip */}
      <PipelineStepper
        stages={pipelineStages}
        totalLabel={t.latencyTotal}
        totalMs={endToEndTotalMs}
        isLoading={false}
      />

      {/* Voice Transcript & Group-Split Highlight */}
      {(transcript || splitCount !== null) && (
        <div className="flex flex-wrap items-center gap-2">
          {transcript && (
            <div className="indic-text inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border border-cyan-400/25 bg-cyan-500/[0.09] px-3 py-1.5 text-xs text-cyan-50">
              <span className="shrink-0 font-semibold text-cyan-300">Saaras v4:</span>
              <span>&ldquo;{transcript}&rdquo;</span>
            </div>
          )}
          {splitCount !== null && (
            <span className="indic-text inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
              <Users className="h-3.5 w-3.5 shrink-0" />
              {tFormat(t.groupSplitDetected, { count: splitCount })}
            </span>
          )}
        </div>
      )}

      {/* Dramatic Native-script Roast Quote Highlight + Custom Bulbul v4 Waveform Player */}
      {enforcement ? (
        <div
          className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br p-4 pl-5 ${quoteWash}`}
        >
          <span
            aria-hidden="true"
            className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${quoteAccentBar}`}
          />
          <div className="flex items-start gap-3">
            <MessageSquareQuote
              className={`mt-1 h-5 w-5 shrink-0 ${
                quoteAccent === "rose"
                  ? "text-rose-400"
                  : quoteAccent === "amber"
                  ? "text-amber-400"
                  : "text-emerald-400"
              }`}
            />
            <p className="indic-text text-base font-semibold tracking-tight text-white sm:text-lg">
              {sanitizeRoastText(enforcement.roastText)}
            </p>
          </div>

          {audioSrc && (
            <WaveformPlayer
              t={t}
              audioSrc={audioSrc}
              accent={quoteAccent}
              receivedAt={active.receivedAt}
            />
          )}
        </div>
      ) : (
        <div className="indic-text flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>{warning || t.enforcementUnavailable}</span>
        </div>
      )}

      {/* Sarvam Prism Classification & Regret Score (0-5) Meter */}
      {(category || regretScore !== null) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
            <p className="indic-text text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.prismClassification}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {category && (
                <span
                  className={`indic-text inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${categoryClasses}`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  {getCategoryLabel(category, t)}
                </span>
              )}
              {confidencePct !== null && (
                <span className="indic-text tabular-nums rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs font-semibold text-slate-200">
                  {tFormat(t.confidenceLabel, { pct: confidencePct })}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider">
              <span className="indic-text text-slate-400">{t.regretScore}</span>
              <span className="tabular-nums font-mono text-sm font-bold text-white">
                {regretScore !== null ? `${regretScore.toFixed(2)} / 5` : "—"}
              </span>
            </div>
            <div className="relative mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08] ring-1 ring-white/[0.06]">
              <div
                className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out ${regretColor}`}
                style={{ width: `${regretPct}%` }}
              />
            </div>
            <div className="tabular-nums mt-1.5 flex justify-between font-mono text-[10px] text-slate-500">
              <span>0</span>
              <span>1</span>
              <span>2</span>
              <span>3</span>
              <span>4</span>
              <span>5</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
