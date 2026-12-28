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
      className="animate-enter rounded-xl border border-[var(--brass-border)] bg-[var(--brass-wash)] px-4 py-4 shadow-[var(--card-shadow)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--brass-ink)] bg-[var(--card)] text-[var(--brass-ink)]"
          >
            <ShieldBan className="h-4 w-4" />
          </span>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
                {t.duplicateTitle}
              </h2>
              <span className="indic-text font-tabular-mono rounded-full border border-[var(--vermilion-border)] bg-[var(--vermilion-wash)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--vermilion-ink)]">
                {t.duplicateConflictBadge}
              </span>
            </div>
            <p className="indic-text text-xs font-medium text-[var(--brass-ink)]">
              {t.duplicateDefaultMessage} {t.duplicateZeroQuota}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="font-tabular-mono inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]">
                <span className="text-[var(--ink-muted)]">SHA-256:</span> {shortHash}
                {duplicate.imageSha256 && (
                  <button
                    type="button"
                    onClick={handleCopyHash}
                    className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded p-1 text-[var(--ink-muted)] transition hover:bg-[var(--well)] hover:text-[var(--ink)]"
                    title={t.copyHashTitle}
                    aria-label={t.copyHashTitle}
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-[var(--green-ink)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </span>
              {duplicate.existingExpenseId !== undefined && (
                <span className="indic-text font-tabular-mono rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)]">
                  {t.existingEntryLabel}: #{duplicate.existingExpenseId}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md p-1.5 text-[var(--brass-ink)] transition hover:opacity-75"
          aria-label={t.dismissAria}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
