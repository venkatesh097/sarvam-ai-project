import { useState } from "react";
import { Check, Copy, ShieldBan, X } from "lucide-react";
import type { DuplicateReceiptInfo } from "../types/api";

interface DuplicateGuardCardProps {
  duplicate: DuplicateReceiptInfo;
  onDismiss: () => void;
}

export function DuplicateGuardCard({ duplicate, onDismiss }: DuplicateGuardCardProps) {
  const [copied, setCopied] = useState(false);

  const shortHash = duplicate.imageSha256
    ? `${duplicate.imageSha256.slice(0, 16)}…${duplicate.imageSha256.slice(-6)}`
    : "unavailable";

  const handleCopyHash = async () => {
    if (!duplicate.imageSha256) return;
    try {
      await navigator.clipboard.writeText(duplicate.imageSha256);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="alert"
      className="rounded-2xl border border-amber-500/45 bg-gradient-to-r from-amber-950/60 via-slate-900/90 to-rose-950/45 px-4 py-3.5 shadow-lg shadow-amber-950/30"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40">
            <ShieldBan className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-amber-200">
                Duplicate Receipt Blocked by SHA-256
              </h3>
              <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-200 ring-1 ring-rose-500/35">
                HTTP 409 Conflict
              </span>
            </div>
            <p className="text-xs text-slate-200/90">
              {duplicate.message} Zero Document AI quota or latency was wasted.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] text-amber-200 ring-1 ring-slate-700/80">
                SHA-256: {shortHash}
                {duplicate.imageSha256 && (
                  <button
                    type="button"
                    onClick={handleCopyHash}
                    className="ml-0.5 text-slate-400 transition hover:text-white"
                    title="Copy full SHA-256 hash"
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
                <span className="rounded-lg bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] text-slate-300 ring-1 ring-slate-700/80">
                  existingExpenseId: #{duplicate.existingExpenseId}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          aria-label="Dismiss duplicate alert"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
