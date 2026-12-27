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
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="indic-text text-sm font-bold tracking-wider text-slate-300">
            {t.expenseFeedTitle}
          </h2>
          <p className="indic-text text-xs text-slate-500">
            {expenses.length} {expenses.length === 1 ? t.entrySingular : t.entryPlural} •{" "}
            {t.expenseFeedSubtitle}
          </p>
        </div>
        {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />}
      </div>

      {expenses.length === 0 ? (
        <div className="indic-text mt-4 rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-4 py-8 text-center text-xs text-slate-400">
          {t.noExpensesMessage}
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {expenses.map((expense) => {
            const isExpanded = expandedId === expense.id;
            const isSplitting = splittingId === expense.id;
            const isVoice = expense.sourceType === "VOICE";
            const splitCount = extractSplitCount(expense.merchant);
            const category = (expense.category ?? "").toLowerCase();
            const hasDetails = Boolean(expense.roastText || expense.transcript);

            const catBadge =
              category === "essential"
                ? "bg-emerald-500/15 text-emerald-200 ring-emerald-500/30"
                : category === "impulse"
                ? "bg-rose-500/15 text-rose-200 ring-rose-500/35"
                : category
                ? "bg-amber-500/15 text-amber-200 ring-amber-500/30"
                : null;

            return (
              <li
                key={expense.id}
                className="rounded-xl border border-slate-800 bg-slate-900/65 p-3.5 transition hover:border-slate-700"
              >
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ${
                        isVoice
                          ? "bg-sky-500/15 text-sky-300 ring-sky-500/30"
                          : "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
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
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`indic-text rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide ring-1 ${
                            isVoice
                              ? "bg-sky-500/10 text-sky-300 ring-sky-500/30"
                              : "bg-slate-800 text-slate-300 ring-slate-700"
                          }`}
                        >
                          {isVoice ? t.sourceVoice : t.sourceReceipt}
                        </span>
                        {catBadge && (
                          <span
                            className={`indic-text rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${catBadge}`}
                          >
                            {getCategoryLabel(category, t)}
                          </span>
                        )}
                        {expense.regretScore !== null && (
                          <span className="indic-text rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {tFormat(t.regretChip, { score: expense.regretScore.toFixed(1) })}
                          </span>
                        )}
                        {expense.status === "PENDING_CONFIRMATION" && (
                          <span className="indic-text rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 ring-1 ring-amber-500/30">
                            {t.reviewBadge}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-500">
                          {new Date(expense.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-extrabold text-white">
                      {formatInr(expense.amountInr)}
                    </p>
                    <p className="text-[10px] text-slate-500">#{expense.id}</p>
                  </div>
                </div>

                {/* Actions Row */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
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
                      className="indic-text inline-flex items-center gap-1 rounded-lg bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-emerald-300 ring-1 ring-slate-700 transition hover:border-emerald-500/40 hover:bg-slate-800"
                    >
                      <Users className="h-3.5 w-3.5 shrink-0" />
                      {splitCount ? tFormat(t.splitActive, { count: splitCount }) : t.splitBill}
                    </button>
                  )}

                  {splitCount !== null && (
                    <button
                      type="button"
                      onClick={() => handleCopyWhatsApp(expense, splitCount, "badge")}
                      className="indic-text inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/25"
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
                      className="indic-text ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-slate-800 hover:text-white"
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

                {/* Inline Split Control */}
                {isSplitting && expense.amountInr !== null && (
                  <div className="mt-3 rounded-xl border border-emerald-500/30 bg-slate-950/80 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="indic-text font-medium text-slate-200">
                        {t.splitQuestion}
                      </span>
                      <span className="indic-text font-mono font-bold text-emerald-300">
                        {tFormat(t.yourShare, {
                          amount: formatInr(expense.amountInr / selectedCount),
                        })}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {SPLIT_COUNTS.map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setSelectedCount(count)}
                          className={`h-8 w-8 rounded-lg text-xs font-bold transition ${
                            selectedCount === count
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleConfirmSplit(expense.id)}
                        disabled={savingSplitId === expense.id}
                        className="indic-text inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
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
                        className="indic-text inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700 transition hover:bg-slate-700"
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

                {/* Expanded Roast / Transcript */}
                {isExpanded && hasDetails && (
                  <div className="mt-3 space-y-2 rounded-xl bg-slate-950/75 p-3 text-xs ring-1 ring-slate-800">
                    {expense.transcript && (
                      <div className="indic-text">
                        <span className="font-semibold text-sky-300">
                          {t.transcriptLabel}:{" "}
                        </span>
                        <span className="text-slate-200">{expense.transcript}</span>
                      </div>
                    )}
                    {expense.roastText && (
                      <div className="indic-text">
                        <span className="font-semibold text-rose-300">{t.roastLabel}: </span>
                        <span className="text-slate-100">{sanitizeRoastText(expense.roastText)}</span>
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
