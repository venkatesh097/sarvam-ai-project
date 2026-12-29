import { useMemo, useState } from "react";
import { CalendarDays, Info, Loader2 } from "lucide-react";
import { tFormat, type TranslationKeys } from "../i18n/translations";
import type { HeatmapDay, HeatmapResponse } from "../types/api";
import { formatInr } from "../utils/audio";

interface DisciplineHeatmapProps {
  t: TranslationKeys;
  heatmap: HeatmapResponse | null;
  loading: boolean;
  selectedLanguage: string;
}

interface GridCell {
  key: string;
  day: HeatmapDay | null;
}

const WEEKDAY_LABELS: { row: number; label: string }[] = [
  { row: 1, label: "Mon" },
  { row: 3, label: "Wed" },
  { row: 5, label: "Fri" },
];

const HEAT_STYLE_VARS: Record<0 | 1 | 2 | 3 | 4, { bg: string; border: string }> = {
  0: { bg: "var(--heat-0)", border: "var(--heat-0-border)" },
  1: { bg: "var(--heat-1)", border: "var(--heat-1-border)" },
  2: { bg: "var(--heat-2)", border: "var(--heat-2-border)" },
  3: { bg: "var(--heat-3)", border: "var(--heat-3-border)" },
  4: { bg: "var(--heat-4)", border: "var(--heat-4-border)" },
};

function parseIsoDateUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

