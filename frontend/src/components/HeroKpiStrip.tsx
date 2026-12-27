import { AlertTriangle, Flame, PiggyBank, TrendingDown, TrendingUp } from "lucide-react";
import type { BudgetSummaryResponse, StreakSummaryResponse } from "../types/api";
import { formatInr } from "../utils/audio";

interface HeroKpiStripProps {
  budget: BudgetSummaryResponse | null;
  streak: StreakSummaryResponse | null;
  loading: boolean;
}

export function HeroKpiStrip({ budget, streak, loading }: HeroKpiStripProps) {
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
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Daily Budget Meter {budget?.asOfDate ? `• ${budget.asOfDate}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {loading && !budget ? "…" : formatInr(spent)}
              </span>
              <span className="text-sm font-medium text-slate-400">
                / {formatInr(dailyLimit)} daily cap
              </span>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
              isOverBudget
                ? "bg-rose-500/15 text-rose-200 ring-rose-500/40"
                : "bg-emerald-500/15 text-emerald-200 ring-emerald-500/35"
            }`}
          >
            {isOverBudget ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Over by {formatInr(Math.abs(remaining))}</span>
              </>
            ) : (
              <>
                <TrendingDown className="h-3.5 w-3.5" />
                <span>{formatInr(remaining)} left</span>
              </>
            )}
          </div>
        </div>

        {/* Animated Budget Bar */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-400">Budget utilization</span>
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
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>₹0 Safe</span>
            <span>75% Caution</span>
            <span>{formatInr(dailyLimit)} Cap</span>
          </div>
        </div>
      </div>

      {/* Savings Streak Card */}
      <div className="glass-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Savings Streak
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${
                  underBudgetToday
                    ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/35"
                    : "bg-rose-500/15 text-rose-300 ring-rose-500/35"
                }`}
              >
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold tracking-tight text-white">
                  {streakDays} {streakDays === 1 ? "Day" : "Days"}
                </p>
                <p className="text-[11px] text-slate-400">Current under-budget streak</p>
              </div>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
              underBudgetToday
                ? "bg-emerald-500/15 text-emerald-200 ring-emerald-500/35"
                : "bg-rose-500/15 text-rose-200 ring-rose-500/40"
            }`}
          >
            {underBudgetToday ? (
              <>
                <PiggyBank className="h-3.5 w-3.5" />
                Under Budget Today
              </>
            ) : (
              <>
                <TrendingUp className="h-3.5 w-3.5" />
                Over Budget Today
              </>
            )}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-900/75 p-3 ring-1 ring-slate-800">
            <p className="text-[11px] font-medium text-slate-400">Saved Today</p>
            <p
              className={`mt-1 text-lg font-bold ${
                savedToday > 0 ? "text-emerald-300" : "text-slate-300"
              }`}
            >
              {formatInr(savedToday)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-900/75 p-3 ring-1 ring-slate-800">
            <p className="text-[11px] font-medium text-slate-400">Total Saved</p>
            <p className="mt-1 text-lg font-bold text-white">{formatInr(totalSaved)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
