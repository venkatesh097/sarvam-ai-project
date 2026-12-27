import { Loader2, Mic, ReceiptText, RotateCcw, ShieldAlert, Sparkles } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";

export type DemoAction = "receipt" | "voice" | "duplicate" | "reset";

interface JudgeModeBannerProps {
  t: TranslationKeys;
  activeAction: DemoAction | null;
  slowRequestNotice: boolean;
  onDemoReceipt: () => void;
  onDemoVoice: () => void;
  onDemoDuplicate: () => void;
  onDemoReset: () => void;
  disabled: boolean;
}

export function JudgeModeBanner({
  t,
  activeAction,
  slowRequestNotice,
  onDemoReceipt,
  onDemoVoice,
  onDemoDuplicate,
  onDemoReset,
  disabled,
}: JudgeModeBannerProps) {
  const isBusy = activeAction !== null || disabled;

  return (
    <section className="glass-card rounded-2xl border-emerald-400/15 px-4 py-4 sm:px-5">
      <div className="space-y-3.5">
        {/* Header row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-cyan-500/20 text-emerald-300 ring-1 ring-emerald-400/30 shadow-[0_0_24px_-8px_rgba(16,185,129,0.75)]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="indic-text text-sm font-semibold tracking-tight text-white">
                  {t.judgeModeTitle}
                </h2>
                <span className="indic-text rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-300">
                  {t.noMicBadge}
                </span>
              </div>
              <p className="indic-text text-xs text-slate-400">{t.judgeModeSubtitle}</p>
            </div>
          </div>
        </div>

        {/* Single-row 4-column toolbar on desktop (lg+), clean 2x2 grid on mobile */}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <button
            type="button"
            onClick={onDemoReceipt}
            disabled={isBusy}
            className="indic-text group inline-flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/[0.12] px-3 py-2 text-center text-xs font-semibold leading-snug text-emerald-100 shadow-[inset_0_1px_0_rgba(110,231,183,0.18),0_10px_26px_-16px_rgba(16,185,129,0.65)] transition-all duration-200 hover:border-emerald-300/50 hover:bg-emerald-500/[0.2] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px] lg:whitespace-nowrap"
          >
            {activeAction === "receipt" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-300" />
            ) : (
              <ReceiptText className="h-4 w-4 shrink-0 text-emerald-300 transition-transform duration-200 group-hover:scale-110" />
            )}
            <span>{t.demoReceipt}</span>
          </button>

          <button
            type="button"
            onClick={onDemoVoice}
            disabled={isBusy}
            className="indic-text group inline-flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/[0.11] px-3 py-2 text-center text-xs font-semibold leading-snug text-cyan-100 shadow-[inset_0_1px_0_rgba(103,232,249,0.18),0_10px_26px_-16px_rgba(6,182,212,0.65)] transition-all duration-200 hover:border-cyan-300/50 hover:bg-cyan-500/[0.2] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px] lg:whitespace-nowrap"
          >
            {activeAction === "voice" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-300" />
            ) : (
              <Mic className="h-4 w-4 shrink-0 text-cyan-300 transition-transform duration-200 group-hover:scale-110" />
            )}
            <span>{t.demoVoice}</span>
          </button>

          <button
            type="button"
            onClick={onDemoDuplicate}
            disabled={isBusy}
            className="indic-text group inline-flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/[0.06] px-3 py-2 text-center text-xs font-semibold leading-snug text-amber-200 transition-all duration-200 hover:border-amber-300/60 hover:bg-amber-500/[0.14] hover:text-amber-100 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px] lg:whitespace-nowrap"
          >
            {activeAction === "duplicate" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-300" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300 transition-transform duration-200 group-hover:scale-110" />
            )}
            <span>{t.testDuplicate}</span>
          </button>

          <button
            type="button"
            onClick={onDemoReset}
            disabled={isBusy}
            className="indic-text group inline-flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-center text-xs font-medium leading-snug text-slate-300 transition-all duration-200 hover:border-white/20 hover:bg-white/[0.07] hover:text-white active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px] lg:whitespace-nowrap"
          >
            {activeAction === "reset" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-300" />
            ) : (
              <RotateCcw className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-hover:-rotate-45 group-hover:text-white" />
            )}
            <span>{t.resetDemo}</span>
          </button>
        </div>
      </div>

      {slowRequestNotice && (
        <div className="indic-text animate-enter mt-3 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-300" />
          <span>{t.wakingUpAi}</span>
        </div>
      )}
    </section>
  );
}
