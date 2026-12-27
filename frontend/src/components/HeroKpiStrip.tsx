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
  const ratio = dailyLimit > 0 ? Math.min(100, (spent / dailyLimit) * 100) : spent > 0 ? 100 : 0;

  let barGradient = "from-emerald-500 via-emerald-400 to-teal-300";
  let meterTextColor = "text-emerald-300";
  if (isOverBudget || ratio >= 100) {
    barGradient = "from-amber-500 via-rose-500 to-rose-600";
    meterTextColor = "text-rose-300";
  } else if (ratio >= 75) {
    barGradient = "from-emerald-400 via-amber-400 to-amber-500";
    meterTextColor = "text-amber-300";
  }

  const underBudgetToday = streak ? streak.underBudgetToday : !isOverBudget;
  const streakDays = streak?.currentStreakDays ?? 0;
  const savedToday = streak?.savedTodayInr ?? Math.max(0, remaining);
  const totalSaved = streak?.totalSavedInr ?? 0;

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Daily Budget Meter */}
      <div className="glass-card rounded-2xl p-5 lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="indic-text text-xs font-semibold tracking-wider text-slate-400">
              {t.dailyBudgetMeter} {budget?.asOfDate ? `• ${budget.asOfDate}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {loading && !budget ? "…" : formatInr(spent)}
              </span>
              <span className="indic-text text-sm font-medium text-slate-400">
                / {formatInr(dailyLimit)} {t.dailyCapSuffix}
              </span>
            </div>
          </div>

          <div
            className={`indic-text inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
              isOverBudget
                ? "bg-rose-500/15 text-rose-200 ring-rose-500/40"
                : "bg-emerald-500/15 text-emerald-200 ring-emerald-500/35"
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

        {/* Animated Budget Bar */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="indic-text text-slate-400">{t.budgetUtilization}</span>
            <span className={`font-semibold ${meterTextColor}`}>
              {dailyLimit > 0 ? `${Math.round((spent / dailyLimit) * 100)}%` : "0%"}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-slate-700/70">
            <div
              className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out ${barGradient}`}
              style={{ width: `${ratio}%` }}
            />
          </div>
          <div className="indic-text mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>{t.safeLabel}</span>
            <span>{t.cautionLabel}</span>
            <span>{tFormat(t.capLabel, { amount: formatInr(dailyLimit) })}</span>
          </div>
        </div>
      </div>

      {/* Savings Streak Card */}
      <div className="glass-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="indic-text text-xs font-semibold tracking-wider text-slate-400">
              {t.savingsStreak}
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
                  underBudgetToday
                    ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/35"
                    : "bg-rose-500/15 text-rose-300 ring-rose-500/35"
                }`}
              >
                <Flame className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="indic-text text-2xl font-extrabold tracking-tight text-white">
                  {streakDays} {streakDays === 1 ? t.daySingular : t.dayPlural}
                </p>
                <p className="indic-text text-[11px] text-slate-400">{t.streakSubtitle}</p>
              </div>
            </div>
          </div>

          <span
            className={`indic-text inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
              underBudgetToday
                ? "bg-emerald-500/15 text-emerald-200 ring-emerald-500/35"
                : "bg-rose-500/15 text-rose-200 ring-rose-500/40"
            }`}
          >
            {underBudgetToday ? (
              <>
                <PiggyBank className="h-3.5 w-3.5 shrink-0" />
                {t.underBudgetToday}
              </>
            ) : (
              <>
                <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                {t.overBudgetToday}
              </>
            )}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-900/75 p-3 ring-1 ring-slate-800">
            <p className="indic-text text-[11px] font-medium text-slate-400">{t.savedToday}</p>
            <p
              className={`mt-1 text-lg font-bold ${
                savedToday > 0 ? "text-emerald-300" : "text-slate-300"
              }`}
            >
              {formatInr(savedToday)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-900/75 p-3 ring-1 ring-slate-800">
            <p className="indic-text text-[11px] font-medium text-slate-400">{t.totalSaved}</p>
            <p className="mt-1 text-lg font-bold text-white">{formatInr(totalSaved)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
