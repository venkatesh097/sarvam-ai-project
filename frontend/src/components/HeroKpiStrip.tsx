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

  let meterCardClass = "glass-card glass-card-safe";
  let barGradient =
    "from-emerald-500 via-emerald-400 to-cyan-300 shadow-[0_0_18px_-2px_rgba(16,185,129,0.65)]";
  let meterTextColor = "text-emerald-300";

  if (isOverBudget || ratio >= 100) {
    meterCardClass = "glass-card glass-card-danger";
    barGradient =
      "from-amber-400 via-rose-500 to-rose-600 shadow-[0_0_20px_-2px_rgba(244,63,94,0.75)]";
    meterTextColor = "text-rose-300";
  } else if (isCaution) {
    meterCardClass = "glass-card glass-card-caution";
    barGradient =
      "from-emerald-400 via-amber-400 to-amber-500 shadow-[0_0_18px_-2px_rgba(245,158,11,0.65)]";
    meterTextColor = "text-amber-300";
  }

  const underBudgetToday = streak ? streak.underBudgetToday : !isOverBudget;
  const streakDays = streak?.currentStreakDays ?? 0;
  const savedToday = streak?.savedTodayInr ?? Math.max(0, remaining);
  const totalSaved = streak?.totalSavedInr ?? 0;

  const streakIconStyle = !underBudgetToday
    ? "bg-rose-500/15 text-rose-300 streak-halo-rose"
    : streakDays > 0
    ? "bg-gradient-to-br from-amber-400/20 via-emerald-500/15 to-amber-500/20 text-amber-300 streak-halo-gold"
    : "bg-emerald-500/15 text-emerald-300 streak-halo-emerald";

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Daily Budget Meter */}
      <div className={`${meterCardClass} rounded-2xl p-5 sm:p-6 lg:col-span-7`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="indic-text tabular-nums text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.dailyBudgetMeter} {budget?.asOfDate ? `• ${budget.asOfDate}` : ""}
            </p>
            <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
              <span className="tabular-nums text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                {loading && !budget ? "…" : formatInr(spent)}
              </span>
              <span className="indic-text tabular-nums text-sm font-medium text-slate-400 sm:text-base">
                / {formatInr(dailyLimit)} {t.dailyCapSuffix}
              </span>
            </div>
          </div>

          <div
            className={`indic-text tabular-nums inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              isOverBudget
                ? "border-rose-400/40 bg-rose-500/15 text-rose-200 shadow-[0_0_20px_-8px_rgba(244,63,94,0.65)]"
                : isCaution
                ? "border-amber-400/40 bg-amber-500/15 text-amber-100 shadow-[0_0_20px_-8px_rgba(245,158,11,0.55)]"
                : "border-emerald-400/35 bg-emerald-500/15 text-emerald-200 shadow-[0_0_20px_-8px_rgba(16,185,129,0.55)]"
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

        {/* Upgraded glowing progress track with 75% and 100% threshold markers */}
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <span className="indic-text font-medium text-slate-400">
              {t.budgetUtilization}
            </span>
            <span className={`tabular-nums font-mono text-sm font-bold ${meterTextColor}`}>
              {dailyLimit > 0 ? `${Math.round(rawPct)}%` : "0%"}
            </span>
          </div>

          <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-white/[0.06] ring-1 ring-white/[0.08]">
            <div
              className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out ${barGradient}`}
              style={{ width: `${ratio}%` }}
            />
            {/* Threshold tick markers at 75% Caution and 100% Cap */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[75%] w-px bg-amber-300/55"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-[2px] bg-rose-400/65"
            />
          </div>

          <div className="indic-text tabular-nums relative mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="text-emerald-400/80">{t.safeLabel}</span>
            <span className="text-amber-300/80">{t.cautionLabel}</span>
            <span className="text-slate-400">
              {tFormat(t.capLabel, { amount: formatInr(dailyLimit) })}
            </span>
          </div>
        </div>
      </div>

      {/* Savings Streak Card */}
      <div className="glass-card flex flex-col justify-between rounded-2xl p-5 sm:p-6 lg:col-span-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="indic-text text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.savingsStreak}
            </p>
            <div className="mt-2.5 flex items-center gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-all duration-300 ${streakIconStyle}`}
              >
                <Flame className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="indic-text tabular-nums text-3xl font-extrabold tracking-tight text-white">
                  {streakDays} {streakDays === 1 ? t.daySingular : t.dayPlural}
                </p>
                <p className="indic-text text-xs text-slate-400">{t.streakSubtitle}</p>
              </div>
            </div>
          </div>

          <span
            className={`indic-text inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              underBudgetToday
                ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                : "border-rose-400/35 bg-rose-500/15 text-rose-200"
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
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5 transition hover:border-emerald-400/25">
            <p className="indic-text text-[11px] font-medium text-slate-400">
              {t.savedToday}
            </p>
            <p
              className={`tabular-nums mt-1.5 text-xl font-extrabold tracking-tight ${
                savedToday > 0 ? "text-emerald-300" : "text-slate-300"
              }`}
            >
              {formatInr(savedToday)}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5 transition hover:border-amber-400/25">
            <p className="indic-text text-[11px] font-medium text-slate-400">
              {t.totalSaved}
            </p>
            <p className="tabular-nums mt-1.5 text-xl font-extrabold tracking-tight text-white">
              {formatInr(totalSaved)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
