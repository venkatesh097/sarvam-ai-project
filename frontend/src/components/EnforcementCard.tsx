import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Brain,
  Check,
  Clock3,
  Copy,
  Loader2,
  MessageSquareQuote,
  Mic,
  ScanText,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
} from "lucide-react";
import { tFormat, type TranslationKeys } from "../i18n/translations";
import type { ActiveEnforcementView, ExpenseSourceType } from "../types/api";
import {
  copyTextToClipboard,
  extractSplitCount,
  formatInr,
  formatLatency,
  sanitizeRoastText,
} from "../utils/audio";
import { WaveformPlayer } from "./WaveformPlayer";

interface EnforcementCardProps {
  t: TranslationKeys;
  active: ActiveEnforcementView | null;
  loadingSource?: ExpenseSourceType | null;
  isOverBudget?: boolean;
  budgetRatio?: number;
}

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
  pipelineTitle,
  totalLabel,
  totalMs,
  isLoading,
}: {
  stages: PipelineStage[];
  pipelineTitle: string;
  totalLabel: string;
  totalMs: number | null;
  isLoading: boolean;
}) {
  return (
    <div className="ledger-well rounded-lg p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
        <span className="indic-text inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#57534E]">
          <Clock3 className="h-3.5 w-3.5 shrink-0 text-[#0F5132]" />
          {pipelineTitle}
        </span>
        {totalMs !== null && !isLoading && (
          <span className="indic-text font-tabular-mono rounded-full border border-[#0F5132]/30 bg-[#E8F3ED] px-2.5 py-0.5 text-[10px] font-semibold text-[#0F5132]">
            {totalLabel}: {formatLatency(totalMs)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-nowrap sm:items-center sm:gap-1.5">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isDone = stage.state === "done";
          const isRunning = stage.state === "running";

          return (
            <div key={stage.id} className="flex min-w-0 flex-1 items-center gap-1.5">
              <div
                className={`relative flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-md border px-2.5 py-2 transition-colors duration-200 ${
                  isDone
                    ? "border-[#0F5132]/30 bg-[#E8F3ED]"
                    : isRunning
                    ? "border-[#0E7490]/35 bg-[#E6F4F7]"
                    : "border-[#141413]/12 bg-white"
                }`}
              >
                {isRunning && (
                  <div
                    aria-hidden="true"
                    className="pipeline-shimmer pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
                  />
                )}
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                    isDone
                      ? "bg-[#0F5132] text-white"
                      : isRunning
                      ? "text-[#0E7490]"
                      : "text-[#57534E]"
                  }`}
                >
                  {isRunning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isDone ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-bold leading-tight text-[#141413]">
                    {stage.label}
                  </p>
                  <p className="font-tabular-mono truncate text-[10px] leading-tight text-[#57534E]">
                    {isRunning ? "…" : stage.ms !== null ? formatLatency(stage.ms) : "—"}
                    {stage.extra ? ` · ${stage.extra}` : ""}
                  </p>
                </div>
              </div>

              {idx < stages.length - 1 && (
                <ArrowRight
                  className={`hidden h-3.5 w-3.5 shrink-0 sm:block ${
                    isDone ? "text-[#0F5132]" : "text-[#141413]/25"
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

export function EnforcementCard({
  t,
  active,
  loadingSource = null,
  isOverBudget = false,
  budgetRatio = 0,
}: EnforcementCardProps) {
  const [copiedRoast, setCopiedRoast] = useState(false);

  const audioSrc = useMemo(() => {
    const b64 = active?.enforcement?.audioBase64;
    if (!b64) return null;
    return `data:audio/wav;base64,${b64}`;
  }, [active]);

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
      <section className="ledger-card flex h-full min-h-[290px] flex-col justify-between rounded-xl p-5">
        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
          <span
            className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
              isRunning
                ? "border-[#0E7490]/40 bg-[#E6F4F7] text-[#0E7490]"
                : "border-[#141413]/14 bg-[#F6F3EC] text-[#57534E]"
            }`}
          >
            {isRunning ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Volume2 className="h-5 w-5" />
            )}
          </span>
          <h2 className="font-display mt-4 text-base font-semibold text-[#141413]">
            {t.emptyEnforcementTitle}
          </h2>
          <p className="indic-text mt-1.5 max-w-md text-xs text-[#57534E]">
            {t.emptyEnforcementHint}
          </p>
        </div>

        <PipelineStepper
          stages={idleStages}
          pipelineTitle={t.pipelineTitle}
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
      ? "ledger-card ledger-card-danger"
      : quoteAccent === "amber"
      ? "ledger-card ledger-card-caution"
      : "ledger-card ledger-card-safe";

  const quoteBorderTint =
    quoteAccent === "rose"
      ? "border-[#B91C1C]/30 bg-white"
      : quoteAccent === "amber"
      ? "border-[#B45309]/35 bg-white"
      : "border-[#0F5132]/28 bg-white";

  const categoryClasses = isEssential
    ? "border-[#0F5132]/30 bg-[#E8F3ED] text-[#0F5132]"
    : isImpulse
    ? "border-[#B91C1C]/35 bg-[#FEE2E2] text-[#B91C1C]"
    : "border-[#B45309]/35 bg-[#FEF3C7] text-[#92400E]";

  const regretColor =
    regretScore !== null && regretScore >= 3.5
      ? "bg-[#B91C1C]"
      : regretScore !== null && regretScore >= 2.2
      ? "bg-[#B45309]"
      : "bg-[#0F5132]";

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
      role="status"
      aria-live="polite"
      className={`${cardSurfaceClass} animate-enter space-y-4 rounded-xl p-5`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#141413]/12 pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles
            className={`h-4 w-4 shrink-0 ${
              quoteAccent === "rose"
                ? "text-[#B91C1C]"
                : quoteAccent === "amber"
                ? "text-[#B45309]"
                : "text-[#0F5132]"
            }`}
            aria-hidden="true"
          />
          <h2 className="font-display text-base font-semibold tracking-tight text-[#141413]">
            {t.activeEnforcementTitle}
          </h2>
          <span className="indic-text rounded-full border border-[#141413]/14 bg-[#F0ECE3] px-2 py-0.5 text-[10px] font-semibold text-[#44403C]">
            {sourceType === "VOICE" ? t.sourceVoice : t.sourceReceipt}
          </span>
          {active.isDemo && (
            <span className="indic-text rounded-full border border-[#0F5132]/30 bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold text-[#0F5132]">
              {t.judgeDemoBadge}
            </span>
          )}
        </div>

        <div className="inline-flex flex-wrap items-baseline gap-1.5">
          <span className="text-xs font-medium text-[#57534E]">
            {expense.merchant || t.unknownMerchant}
          </span>
          <span className="text-[#141413]/25">·</span>
          <span className="font-tabular-mono text-base font-bold tracking-tight text-[#141413]">
            {formatInr(expense.amountInr)}
          </span>
        </div>
      </div>

      {/* 4-Stage Pipeline Stepper */}
      <PipelineStepper
        stages={pipelineStages}
        pipelineTitle={t.pipelineTitle}
        totalLabel={t.latencyTotal}
        totalMs={endToEndTotalMs}
        isLoading={false}
      />

      {/* Voice Transcript & Group-Split Highlight */}
      {(transcript || splitCount !== null) && (
        <div className="flex flex-wrap items-center gap-2">
          {transcript && (
            <div className="indic-text inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-lg border border-[#0E7490]/30 bg-[#E6F4F7] px-3 py-1.5 text-xs text-[#141413]">
              <span className="shrink-0 font-semibold text-[#0E7490]">Saaras v4:</span>
              <span>&ldquo;{transcript}&rdquo;</span>
            </div>
          )}
          {splitCount !== null && (
            <span className="indic-text inline-flex items-center gap-1.5 rounded-lg border border-[#0F5132]/30 bg-[#E8F3ED] px-3 py-1.5 text-xs font-semibold text-[#0F5132]">
              <Users className="h-3.5 w-3.5 shrink-0" />
              {tFormat(t.groupSplitDetected, { count: splitCount })}
            </span>
          )}
        </div>
      )}

      {/* Editorial Native-Script Quote + 32-Bar Bulbul v4 Waveform Player */}
      {enforcement ? (
        <div className={`rounded-xl border p-4 sm:p-5 ${quoteBorderTint}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
            <div className="flex min-w-0 items-start gap-3">
              <MessageSquareQuote
                className={`mt-1 h-5 w-5 shrink-0 ${
                  quoteAccent === "rose"
                    ? "text-[#B91C1C]"
                    : quoteAccent === "amber"
                    ? "text-[#B45309]"
                    : "text-[#0F5132]"
                }`}
              />
              <p className="indic-text text-lg font-semibold leading-[1.72] tracking-tight text-[#141413] sm:text-[1.25rem]">
                {sanitizeRoastText(enforcement.roastText)}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                const ok = await copyTextToClipboard(sanitizeRoastText(enforcement.roastText));
                if (ok) {
                  setCopiedRoast(true);
                  window.setTimeout(() => setCopiedRoast(false), 2000);
                }
              }}
              className="indic-text inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-[#141413]/14 bg-[#F6F3EC] px-3 py-1.5 text-[11px] font-semibold text-[#141413] transition-colors hover:border-[#0F5132]/45 hover:bg-[#E8F3ED] hover:text-[#0F5132] active:scale-[0.98]"
            >
              {copiedRoast ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#0F5132]" />
                  {t.copied}
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 shrink-0" />
                  {t.copyRoastBtn}
                </>
              )}
            </button>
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
        <div className="indic-text flex items-start gap-2.5 rounded-lg border border-[#B45309]/40 bg-[#FEF3C7] p-3 text-xs font-medium text-[#92400E]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
          <span>{warning || t.enforcementUnavailable}</span>
        </div>
      )}

      {/* Sarvam Prism Classification & Regret Score */}
      {(category || regretScore !== null) && (
        <div className="grid grid-cols-1 gap-4 border-t border-[#141413]/12 pt-4 sm:grid-cols-2 sm:divide-x sm:divide-[#141413]/12">
          <div className="sm:pr-4">
            <p className="indic-text text-[11px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
              {t.prismClassification}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {category && (
                <span
                  className={`indic-text inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${categoryClasses}`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  {getCategoryLabel(category, t)}
                </span>
              )}
              {confidencePct !== null && (
                <span className="indic-text font-tabular-mono rounded-full border border-[#141413]/12 bg-[#F0ECE3] px-3 py-1 text-xs font-semibold text-[#141413]">
                  {tFormat(t.confidenceLabel, { pct: confidencePct })}
                </span>
              )}
            </div>
          </div>

          <div className="sm:pl-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="indic-text text-[11px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                {t.regretScore}
              </span>
              <span className="font-tabular-mono text-base font-bold text-[#141413]">
                {regretScore !== null ? `${regretScore.toFixed(2)} / 5` : "—"}
              </span>
            </div>
            <div className="ledger-well relative mt-2.5 h-3 w-full overflow-hidden rounded-full">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${regretColor}`}
                style={{ width: `${regretPct}%` }}
              />
            </div>
            <div className="font-tabular-mono mt-1.5 flex justify-between text-[10px] font-medium text-[#57534E]">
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
