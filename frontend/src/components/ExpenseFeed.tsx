import { useState } from "react";
import {
  AlertTriangle,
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
import type { ConfirmExpenseRequest, ExpenseResponse } from "../types/api";
import {
  buildWhatsAppSplitMessage,
  copyTextToClipboard,
  extractSplitCount,
  formatInr,
  sanitizeRoastText,
} from "../utils/audio";

interface ExpenseFeedProps {
  t: TranslationKeys;
  selectedLanguage: string;
  expenses: ExpenseResponse[];
  loading: boolean;
  testingLowConfidence: boolean;
  onSplitExpense: (id: number, splitCount: number) => Promise<boolean>;
  onConfirmExpense: (id: number, payload: ConfirmExpenseRequest) => Promise<boolean>;
  onTestLowConfidence: () => Promise<void>;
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

export function ExpenseFeed({
  t,
  selectedLanguage,
  expenses,
  loading,
  testingLowConfidence,
  onSplitExpense,
  onConfirmExpense,
  onTestLowConfidence,
}: ExpenseFeedProps) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [splittingId, setSplittingId] = useState<number | null>(null);
  const [selectedCount, setSelectedCount] = useState<number>(2);
  const [savingSplitId, setSavingSplitId] = useState<number | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [reviewDrafts, setReviewDrafts] = useState<
    Record<number, { merchant: string; amount: string }>
  >({});
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  const getReviewDraft = (expense: ExpenseResponse) =>
    reviewDrafts[expense.id] ?? {
      merchant: expense.merchant ?? "",
      amount: expense.amountInr !== null ? String(expense.amountInr) : "",
    };

  const updateReviewDraft = (
    expense: ExpenseResponse,
    patch: Partial<{ merchant: string; amount: string }>
  ) => {
    setReviewDrafts((curr) => ({
      ...curr,
      [expense.id]: {
        ...(curr[expense.id] ?? {
          merchant: expense.merchant ?? "",
          amount: expense.amountInr !== null ? String(expense.amountInr) : "",
        }),
        ...patch,
      },
    }));
  };

  const handleConfirmPending = async (expense: ExpenseResponse) => {
    const draft = getReviewDraft(expense);
    const parsedAmount = Number.parseFloat(draft.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return;

    setConfirmingId(expense.id);
    try {
      const ok = await onConfirmExpense(expense.id, {
        merchant: draft.merchant.trim() || undefined,
        amountInr: Math.round(parsedAmount * 100) / 100,
      });
      if (ok) {
        setReviewDrafts((curr) => {
          const next = { ...curr };
          delete next[expense.id];
          return next;
        });
      }
    } finally {
      setConfirmingId(null);
    }
  };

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
    <section className="ledger-card rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#141413]/14 px-5 py-4">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold tracking-tight text-[#141413]">
            {t.expenseFeedTitle}
          </h2>
          <p className="indic-text font-tabular-mono mt-0.5 text-xs text-[#57534E]">
            {expenses.length} {expenses.length === 1 ? t.entrySingular : t.entryPlural} ·{" "}
            {t.expenseFeedSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTestLowConfidence}
            disabled={testingLowConfidence}
            className="indic-text inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#B45309]/40 bg-[#FEF3C7] px-3 py-1.5 text-[11px] font-semibold text-[#92400E] transition-colors hover:border-[#B45309] hover:bg-[#B45309] hover:text-white disabled:opacity-50"
          >
            {testingLowConfidence ? (
              <Loader2 className="h-3 w-3 shrink-0 animate-spin" />
            ) : (
              <AlertTriangle className="h-3 w-3 shrink-0" />
            )}
            <span>{t.testLowConfidenceBtn}</span>
          </button>
          {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#0F5132]" />}
        </div>
      </div>

      {expenses.length === 0 ? (
        <div className="indic-text px-5 py-12 text-center text-xs text-[#57534E]">
          {t.noExpensesMessage}
        </div>
      ) : (
        <ul className="divide-y divide-[#141413]/10">
          {expenses.map((expense) => {
            const isExpanded = expandedId === expense.id;
            const isSplitting = splittingId === expense.id;
            const isVoice = expense.sourceType === "VOICE";
            const splitCount = extractSplitCount(expense.merchant);
            const category = (expense.category ?? "").toLowerCase();
            const hasDetails = Boolean(expense.roastText || expense.transcript);

            const catBadge =
              category === "essential"
                ? "border-[#0F5132]/30 bg-[#E8F3ED] text-[#0F5132]"
                : category === "impulse"
                ? "border-[#B91C1C]/35 bg-[#FEE2E2] text-[#B91C1C]"
                : category
                ? "border-[#B45309]/35 bg-[#FEF3C7] text-[#92400E]"
                : null;

            return (
              <li
                key={expense.id}
                className="px-5 py-4 transition-colors duration-150 hover:bg-[#F6F3EC]/65"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                        isVoice
                          ? "border-[#0E7490]/35 bg-[#E6F4F7] text-[#0E7490]"
                          : "border-[#0F5132]/30 bg-[#E8F3ED] text-[#0F5132]"
                      }`}
                    >
                      {isVoice ? (
                        <Mic className="h-3.5 w-3.5" />
                      ) : (
                        <ReceiptText className="h-3.5 w-3.5" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#141413]">
                        {expense.merchant || t.unknownMerchant}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`indic-text rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
                            isVoice
                              ? "border-[#0E7490]/30 bg-[#E6F4F7] text-[#0E7490]"
                              : "border-[#141413]/14 bg-[#F0ECE3] text-[#44403C]"
                          }`}
                        >
                          {isVoice ? t.sourceVoice : t.sourceReceipt}
                        </span>
                        {catBadge && (
                          <span
                            className={`indic-text rounded border px-1.5 py-0.5 text-[10px] font-semibold ${catBadge}`}
                          >
                            {getCategoryLabel(category, t)}
                          </span>
                        )}
                        {expense.regretScore !== null && (
                          <span className="indic-text font-tabular-mono rounded border border-[#141413]/12 bg-[#F6F3EC] px-1.5 py-0.5 text-[10px] font-medium text-[#44403C]">
                            {tFormat(t.regretChip, { score: expense.regretScore.toFixed(1) })}
                          </span>
                        )}
                        {expense.status === "PENDING_CONFIRMATION" && (
                          <span className="indic-text rounded border border-[#B45309]/40 bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#92400E]">
                            {t.reviewBadge}
                          </span>
                        )}
                        <span className="font-tabular-mono text-[11px] text-[#57534E]">
                          {new Date(expense.createdAt).toLocaleTimeString(selectedLanguage, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-tabular-mono text-lg font-bold tracking-tight text-[#141413] sm:text-xl">
                      {formatInr(expense.amountInr)}
                    </p>
                    <p className="font-tabular-mono text-[10px] text-[#57534E]">
                      #{expense.id}
                    </p>
                  </div>
                </div>

                {/* Inline HITL Review Banner for PENDING_CONFIRMATION rows */}
                {expense.status === "PENDING_CONFIRMATION" && (() => {
                  const draft = getReviewDraft(expense);
                  const parsedAmount = Number.parseFloat(draft.amount);
                  const amountInvalid = !Number.isFinite(parsedAmount) || parsedAmount <= 0;
                  const confPct =
                    expense.prismConfidence !== null
                      ? Math.round(expense.prismConfidence * 100)
                      : null;

                  return (
                    <div className="animate-enter mt-3 space-y-3 rounded-lg border border-[#B45309]/45 bg-[#FEF3C7] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="indic-text inline-flex items-center gap-1.5 text-xs font-bold text-[#92400E]">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" />
                          {t.needsReviewBannerTitle}
                        </span>
                        {confPct !== null && (
                          <span className="indic-text font-tabular-mono rounded-full border border-[#B45309]/40 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#92400E]">
                            {tFormat(t.needsReviewConfHint, { pct: confPct })}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
                        <label className="sm:col-span-6">
                          <span className="indic-text mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#92400E]">
                            {t.confirmMerchantLabel}
                          </span>
                          <input
                            type="text"
                            maxLength={255}
                            value={draft.merchant}
                            onChange={(e) =>
                              updateReviewDraft(expense, { merchant: e.target.value })
                            }
                            className="indic-text h-10 w-full rounded-md border border-[#B45309]/40 bg-white px-2.5 text-xs font-medium text-[#141413] outline-none transition focus:border-[#0F5132]"
                          />
                        </label>

                        <label className="sm:col-span-3">
                          <span className="indic-text mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#92400E]">
                            {t.confirmAmountLabel}
                          </span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={draft.amount}
                            onChange={(e) =>
                              updateReviewDraft(expense, { amount: e.target.value })
                            }
                            className="indic-text font-tabular-mono h-10 w-full rounded-md border border-[#B45309]/40 bg-white px-2.5 text-xs font-bold text-[#141413] outline-none transition focus:border-[#0F5132]"
                          />
                        </label>

                        <div className="sm:col-span-3">
                          <button
                            type="button"
                            onClick={() => handleConfirmPending(expense)}
                            disabled={amountInvalid || confirmingId === expense.id}
                            className="indic-text inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#0F5132] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0A3D25] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {confirmingId === expense.id ? (
                              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span>{t.confirmAndSaveBtn}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Actions Row */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#141413]/8 pt-3">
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
                      className={`indic-text inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors duration-150 ${
                        isSplitting
                          ? "border-[#0F5132] bg-[#0F5132] text-white"
                          : "border-[#0F5132]/30 bg-[#E8F3ED] text-[#0F5132] hover:bg-[#0F5132] hover:text-white"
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
                      className="indic-text inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#141413]/14 bg-[#F6F3EC] px-2.5 py-1 text-xs font-medium text-[#141413] transition-colors hover:border-[#0F5132]/40 hover:bg-[#E8F3ED] hover:text-[#0F5132]"
                    >
                      {copiedTarget === `${expense.id}:badge` ? (
                        <>
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#0F5132]" />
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
                      className="indic-text ml-auto inline-flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-[#44403C] transition hover:bg-[#F0ECE3] hover:text-[#141413]"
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
                  <div className="ledger-well animate-enter mt-3 rounded-lg p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="indic-text font-semibold text-[#141413]">
                        {t.splitQuestion}
                      </span>
                      <span className="indic-text font-tabular-mono rounded-full border border-[#0F5132]/30 bg-[#E8F3ED] px-2.5 py-0.5 font-bold text-[#0F5132]">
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
                          className={`font-tabular-mono h-9 min-w-[2.25rem] rounded-full border px-2.5 text-xs font-bold transition-colors active:scale-95 ${
                            selectedCount === count
                              ? "border-[#0F5132] bg-[#0F5132] text-white"
                              : "border-[#141413]/14 bg-white text-[#141413] hover:border-[#0F5132]/50 hover:bg-[#E8F3ED]"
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
                        className="indic-text inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[#0F5132] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A3D25] disabled:opacity-50"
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
                        className="indic-text inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#141413]/18 bg-white px-3 py-1.5 text-xs font-medium text-[#141413] transition-colors hover:border-[#0F5132]/40 hover:bg-[#E8F3ED] hover:text-[#0F5132]"
                      >
                        {copiedTarget === `${expense.id}:drawer` ? (
                          <>
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#0F5132]" />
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

                {/* Expanded Roast / Transcript Slip */}
                {isExpanded && hasDetails && (
                  <div className="animate-enter mt-3 space-y-2 rounded-lg border border-[#141413]/12 bg-[#F6F3EC] p-3.5 text-xs">
                    {expense.transcript && (
                      <div className="indic-text">
                        <span className="font-semibold text-[#0E7490]">
                          {t.transcriptLabel}:{" "}
                        </span>
                        <span className="text-[#44403C]">{expense.transcript}</span>
                      </div>
                    )}
                    {expense.roastText && (
                      <div className="indic-text border-t border-[#141413]/8 pt-2 first:border-t-0 first:pt-0">
                        <span className="font-semibold text-[#B91C1C]">{t.roastLabel}: </span>
                        <span className="text-[#141413]">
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
