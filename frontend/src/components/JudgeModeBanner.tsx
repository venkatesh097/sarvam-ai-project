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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2.5">
            <Sparkles className="mt-1 h-4 w-4 shrink-0 text-[var(--green-ink)]" aria-hidden="true" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
                  {t.judgeModeTitle}
                </h2>
                <span className="indic-text rounded-full border border-[var(--green-border)] bg-[var(--green-wash)] px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--green-ink)]">
                  {t.noMicBadge}
                </span>
              </div>
              <p className="indic-text text-xs text-[var(--ink-muted)]">{t.judgeModeSubtitle}</p>
            </div>
          </div>
        </div>

        {/* Strictly 1 desktop row (lg:grid-cols-4), 2x2 mobile */}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <button
            type="button"
            onClick={onDemoReceipt}
            disabled={isBusy}
            className="indic-text group flex min-h-[52px] min-w-0 items-center gap-2.5 rounded-lg border border-[var(--green-border)] bg-[var(--green-wash)] px-3.5 py-2.5 text-left text-xs font-semibold leading-snug text-[var(--green-ink)] transition-colors duration-150 hover:border-[var(--green)] hover:bg-[var(--green)] hover:text-[var(--green-fg)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px]"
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
            className="indic-text group flex min-h-[52px] min-w-0 items-center gap-2.5 rounded-lg border border-[var(--teal-border)] bg-[var(--teal-wash)] px-3.5 py-2.5 text-left text-xs font-semibold leading-snug text-[var(--teal-ink)] transition-colors duration-150 hover:border-[var(--teal)] hover:bg-[var(--teal)] hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px]"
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
            className="indic-text group flex min-h-[52px] min-w-0 items-center gap-2.5 rounded-lg border border-[var(--brass-border)] bg-[var(--brass-wash)] px-3.5 py-2.5 text-left text-xs font-semibold leading-snug text-[var(--brass-ink)] transition-colors duration-150 hover:border-[var(--brass)] hover:bg-[var(--brass)] hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px]"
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
            className="indic-text group flex min-h-[52px] min-w-0 items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--well)] px-3.5 py-2.5 text-left text-xs font-semibold leading-snug text-[var(--ink)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--well-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px]"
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
        <div className="indic-text animate-enter mt-3 flex items-center gap-2 rounded-lg border border-[var(--brass-border)] bg-[var(--brass-wash)] px-3 py-2 text-xs font-medium text-[var(--brass-ink)]">
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
          <span>{t.wakingUpAi}</span>
        </div>
      )}
    </section>
  );
}
