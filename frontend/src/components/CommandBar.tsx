import { useEffect, useState } from "react";
import { BookOpen, Check, Edit3, Globe2, Loader2, Moon, Sun, X } from "lucide-react";
import { tFormat, type TranslationKeys } from "../i18n/translations";
import type {
  AuthStatusResponse,
  BudgetSummaryResponse,
  LanguageOption,
  PersonaId,
} from "../types/api";
import { formatInr } from "../utils/audio";
import { extractFirstName } from "../utils/user";
import { GoogleAuthControl } from "./GoogleAuthControl";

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
  onOpenOverview: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  authStatus: AuthStatusResponse | null;
  authBusy: boolean;
  onGoogleCredential: (credential: string) => void;
  onLogout: () => void;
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
  onOpenOverview,
  theme,
  onToggleTheme,
  authStatus,
  authBusy,
  onGoogleCredential,
  onLogout,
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

  const signedInFirstName =
    authStatus?.authenticated && authStatus.user
      ? extractFirstName(authStatus.user.displayName)
      : null;

  return (
    <header className="ledger-bar rounded-xl px-3.5 py-3 sm:px-5">
      <div className="flex flex-col gap-3">
        {/* Top masthead row: Seal + Wordmark + Overview / Theme / Google Auth */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/icon-192.png?v=2"
              alt="Sarvam AI Financial Enforcer"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-base font-semibold leading-tight tracking-tight text-[var(--ink)] sm:text-lg">
                  {t.appTitle}
                </h1>
                {signedInFirstName && (
                  <span className="indic-text rounded-full border border-[var(--green-border)] bg-[var(--green-wash)] px-2 py-0.5 text-[10px] font-semibold text-[var(--green-ink)]">
                    {tFormat(t.welcomeUser, { name: signedInFirstName })}
                  </span>
                )}
              </div>
              <p className="mt-0.5 inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-medium tracking-wide text-[var(--ink-muted)] sm:text-[11px]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--green-ink)]" aria-hidden="true" />
                <span>Document AI</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>Saaras v4</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>Prism</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>105B</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>Bulbul v4</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>Voice Agents</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenOverview}
              className="indic-text inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--well)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--green-border)] hover:bg-[var(--green-wash)] hover:text-[var(--green-ink)]"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>{t.overviewBtn}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? t.themeSwitchToLight : t.themeSwitchToDark}
              title={theme === "dark" ? t.themeSwitchToLight : t.themeSwitchToDark}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--well)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--green-border)] hover:bg-[var(--green-wash)] hover:text-[var(--green-ink)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <GoogleAuthControl
              t={t}
              authStatus={authStatus}
              theme={theme}
              busy={authBusy}
              onCredential={onGoogleCredential}
              onLogout={onLogout}
            />
          </div>
        </div>

        {/* Ledger Control Dock */}
        <div className="ledger-well flex flex-wrap items-center justify-between gap-2 rounded-lg p-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* 11-Language Selector */}
            <label className="flex min-h-[36px] items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[var(--ink-secondary)] transition-colors hover:bg-[var(--card)] focus-within:bg-[var(--card)]">
              <Globe2 className="h-4 w-4 shrink-0 text-[var(--green-ink)]" />
              <span className="sr-only">{t.languageSelectorAria}</span>
              <select
                value={selectedLanguage}
                onChange={(e) => onLanguageChange(e.target.value)}
                aria-label={t.languageSelectorAria}
                className="indic-text max-w-[185px] cursor-pointer rounded bg-transparent pr-1 text-xs font-semibold text-[var(--ink)] outline-none sm:max-w-[220px]"
              >
                {languages.map((lang) => (
                  <option
                    key={lang.code}
                    value={lang.code}
                    className="bg-[var(--card)] text-[var(--ink)]"
                  >
                    {lang.nativeName} — {lang.name}
                  </option>
                ))}
              </select>
            </label>

            <span className="hidden h-5 w-px bg-[var(--border)] sm:block" aria-hidden="true" />

            {/* 3-Persona Segmented Switch */}
            <div
              role="group"
              aria-label={t.personaSelectorAria}
              className="inline-flex flex-wrap items-center gap-0.5 rounded-md bg-[var(--card)] p-0.5 ring-1 ring-[var(--border-subtle)]"
            >
              {personaOptions.map((option) => {
                const active = selectedPersona === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onPersonaChange(option.id)}
                    aria-pressed={active}
                    className={`indic-text min-h-[34px] rounded-[5px] px-2.5 py-1 text-[11px] font-semibold transition-colors duration-150 ${
                      active
                        ? "bg-[var(--green)] text-white"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--well)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inline Daily Budget Cap Editor */}
          {editingBudget ? (
            <form
              onSubmit={handleSave}
              className="animate-enter flex items-center gap-1 rounded-md border border-[var(--green)] bg-[var(--card)] px-2 py-0.5"
            >
              <span className="font-tabular-mono text-xs font-bold text-[var(--green-ink)]">₹</span>
              <input
                type="number"
                min="0"
                step="10"
                value={draftLimit}
                onChange={(e) => setDraftLimit(e.target.value)}
                aria-label={t.dailyCapInputAria}
                className="font-tabular-mono w-20 rounded bg-transparent px-1 text-sm font-bold text-[var(--ink)] outline-none"
                autoFocus
              />
              <button
                type="submit"
                disabled={budgetSaving}
                className="inline-flex h-8 w-8 items-center justify-center rounded bg-[var(--green)] text-white transition hover:bg-[var(--green-hover)] disabled:opacity-50"
                title={t.save}
                aria-label={t.save}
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
                className="inline-flex h-8 w-8 items-center justify-center rounded bg-[var(--well)] text-[var(--ink-secondary)] transition hover:bg-[var(--well-hover)] hover:text-[var(--ink)]"
                title={t.cancel}
                aria-label={t.cancel}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setEditingBudget(true)}
              className="group inline-flex min-h-[36px] items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-xs transition-colors hover:border-[var(--green-border)] hover:bg-[var(--green-wash)]"
              title={t.dailyCapEditTitle}
            >
              <span className="indic-text text-[var(--ink-muted)]">{t.dailyCap}</span>
              <span className="font-tabular-mono font-bold text-[var(--ink)]">
                {budget ? formatInr(budget.dailyLimitInr) : "₹500"}
              </span>
              <Edit3 className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition group-hover:text-[var(--green-ink)]" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
