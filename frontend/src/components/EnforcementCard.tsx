import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Clock3,
  MessageSquareQuote,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { ActiveEnforcementView } from "../types/api";
import { extractSplitCount, formatInr, formatLatency } from "../utils/audio";

interface EnforcementCardProps {
  active: ActiveEnforcementView | null;
}

const LATENCY_LABELS: Record<string, string> = {
  prism_ms: "Prism",
  chat_ms: "105B",
  tts_ms: "Bulbul v4",
  total_ms: "Total",
};

export function EnforcementCard({ active }: EnforcementCardProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const audioSrc = useMemo(() => {
    const b64 = active?.enforcement?.audioBase64;
    if (!b64) return null;
    return `data:audio/wav;base64,${b64}`;
  }, [active]);

  useEffect(() => {
    setAutoplayBlocked(false);
    const el = audioRef.current;
    if (!el || !audioSrc) return;

    el.load();
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        setAutoplayBlocked(true);
      });
    }
  }, [audioSrc, active?.receivedAt]);

  const handlePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = 0;
    setAutoplayBlocked(false);
    void el.play().catch(() => setAutoplayBlocked(true));
  };

  if (!active) {
    return (
      <section className="glass-card flex min-h-[260px] flex-col items-center justify-center rounded-2xl p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800/80 text-slate-400 ring-1 ring-slate-700">
          <Volume2 className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-sm font-bold text-slate-200">
          Active Enforcement &amp; Voice Roast
        </h2>
        <p className="mt-1 max-w-sm text-xs text-slate-400">
          Click <span className="font-semibold text-emerald-300">Demo Receipt</span> or{" "}
          <span className="font-semibold text-sky-300">Demo Hinglish Voice</span> above, or upload your own bill to hear Sarvam Bulbul v4 call out your spend in native script.
        </p>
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
  const categoryClasses = isEssential
    ? "bg-emerald-500/15 text-emerald-200 ring-emerald-500/35"
    : isImpulse
    ? "bg-rose-500/15 text-rose-200 ring-rose-500/40"
    : "bg-amber-500/15 text-amber-200 ring-amber-500/35";

  const regretColor =
    regretScore !== null && regretScore >= 3.5
      ? "from-amber-400 to-rose-500"
      : regretScore !== null && regretScore >= 2.2
      ? "from-emerald-400 to-amber-400"
      : "from-emerald-500 to-teal-300";

  const stageLatencies = enforcement?.latencyMs
    ? Object.entries(enforcement.latencyMs)
    : [];

  return (
    <section
      className={`glass-card rounded-2xl p-5 ${
        isImpulse
          ? "border-rose-500/30"
          : isEssential
          ? "border-emerald-500/30"
          : "border-slate-700/70"
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles className={`h-4 w-4 ${isImpulse ? "text-rose-400" : "text-emerald-400"}`} />
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            Active Enforcement
          </h2>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-300 ring-1 ring-slate-700">
            {sourceType}
          </span>
          {active.isDemo && (
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
              Judge Demo
            </span>
          )}
        </div>

        <span className="text-sm font-extrabold text-white">
          {expense.merchant || "Unknown Merchant"} • {formatInr(expense.amountInr)}
        </span>
      </div>

      {/* Voice Transcript & Group-Split Highlight */}
      {(transcript || splitCount !== null) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {transcript && (
            <div className="indic-text inline-flex max-w-full items-center gap-2 rounded-xl bg-sky-500/10 px-3 py-1.5 text-xs text-sky-100 ring-1 ring-sky-500/30">
              <span className="shrink-0 font-semibold uppercase tracking-wide text-sky-300">
                Saaras v4:
              </span>
              <span className="truncate">&ldquo;{transcript}&rdquo;</span>
            </div>
          )}
          {splitCount !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-500/35">
              <Users className="h-3.5 w-3.5" />
              Group Split Detected · 1/{splitCount} Your Share
            </span>
          )}
        </div>
      )}

      {/* Native-script Roast Quote Card */}
      {enforcement ? (
        <div className="mt-4 rounded-2xl border border-slate-700/70 bg-slate-950/75 p-4">
          <div className="flex items-start gap-2.5">
            <MessageSquareQuote
              className={`mt-1 h-5 w-5 shrink-0 ${isImpulse ? "text-rose-400" : "text-emerald-400"}`}
            />
            <p className="indic-text text-base font-medium text-white sm:text-lg">
              {enforcement.roastText}
            </p>
          </div>

          {/* Bulbul v4 Audio Player */}
          {audioSrc && (
            <div className="mt-4 flex flex-col gap-2.5 rounded-xl bg-slate-900/90 p-3 ring-1 ring-slate-800 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handlePlay}
                className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  isImpulse
                    ? "bg-rose-500 text-white hover:bg-rose-400"
                    : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                }`}
              >
                {autoplayBlocked ? <Play className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />}
                {autoplayBlocked ? "Play Roast" : "Replay"}
              </button>

              <audio ref={audioRef} controls src={audioSrc} className="h-9 w-full flex-1" />

              {autoplayBlocked && (
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-amber-300">
                  <VolumeX className="h-3.5 w-3.5" />
                  Tap Play (browser blocked autoplay)
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>
            {warning || "Expense saved, but AI enforcement roast is unavailable for this entry."}
          </span>
        </div>
      )}

      {/* Sarvam Prism Intelligence */}
      {(category || regretScore !== null) && (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-900/75 p-3 ring-1 ring-slate-800">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Sarvam Prism Classification
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {category && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ring-1 ${categoryClasses}`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {category}
                </span>
              )}
              {confidencePct !== null && (
                <span className="text-xs font-semibold text-slate-300">
                  {confidencePct}% confidence
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-slate-900/75 p-3 ring-1 ring-slate-800">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider">
              <span className="text-slate-400">Regret Score</span>
              <span className="text-white">
                {regretScore !== null ? `${regretScore.toFixed(2)} / 5` : "—"}
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ${regretColor}`}
                style={{ width: `${regretPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Stage Latency Chips */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
          <Clock3 className="h-3.5 w-3.5" />
          Latency:
        </span>
        <span className="rounded-lg bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] text-slate-300 ring-1 ring-slate-700/80">
          {sourceType === "RECEIPT" ? "Doc AI" : "STT+Extract"}: {formatLatency(extractionLatencyMs)}
        </span>
        {active.minConfidence !== undefined && (
          <span className="rounded-lg bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] text-emerald-300 ring-1 ring-slate-700/80">
            OCR conf: {Math.round(active.minConfidence * 100)}%
          </span>
        )}
        {stageLatencies.map(([key, val]) => (
          <span
            key={key}
            className="rounded-lg bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] text-slate-300 ring-1 ring-slate-700/80"
          >
            {LATENCY_LABELS[key] ?? key}: {formatLatency(val)}
          </span>
        ))}
      </div>
    </section>
  );
}
