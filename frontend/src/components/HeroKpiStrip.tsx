import { AlertTriangle, Flame, PiggyBank, TrendingDown, TrendingUp } from "lucide-react";
import { tFormat, type TranslationKeys } from "../i18n/translations";
import type { BudgetSummaryResponse, StreakSummaryResponse } from "../types/api";
import { formatInr } from "../utils/audio";

interface HeroKpiStripProps {
  t: TranslationKeys;
  budget: BudgetSummaryResponse | null;
  streak: StreakSummaryResponse | null;
  loading: boolean;
}

export function HeroKpiStrip({ t, budget, streak, loading }: HeroKpiStripProps) {
  const dailyLimit = budget?.dailyLimitInr ?? 500;
  const spent = budget?.spentTodayInr ?? 0;
  const remaining = budget?.remainingBudgetInr ?? dailyLimit - spent;
  const isOverBudget = remaining < 0;
  const rawPct = dailyLimit > 0 ? (spent / dailyLimit) * 100 : spent > 0 ? 100 : 0;
  const ratio = Math.min(100, Math.max(0, rawPct));
  const isCaution = !isOverBudget && ratio >= 75;

  let meterCardClass = "ledger-card ledger-card-safe";
  let barColor = "bg-[#0F5132]";
  let meterTextColor = "text-[#0F5132]";

  if (isOverBudget || ratio >= 100) {
    meterCardClass = "ledger-card ledger-card-danger";
    barColor = "bg-[#B91C1C]";
    meterTextColor = "text-[#B91C1C]";
  } else if (isCaution) {
    meterCardClass = "ledger-card ledger-card-caution";
    barColor = "bg-[#B45309]";
    meterTextColor = "text-[#92400E]";
  }

  const underBudgetToday = streak ? streak.underBudgetToday : !isOverBudget;
  const streakDays = streak?.currentStreakDays ?? 0;
  const savedToday = streak?.savedTodayInr ?? Math.max(0, remaining);
  const totalSaved = streak?.totalSavedInr ?? 0;

  const streakSealStyle = !underBudgetToday
    ? "border-[#B91C1C]/40 bg-[#FEE2E2] text-[#B91C1C]"
    : streakDays > 0
    ? "border-[#B45309]/45 bg-[#FEF3C7] text-[#B45309]"
    : "border-[#0F5132]/35 bg-[#E8F3ED] text-[#0F5132]";

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Editorial Financial Passbook Budget Gauge */}
      <div className={`${meterCardClass} rounded-xl p-5 sm:p-7 lg:col-span-7`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="indic-text font-tabular-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#57534E]">
              {t.dailyBudgetMeter} {budget?.asOfDate ? `· ${budget.asOfDate}` : ""}
            </h2>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-tabular-mono text-5xl font-bold leading-none tracking-tight text-[#141413] sm:text-6xl">
                {loading && !budget ? "…" : formatInr(spent)}
              </span>
              <span className="indic-text font-tabular-mono text-sm font-medium text-[#57534E] sm:text-base">
                / {formatInr(dailyLimit)} {t.dailyCapSuffix}
              </span>
            </div>
          </div>

          <div
            className={`indic-text font-tabular-mono inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-tight ${
              isOverBudget
                ? "border-[#B91C1C]/40 bg-[#FEE2E2] text-[#B91C1C]"
                : isCaution
                ? "border-[#B45309]/40 bg-[#FEF3C7] text-[#92400E]"
                : "border-[#0F5132]/35 bg-[#E8F3ED] text-[#0F5132]"
            }`}
          >
            {isOverBudget ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{tFormat(t.overBy, { amount: formatInr(Math.abs(remaining)) })}</span>
              </>
            ) : (
              <>
                <TrendingDown className="h-3.5 w-3.5 shrink-0" />
                <span>{tFormat(t.amountLeft, { amount: formatInr(remaining) })}</span>
              </>
            )}
          </div>
        </div>

        {/* Ruled Passbook Gauge Scale (25 / 50 / 75% Caution / 100% Cap) */}
        <div className="mt-7 border-t border-[#141413]/10 pt-5">
          <div className="mb-2.5 flex items-end justify-between gap-2">
            <span className="indic-text text-xs font-medium text-[#44403C]">
              {t.budgetUtilization}
            </span>
            <span className={`font-tabular-mono text-base font-bold leading-none ${meterTextColor}`}>
              {dailyLimit > 0 ? `${Math.round(rawPct)}%` : "0%"}
            </span>
          </div>

          <div className="ledger-well relative h-3.5 w-full overflow-hidden rounded-full">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${barColor}`}
              style={{ width: `${ratio}%` }}
            />
            {/* Engraved passbook scale ticks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[25%] w-px bg-[#141413]/15"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[50%] w-px bg-[#141413]/15"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[75%] w-[2px] bg-[#B45309]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-[2px] bg-[#B91C1C]"
            />
          </div>

          <div className="indic-text font-tabular-mono mt-2.5 flex items-center justify-between gap-2 text-[11px] font-medium text-[#57534E]">
            <span className="text-[#0F5132]">{t.safeLabel}</span>
            <span className="text-[#92400E]">{t.cautionLabel}</span>
            <span className="text-[#44403C]">
              {tFormat(t.capLabel, { amount: formatInr(dailyLimit) })}
            </span>
          </div>
        </div>
      </div>

      {/* Passbook Savings Streak Card */}
      <div className="ledger-card flex flex-col justify-between rounded-xl p-5 sm:p-7 lg:col-span-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="indic-text text-[11px] font-semibold uppercase tracking-[0.1em] text-[#57534E]">
              {t.savingsStreak}
            </h2>
            <div className="mt-3.5 flex items-center gap-3.5">
              <span
                aria-hidden="true"
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${streakSealStyle}`}
              >
                <Flame className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="indic-text font-tabular-mono text-3xl font-bold leading-tight tracking-tight text-[#141413] sm:text-4xl">
                  {streakDays} {streakDays === 1 ? t.daySingular : t.dayPlural}
                </p>
                <p className="indic-text mt-0.5 text-xs text-[#57534E]">{t.streakSubtitle}</p>
              </div>
            </div>
          </div>

          <span
            className={`indic-text inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
              underBudgetToday
                ? "border-[#0F5132]/30 bg-[#E8F3ED] text-[#0F5132]"
                : "border-[#B91C1C]/35 bg-[#FEE2E2] text-[#B91C1C]"
            }`}
          >
            {underBudgetToday ? (
              <>
                <PiggyBank className="h-3.5 w-3.5 shrink-0 text-[#0F5132]" />
                {t.underBudgetToday}
              </>
            ) : (
              <>
                <TrendingUp className="h-3.5 w-3.5 shrink-0 text-[#B91C1C]" />
                {t.overBudgetToday}
              </>
            )}
          </span>
        </div>

        {/* Hairline Ledger Column Split */}
        <div className="mt-6 grid grid-cols-2 divide-x divide-[#141413]/12 border-t border-[#141413]/12 pt-5">
          <div className="pr-4">
            <p className="indic-text text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
              {t.savedToday}
            </p>
            <p
              className={`font-tabular-mono mt-1.5 text-2xl font-bold tracking-tight sm:text-[1.7rem] ${
                savedToday > 0 ? "text-[#0F5132]" : "text-[#141413]"
              }`}
            >
              {formatInr(savedToday)}
            </p>
          </div>
          <div className="pl-5">
            <p className="indic-text text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
              {t.totalSaved}
            </p>
            <p className="font-tabular-mono mt-1.5 text-2xl font-bold tracking-tight text-[#141413] sm:text-[1.7rem]">
              {formatInr(totalSaved)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
