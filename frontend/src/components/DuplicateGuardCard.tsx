import { useState } from "react";
import { Check, Copy, ShieldBan, X } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import type { DuplicateReceiptInfo } from "../types/api";
import { copyTextToClipboard } from "../utils/audio";

interface DuplicateGuardCardProps {
  t: TranslationKeys;
  duplicate: DuplicateReceiptInfo;
  onDismiss: () => void;
}

export function DuplicateGuardCard({ t, duplicate, onDismiss }: DuplicateGuardCardProps) {
  const [copied, setCopied] = useState(false);

  const shortHash = duplicate.imageSha256
    ? `${duplicate.imageSha256.slice(0, 16)}…${duplicate.imageSha256.slice(-6)}`
    : t.unavailable;

  const handleCopyHash = async () => {
    if (!duplicate.imageSha256) return;
    const ok = await copyTextToClipboard(duplicate.imageSha256);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div
      role="alert"
      className="animate-enter rounded-xl border border-[#B45309]/45 bg-[#FEF3C7] px-4 py-4 shadow-[0_1px_2px_rgba(20,20,19,0.06)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#B45309] bg-white text-[#B45309]"
          >
            <ShieldBan className="h-4 w-4" />
          </span>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-semibold tracking-tight text-[#141413]">
                {t.duplicateTitle}
              </h2>
              <span className="indic-text font-tabular-mono rounded-full border border-[#B91C1C]/40 bg-[#FEE2E2] px-2.5 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                {t.duplicateConflictBadge}
              </span>
            </div>
            <p className="indic-text text-xs font-medium text-[#92400E]">
              {t.duplicateDefaultMessage} {t.duplicateZeroQuota}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="font-tabular-mono inline-flex items-center gap-1.5 rounded-md border border-[#141413]/14 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#141413]">
                <span className="text-[#57534E]">SHA-256:</span> {shortHash}
                {duplicate.imageSha256 && (
                  <button
                    type="button"
                    onClick={handleCopyHash}
                    className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded p-1 text-[#57534E] transition hover:bg-[#F0ECE3] hover:text-[#141413]"
                    title={t.copyHashTitle}
                    aria-label={t.copyHashTitle}
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-[#0F5132]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </span>
              {duplicate.existingExpenseId !== undefined && (
                <span className="indic-text font-tabular-mono rounded-md border border-[#141413]/14 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#44403C]">
                  {t.existingEntryLabel}: #{duplicate.existingExpenseId}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md p-1.5 text-[#92400E] transition hover:bg-[#B45309]/15"
          aria-label={t.dismissAria}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