export function DisciplineHeatmap({
  t,
  heatmap,
  loading,
  selectedLanguage,
}: DisciplineHeatmapProps) {
  const [selectedDay, setSelectedDay] = useState<HeatmapDay | null>(null);
  const [showInfo, setShowInfo] = useState(false);

  const { weeks, monthLabels } = useMemo(() => {
    const entries = heatmap?.entries ?? [];
    if (entries.length === 0) {
      return { weeks: [] as GridCell[][], monthLabels: [] as { weekIdx: number; label: string }[] };
    }

    const firstDate = parseIsoDateUtc(entries[0].date);
    const leadingBlanks = firstDate.getUTCDay(); // 0 = Sun ... 6 = Sat

    const padded: GridCell[] = [];
    for (let i = 0; i < leadingBlanks; i++) {
      padded.push({ key: `blank-lead-${i}`, day: null });
    }
    for (const day of entries) {
      padded.push({ key: day.date, day });
    }
    while (padded.length % 7 !== 0) {
      padded.push({ key: `blank-tail-${padded.length}`, day: null });
    }

    const cols: GridCell[][] = [];
    for (let i = 0; i < padded.length; i += 7) {
      cols.push(padded.slice(i, i + 7));
    }

    const monthFmt = new Intl.DateTimeFormat(selectedLanguage, {
      month: "short",
      timeZone: "UTC",
    });
    const labels: { weekIdx: number; label: string }[] = [];
    let lastMonth = -1;

    cols.forEach((col, weekIdx) => {
      const firstReal = col.find((c) => c.day !== null)?.day;
      if (!firstReal) return;
      const dt = parseIsoDateUtc(firstReal.date);
      const m = dt.getUTCMonth();
      if (m !== lastMonth && (labels.length === 0 || weekIdx - labels[labels.length - 1].weekIdx >= 2)) {
        labels.push({ weekIdx, label: monthFmt.format(dt) });
        lastMonth = m;
      }
    });

    return { weeks: cols, monthLabels: labels };
  }, [heatmap, selectedLanguage]);

  const activeDay = selectedDay;

  const formatDate = (iso: string) => {
    const dt = parseIsoDateUtc(iso);
    return new Intl.DateTimeFormat(selectedLanguage, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(dt);
  };

  return (
    <section className="ledger-card rounded-xl p-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-[var(--green-ink)]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
              {t.heatmapTitle}
            </h2>
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--green-ink)]" />}
          </div>
          <p className="indic-text font-tabular-mono mt-0.5 text-xs text-[var(--ink-muted)]">
            {tFormat(t.heatmapSubtitle, {
              active: heatmap?.activeDays ?? 0,
              underCap: heatmap?.underCapDays ?? 0,
              saved: formatInr(heatmap?.totalSavedInr ?? 0),
            })}
          </p>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowInfo((prev) => !prev)}
            aria-expanded={showInfo}
            className="indic-text inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--well)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--green-border)] hover:text-[var(--green-ink)]"
          >
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>{t.heatmapHowWeCountBtn}</span>
          </button>

          {showInfo && (
            <div
              role="region"
              aria-label={t.heatmapHowWeCountBtn}
              className="indic-text animate-dropdown absolute right-0 z-20 mt-2 w-72 max-w-[calc(100vw-3rem)] rounded-lg border border-[var(--border-strong)] bg-[var(--card)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)] shadow-[var(--drawer-shadow)]"
            >
              {t.heatmapHowWeCountBody}
            </div>
          )}
        </div>
      </div>

      {/* Full-width responsive 53-week x 7-day grid (horizontal scroll only below 740px) */}
      <div className="mt-4 overflow-x-auto pb-2">
        <div className="flex w-full min-w-[740px] flex-col gap-1.5">
          {/* Month headers aligned proportionally to columns */}
          <div className="relative ml-9 h-4 text-[11px] font-medium text-[var(--ink-muted)]">
            {monthLabels.map((m) => (
              <span
                key={`${m.weekIdx}-${m.label}`}
                style={{ left: `${(m.weekIdx / Math.max(1, weeks.length)) * 100}%` }}
                className="absolute top-0 whitespace-nowrap"
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="flex items-stretch gap-2">
            {/* Left weekday labels */}
            <div className="grid w-7 shrink-0 grid-rows-7 gap-[3px] text-[10px] font-medium text-[var(--ink-muted)] sm:gap-[4px]">
              {[0, 1, 2, 3, 4, 5, 6].map((rowIdx) => {
                const match = WEEKDAY_LABELS.find((w) => w.row === rowIdx);
                return (
                  <span key={rowIdx} className="flex items-center justify-end pr-0.5 leading-none">
                    {match ? match.label : ""}
                  </span>
                );
              })}
            </div>

            {/* Weeks grid stretched edge-to-edge */}
            <div
              role="grid"
              aria-label={t.heatmapTitle}
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, weeks.length)}, minmax(0, 1fr))`,
              }}
              className="grid flex-1 gap-[3px] sm:gap-[4px]"
            >
              {weeks.map((week, wIdx) => (
                <div key={wIdx} role="row" className="grid grid-rows-7 gap-[3px] sm:gap-[4px]">
                  {week.map((cell) => {
                    if (!cell.day) {
                      return (
                        <span
                          key={cell.key}
                          className="aspect-square w-full"
                          aria-hidden="true"
                        />
                      );
                    }
                    const day = cell.day;
                    const styleTokens = HEAT_STYLE_VARS[day.level] ?? HEAT_STYLE_VARS[0];
                    const isSelected = activeDay?.date === day.date;
                    const dayLabel =
                      day.expenseCount === 0
                        ? `${formatDate(day.date)} · ${t.heatmapEmpty}`
                        : `${formatDate(day.date)} · ${tFormat(t.heatmapTooltipSpent, {
                            spent: formatInr(day.spentInr),
                            cap: formatInr(day.capInr),
                          })} · ${
                            day.spentInr > day.capInr
                              ? t.heatmapTooltipOver
                              : tFormat(t.heatmapTooltipSaved, { saved: formatInr(day.savedInr) })
                          } · ${tFormat(t.heatmapTooltipEntries, { count: day.expenseCount })}`;

                    return (
                      <button
                        key={day.date}
                        type="button"
                        role="gridcell"
                        aria-label={dayLabel}
                        title={dayLabel}
                        onMouseEnter={() => setSelectedDay(day)}
                        onFocus={() => setSelectedDay(day)}
                        onClick={() => setSelectedDay(day)}
                        style={{
                          backgroundColor: styleTokens.bg,
                          borderColor: isSelected ? "var(--ink)" : styleTokens.border,
                        }}
                        className={`aspect-square w-full rounded-[3px] border transition-transform duration-100 hover:z-10 hover:scale-125 focus-visible:z-10 focus-visible:scale-125 ${
                          isSelected ? "z-10 scale-125" : ""
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Active Day Tooltip Strip + Less/More Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3 text-[11px]">
        <div
          role="status"
          aria-live="polite"
          className="indic-text font-tabular-mono min-h-[20px] text-[var(--ink-secondary)]"
        >
          {activeDay ? (
            activeDay.expenseCount === 0 ? (
              <span>
                <strong className="text-[var(--ink)]">{formatDate(activeDay.date)}</strong> ·{" "}
                {t.heatmapEmpty}
              </span>
            ) : (
              <span>
                <strong className="text-[var(--ink)]">{formatDate(activeDay.date)}</strong> ·{" "}
                {tFormat(t.heatmapTooltipSpent, {
                  spent: formatInr(activeDay.spentInr),
                  cap: formatInr(activeDay.capInr),
                })}{" "}
                ·{" "}
                <span
                  className={
                    activeDay.spentInr > activeDay.capInr
                      ? "font-semibold text-[var(--vermilion-ink)]"
                      : "font-semibold text-[var(--green-ink)]"
                  }
                >
                  {activeDay.spentInr > activeDay.capInr
                    ? t.heatmapTooltipOver
                    : tFormat(t.heatmapTooltipSaved, { saved: formatInr(activeDay.savedInr) })}
                </span>{" "}
                · {tFormat(t.heatmapTooltipEntries, { count: activeDay.expenseCount })}
              </span>
            )
          ) : (
            <span className="text-[var(--ink-muted)]">{t.heatmapHowWeCountBtn}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px] font-medium text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              style={{
                backgroundColor: HEAT_STYLE_VARS[1].bg,
                borderColor: HEAT_STYLE_VARS[1].border,
              }}
              className="h-[11px] w-[11px] rounded-[2px] border"
            />
            <span className="indic-text">{t.heatmapTooltipOver}</span>
          </span>
          <span className="opacity-40" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <span className="indic-text">{t.heatmapLess}</span>
            {([0, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                aria-hidden="true"
                style={{
                  backgroundColor: HEAT_STYLE_VARS[lvl].bg,
                  borderColor: HEAT_STYLE_VARS[lvl].border,
                }}
                className="h-[11px] w-[11px] rounded-[2px] border"
              />
            ))}
            <span className="indic-text">{t.heatmapMore}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
