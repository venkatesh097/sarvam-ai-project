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
      className="animate-enter rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-950/60 via-[#10141f]/90 to-rose-950/45 px-4 py-4 shadow-[0_22px_50px_-26px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(253,230,138,0.18)] backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40 shadow-[0_0_24px_-6px_rgba(245,158,11,0.65)]">
            <ShieldBan className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="indic-text text-sm font-bold tracking-tight text-amber-100">
                {t.duplicateTitle}
              </h2>
              <span className="indic-text tabular-nums rounded-full border border-rose-400/35 bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-rose-200">
                {t.duplicateConflictBadge}
              </span>
            </div>
            <p className="indic-text text-xs text-slate-200/90">
              {t.duplicateDefaultMessage} {t.duplicateZeroQuota}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="tabular-nums inline-flex items-center gap-2 rounded-lg border border-white/10 bg-black/45 px-2.5 py-1 font-mono text-[11px] text-amber-200">
                SHA-256: {shortHash}
                {duplicate.imageSha256 && (
                  <button
                    type="button"
                    onClick={handleCopyHash}
                    className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                    title={t.copyHashTitle}
                    aria-label={t.copyHashTitle}
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </span>
              {duplicate.existingExpenseId !== undefined && (
                <span className="indic-text tabular-nums rounded-lg border border-white/10 bg-black/45 px-2.5 py-1 font-mono text-[11px] text-slate-300">
                  {t.existingEntryLabel}: #{duplicate.existingExpenseId}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
          aria-label={t.dismissAria}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
