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
    <section
      id="judge-mode-section"
      tabIndex={-1}
      className="ledger-card scroll-mt-4 rounded-xl p-4 outline-none sm:px-5 sm:py-4"
    >
      <div className="space-y-3.5">
        {/* Compact Deck Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2.5">
            <Sparkles className="mt-1 h-4 w-4 shrink-0 text-[#0F5132]" aria-hidden="true" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold tracking-tight text-[#141413]">
                  {t.judgeModeTitle}
                </h2>
                <span className="indic-text rounded-full border border-[#0F5132]/25 bg-[#E8F3ED] px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#0F5132]">
                  {t.noMicBadge}
                </span>
              </div>
              <p className="indic-text text-xs text-[#57534E]">{t.judgeModeSubtitle}</p>
            </div>
          </div>
        </div>

        {/* 4-button Judge Mode row — strictly 1 desktop row (lg:grid-cols-4), 2x2 mobile */}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <button
            type="button"
            onClick={onDemoReceipt}
            disabled={isBusy}
            className="indic-text group flex min-h-[52px] min-w-0 items-center gap-2.5 rounded-lg border border-[#0F5132]/35 bg-[#E8F3ED] px-3.5 py-2.5 text-left text-xs font-semibold leading-snug text-[#0F5132] transition-colors duration-150 hover:border-[#0F5132] hover:bg-[#0F5132] hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px]"
          >
            {activeAction === "receipt" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <ReceiptText className="h-4 w-4 shrink-0" />
            )}
            <span className="min-w-0 flex-1">{t.demoReceipt}</span>
          </button>

          <button
            type="button"
            onClick={onDemoVoice}
            disabled={isBusy}
            className="indic-text group flex min-h-[52px] min-w-0 items-center gap-2.5 rounded-lg border border-[#0E7490]/35 bg-[#E6F4F7] px-3.5 py-2.5 text-left text-xs font-semibold leading-snug text-[#0E7490] transition-colors duration-150 hover:border-[#0E7490] hover:bg-[#0E7490] hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px]"
          >
            {activeAction === "voice" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <Mic className="h-4 w-4 shrink-0" />
            )}
            <span className="min-w-0 flex-1">{t.demoVoice}</span>
          </button>

          <button
            type="button"
            onClick={onDemoDuplicate}
            disabled={isBusy}
            className="indic-text group flex min-h-[52px] min-w-0 items-center gap-2.5 rounded-lg border border-[#B45309]/40 bg-[#FEF3C7] px-3.5 py-2.5 text-left text-xs font-semibold leading-snug text-[#92400E] transition-colors duration-150 hover:border-[#B45309] hover:bg-[#B45309] hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px]"
          >
            {activeAction === "duplicate" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0" />
            )}
            <span className="min-w-0 flex-1">{t.testDuplicate}</span>
          </button>

          <button
            type="button"
            onClick={onDemoReset}
            disabled={isBusy}
            className="indic-text group flex min-h-[52px] min-w-0 items-center gap-2.5 rounded-lg border border-[#141413]/18 bg-[#F6F3EC] px-3.5 py-2.5 text-left text-xs font-semibold leading-snug text-[#141413] transition-colors duration-150 hover:border-[#141413]/40 hover:bg-[#F0ECE3] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px]"
          >
            {activeAction === "reset" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <RotateCcw className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-rotate-45" />
            )}
            <span className="min-w-0 flex-1">{t.resetDemo}</span>
          </button>
        </div>
      </div>

      {slowRequestNotice && (
        <div className="indic-text animate-enter mt-3 flex items-center gap-2 rounded-lg border border-[#B45309]/35 bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]">
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#B45309]" />
          <span>{t.wakingUpAi}</span>
        </div>
      )}
    </section>
  );
}
