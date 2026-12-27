import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  Mic,
  ReceiptText,
  Users,
} from "lucide-react";
import { tFormat, type TranslationKeys } from "../i18n/translations";
import type { ExpenseResponse } from "../types/api";
import {
  buildWhatsAppSplitMessage,
  copyTextToClipboard,
  extractSplitCount,
  formatInr,
  sanitizeRoastText,
} from "../utils/audio";

interface ExpenseFeedProps {
  t: TranslationKeys;
  expenses: ExpenseResponse[];
  loading: boolean;
  onSplitExpense: (id: number, splitCount: number) => Promise<boolean>;
}

const SPLIT_COUNTS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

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

export function ExpenseFeed({ t, expenses, loading, onSplitExpense }: ExpenseFeedProps) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [splittingId, setSplittingId] = useState<number | null>(null);
  const [selectedCount, setSelectedCount] = useState<number>(2);
  const [savingSplitId, setSavingSplitId] = useState<number | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  const handleConfirmSplit = async (expenseId: number) => {
    setSavingSplitId(expenseId);
    try {
      const ok = await onSplitExpense(expenseId, selectedCount);
      if (ok) {
        setSplittingId(null);
      }
    } finally {
      setSavingSplitId(null);
    }
  };

  const handleCopyWhatsApp = async (
    expense: ExpenseResponse,
    count: number,
    target: "badge" | "drawer"
  ) => {
    const key = `${expense.id}:${target}`;
    const text = buildWhatsAppSplitMessage(
      expense.merchant,
      expense.amountInr,
      count,
      t.whatsAppReminderTemplate
    );
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedTarget(key);
      setTimeout(() => setCopiedTarget((curr) => (curr === key ? null : curr)), 2000);
    } else {
      setCopiedTarget(null);
    }
  };

  return (
    <section className="glass-card rounded-2xl p-5">
      <div className="flex items-center justify-between gap-2 pb-1">
        <div className="min-w-0">
          <h2 className="indic-text text-xs font-bold uppercase tracking-wider text-slate-300">
            {t.expenseFeedTitle}
          </h2>
          <p className="indic-text tabular-nums mt-0.5 text-xs text-slate-500">
            {expenses.length} {expenses.length === 1 ? t.entrySingular : t.entryPlural} •{" "}
            {t.expenseFeedSubtitle}
          </p>
        </div>
        {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />}
      </div>

      {expenses.length === 0 ? (
        <div className="indic-text mt-4 rounded-xl border border-dashed border-white/[0.1] bg-black/25 px-4 py-10 text-center text-xs text-slate-400">
          {t.noExpensesMessage}
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {expenses.map((expense) => {
            const isExpanded = expandedId === expense.id;
            const isSplitting = splittingId === expense.id;
            const isVoice = expense.sourceType === "VOICE";
            const splitCount = extractSplitCount(expense.merchant);
            const category = (expense.category ?? "").toLowerCase();
            const hasDetails = Boolean(expense.roastText || expense.transcript);

            const catBadge =
              category === "essential"
                ? "border-emerald-400/25 bg-emerald-500/12 text-emerald-200"
                : category === "impulse"
                ? "border-rose-400/30 bg-rose-500/12 text-rose-200"
                : category
                ? "border-amber-400/25 bg-amber-500/12 text-amber-200"
                : null;

            return (
              <li
                key={expense.id}
                className="group rounded-xl border border-white/[0.07] bg-white/[0.025] p-4 transition-all duration-200 hover:border-white/[0.14] hover:bg-white/[0.04]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${
                        isVoice
                          ? "bg-cyan-500/15 text-cyan-300 ring-cyan-400/30"
                          : "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30"
                      }`}
                    >
                      {isVoice ? (
                        <Mic className="h-4 w-4" />
                      ) : (
                        <ReceiptText className="h-4 w-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {expense.merchant || t.unknownMerchant}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`indic-text rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
                            isVoice
                              ? "border-cyan-400/25 bg-cyan-500/10 text-cyan-200"
                              : "border-white/10 bg-white/[0.05] text-slate-300"
                          }`}
                        >
                          {isVoice ? t.sourceVoice : t.sourceReceipt}
                        </span>
                        {catBadge && (
                          <span
                            className={`indic-text rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${catBadge}`}
                          >
                            {getCategoryLabel(category, t)}
                          </span>
                        )}
                        {expense.regretScore !== null && (
                          <span className="indic-text tabular-nums rounded-md border border-white/[0.06] bg-black/35 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {tFormat(t.regretChip, { score: expense.regretScore.toFixed(1) })}
                          </span>
                        )}
                        {expense.status === "PENDING_CONFIRMATION" && (
                          <span className="indic-text rounded-md border border-amber-400/30 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                            {t.reviewBadge}
                          </span>
                        )}
                        <span className="tabular-nums text-[11px] text-slate-500">
                          {new Date(expense.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="tabular-nums text-base font-extrabold tracking-tight text-white">
                      {formatInr(expense.amountInr)}
                    </p>
                    <p className="tabular-nums font-mono text-[10px] text-slate-500">
                      #{expense.id}
                    </p>
                  </div>
                </div>

                {/* Actions Row */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/[0.05] pt-3">
                  {expense.amountInr !== null && expense.amountInr > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isSplitting) {
                          setSplittingId(null);
                        } else {
                          setSelectedCount(splitCount ?? 2);
                          setSplittingId(expense.id);
                        }
                      }}
                      className={`indic-text inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                        isSplitting
                          ? "border-emerald-400/45 bg-emerald-500/20 text-emerald-100"
                          : "border-white/10 bg-white/[0.04] text-emerald-300 hover:border-emerald-400/35 hover:bg-emerald-500/[0.1]"
                      }`}
                    >
                      <Users className="h-3.5 w-3.5 shrink-0" />
                      {splitCount ? tFormat(t.splitActive, { count: splitCount }) : t.splitBill}
                    </button>
                  )}

                  {splitCount !== null && (
                    <button
                      type="button"
                      onClick={() => handleCopyWhatsApp(expense, splitCount, "badge")}
                      className="indic-text inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/[0.12] px-2.5 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20"
                    >
                      {copiedTarget === `${expense.id}:badge` ? (
                        <>
                          <Check className="h-3.5 w-3.5 shrink-0" />
                          {t.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 shrink-0" />
                          {t.copyWhatsAppSplitReminder}
                        </>
                      )}
                    </button>
                  )}

                  {hasDetails && (
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : expense.id)}
                      className="indic-text ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      {isExpanded ? (
                        <>
                          {t.hideDetails} <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                        </>
                      ) : (
                        <>
                          {t.showDetails} <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Inline Group-Split Pill Selector */}
                {isSplitting && expense.amountInr !== null && (
                  <div className="animate-enter mt-3 rounded-xl border border-emerald-400/25 bg-black/45 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="indic-text font-medium text-slate-200">
                        {t.splitQuestion}
                      </span>
                      <span className="indic-text tabular-nums rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono font-bold text-emerald-300">
                        {tFormat(t.yourShare, {
                          amount: formatInr(expense.amountInr / selectedCount),
                        })}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {SPLIT_COUNTS.map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setSelectedCount(count)}
                          className={`tabular-nums h-8 min-w-[2.25rem] rounded-full px-2.5 text-xs font-bold transition-all duration-150 active:scale-95 ${
                            selectedCount === count
                              ? "bg-emerald-500 text-slate-950 shadow-[0_0_16px_-4px_rgba(16,185,129,0.85)]"
                              : "border border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/20 hover:bg-white/[0.09]"
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleConfirmSplit(expense.id)}
                        disabled={savingSplitId === expense.id}
                        className="indic-text inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-[0_8px_20px_-10px_rgba(16,185,129,0.75)] transition hover:brightness-110 disabled:opacity-50"
                      >
                        {savingSplitId === expense.id ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {tFormat(t.applySplit, { count: selectedCount })}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleCopyWhatsApp(
                            { ...expense, amountInr: expense.amountInr! / selectedCount },
                            selectedCount,
                            "drawer"
                          )
                        }
                        className="indic-text inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-white/20 hover:bg-white/[0.1]"
                      >
                        {copiedTarget === `${expense.id}:drawer` ? (
                          <>
                            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            {t.copiedReminder}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 shrink-0" />
                            {t.copyWhatsAppReminder}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Expanded Roast / Transcript Drawer */}
                {isExpanded && hasDetails && (
                  <div className="animate-enter mt-3 space-y-2.5 rounded-xl border border-white/[0.07] bg-black/45 p-3.5 text-xs">
                    {expense.transcript && (
                      <div className="indic-text border-l-2 border-cyan-400/70 pl-3">
                        <span className="font-semibold text-cyan-300">
                          {t.transcriptLabel}:{" "}
                        </span>
                        <span className="text-slate-200">{expense.transcript}</span>
                      </div>
                    )}
                    {expense.roastText && (
                      <div className="indic-text border-l-2 border-rose-400/70 pl-3">
                        <span className="font-semibold text-rose-300">{t.roastLabel}: </span>
                        <span className="text-slate-100">
                          {sanitizeRoastText(expense.roastText)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
