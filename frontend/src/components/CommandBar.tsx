import { useEffect, useState } from "react";
import { Check, Edit3, Globe2, Loader2, Shield, X } from "lucide-react";
import type { BudgetSummaryResponse, LanguageOption } from "../types/api";
import { formatInr } from "../utils/audio";

interface CommandBarProps {
  languages: LanguageOption[];
  selectedLanguage: string;
  onLanguageChange: (code: string) => void;
  budget: BudgetSummaryResponse | null;
  onUpdateBudget: (newLimitInr: number) => Promise<boolean>;
  budgetSaving: boolean;
}

export function CommandBar({
  languages,
  selectedLanguage,
  onLanguageChange,
  budget,
  onUpdateBudget,
  budgetSaving,
}: CommandBarProps) {
  const [editingBudget, setEditingBudget] = useState(false);
  const [draftLimit, setDraftLimit] = useState("500");

  useEffect(() => {
    if (budget && !editingBudget) {
      setDraftLimit(String(budget.dailyLimitInr));
    }
  }, [budget, editingBudget]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseFloat(draftLimit);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    const ok = await onUpdateBudget(Math.round(parsed * 100) / 100);
    if (ok) {
      setEditingBudget(false);
    }
  };

  return (
    <header className="glass-card rounded-2xl px-4 py-3.5 sm:px-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand + 5-model badge */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-rose-500/20 ring-1 ring-emerald-400/30">
            <Shield className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
              Sarvam AI Financial Enforcer
            </h1>
            <p className="mt-0.5 inline-flex flex-wrap items-center gap-x-1.5 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 ring-1 ring-slate-700/80">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Document AI • Saaras v4 • Prism • 105B • Bulbul v4
            </p>
          </div>
        </div>

        {/* Right controls: 11-Language selector + Inline Daily Budget Cap */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Language Selector */}
          <label className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-300 transition hover:border-emerald-500/50">
            <Globe2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="sr-only">Enforcement language</span>
            <select
              value={selectedLanguage}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="indic-text max-w-[190px] bg-transparent pr-1 text-xs font-medium text-white outline-none sm:text-sm"
            >
              {languages.map((lang) => (
                <option
                  key={lang.code}
                  value={lang.code}
                  className="bg-slate-900 text-slate-100"
                >
                  {lang.nativeName} — {lang.name}
                </option>
              ))}
            </select>
          </label>

          {/* Inline Daily Budget Cap Editor */}
          {editingBudget ? (
            <form
              onSubmit={handleSave}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-slate-900/95 px-2.5 py-1"
            >
              <span className="text-xs font-semibold text-emerald-400">₹</span>
              <input
                type="number"
                min="0"
                step="10"
                value={draftLimit}
                onChange={(e) => setDraftLimit(e.target.value)}
                aria-label="Daily budget cap in INR"
                className="w-20 bg-transparent text-sm font-semibold text-white outline-none"
                autoFocus
              />
              <button
                type="submit"
                disabled={budgetSaving}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 transition hover:bg-emerald-500/30 disabled:opacity-50"
                title="Save daily budget"
              >
                {budgetSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingBudget(false);
                  if (budget) setDraftLimit(String(budget.dailyLimitInr));
                }}
                disabled={budgetSaving}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                title="Cancel"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setEditingBudget(true)}
              className="group flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs transition hover:border-emerald-500/50"
              title="Click to edit daily budget cap"
            >
              <span className="text-slate-400">Daily Cap</span>
              <span className="font-bold text-white">
                {budget ? formatInr(budget.dailyLimitInr) : "₹500"}
              </span>
              <Edit3 className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-emerald-400" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
