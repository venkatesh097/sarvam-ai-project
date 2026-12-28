import { useEffect, useState } from "react";
import { Check, Edit3, Globe2, Loader2, Shield, X } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import type { BudgetSummaryResponse, LanguageOption, PersonaId } from "../types/api";
import { formatInr } from "../utils/audio";

interface CommandBarProps {
  t: TranslationKeys;
  languages: LanguageOption[];
  selectedLanguage: string;
  onLanguageChange: (code: string) => void;
  selectedPersona: PersonaId;
  onPersonaChange: (persona: PersonaId) => void;
  budget: BudgetSummaryResponse | null;
  onUpdateBudget: (newLimitInr: number) => Promise<boolean>;
  budgetSaving: boolean;
}

export function CommandBar({
  t,
  languages,
  selectedLanguage,
  onLanguageChange,
  selectedPersona,
  onPersonaChange,
  budget,
  onUpdateBudget,
  budgetSaving,
}: CommandBarProps) {
  const personaOptions: { id: PersonaId; label: string }[] = [
    { id: "strict_ca", label: t.personaStrictCa },
    { id: "indian_parent", label: t.personaIndianParent },
    { id: "sarcastic_friend", label: t.personaSarcasticFriend },
  ];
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
    <header className="glass-card rounded-2xl p-3.5 sm:px-5 sm:py-3.5">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand + 6-model badge */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/25 via-cyan-500/15 to-rose-500/15 ring-1 ring-emerald-400/35 shadow-[0_0_28px_-8px_rgba(16,185,129,0.75)] sm:h-11 sm:w-11">
            <Shield className="h-5 w-5 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <h1 className="indic-text text-base font-bold tracking-tight text-white sm:text-lg">
              {t.appTitle}
            </h1>
            <p className="mt-0.5 inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-full bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              <span>Document AI</span>
              <span className="text-slate-600">•</span>
              <span>Saaras v4</span>
              <span className="text-slate-600">•</span>
              <span>Prism</span>
              <span className="text-slate-600">•</span>
              <span>105B</span>
              <span className="text-slate-600">•</span>
              <span>Bulbul v4</span>
              <span className="text-slate-600">•</span>
              <span>Voice Agents</span>
            </p>
          </div>
        </div>

        {/* Right controls: 11-Language selector + Inline Daily Budget Cap */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Language Selector */}
          <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-slate-300 transition-all duration-200 hover:border-emerald-400/45 hover:bg-black/55 focus-within:border-emerald-400/60">
            <Globe2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="sr-only">{t.languageSelectorAria}</span>
            <select
              value={selectedLanguage}
              onChange={(e) => onLanguageChange(e.target.value)}
              aria-label={t.languageSelectorAria}
              className="indic-text max-w-[210px] cursor-pointer rounded-md bg-transparent pr-1 text-xs font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 sm:max-w-[240px] sm:text-sm"
            >
              {languages.map((lang) => (
                <option
                  key={lang.code}
                  value={lang.code}
                  className="bg-[#0b101b] text-slate-100"
                >
                  {lang.nativeName} — {lang.name}
                </option>
              ))}
            </select>
          </label>

          {/* 3-Persona Pill Switcher */}
          <div
            role="group"
            aria-label={t.personaSelectorAria}
            className="inline-flex flex-wrap items-center gap-0.5 rounded-xl border border-white/10 bg-black/45 p-1"
          >
            {personaOptions.map((option) => {
              const active = selectedPersona === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onPersonaChange(option.id)}
                  aria-pressed={active}
                  className={`indic-text min-h-[36px] rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-200 ${
                    active
                      ? "bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-400/40 shadow-[0_0_16px_-6px_rgba(16,185,129,0.75)]"
                      : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Inline Daily Budget Cap Editor */}
          {editingBudget ? (
            <form
              onSubmit={handleSave}
              className="animate-enter flex items-center gap-1.5 rounded-xl border border-emerald-400/55 bg-black/60 px-2.5 py-1.5 shadow-[0_0_24px_-10px_rgba(16,185,129,0.65)]"
            >
              <span className="text-xs font-bold text-emerald-400">₹</span>
              <input
                type="number"
                min="0"
                step="10"
                value={draftLimit}
                onChange={(e) => setDraftLimit(e.target.value)}
                aria-label={t.dailyCapInputAria}
                className="tabular-nums w-20 rounded-md bg-transparent px-1 text-sm font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
                autoFocus
              />
              <button
                type="submit"
                disabled={budgetSaving}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35 transition hover:bg-emerald-500/30 disabled:opacity-50"
                title={t.save}
                aria-label={t.save}
              >
                {budgetSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingBudget(false);
                  if (budget) setDraftLimit(String(budget.dailyLimitInr));
                }}
                disabled={budgetSaving}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.06] text-slate-300 transition hover:bg-white/[0.12] hover:text-white"
                title={t.cancel}
                aria-label={t.cancel}
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setEditingBudget(true)}
              className="group flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-xs transition-all duration-200 hover:border-emerald-400/45 hover:bg-black/55 active:scale-[0.985]"
              title={t.dailyCapEditTitle}
            >
              <span className="indic-text text-slate-400">{t.dailyCap}</span>
              <span className="tabular-nums font-bold text-white">
                {budget ? formatInr(budget.dailyLimitInr) : "₹500"}
              </span>
              <Edit3 className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:text-emerald-400" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
