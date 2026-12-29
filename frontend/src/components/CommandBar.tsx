import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { BookOpen, Check, Edit3, Loader2, Moon, Sun, X } from "lucide-react";
import { tFormat, type TranslationKeys } from "../i18n/translations";
import type {
  AuthStatusResponse,
  BudgetSummaryResponse,
  LanguageOption,
  PersonaId,
} from "../types/api";
import { formatInr } from "../utils/audio";
import { extractFirstName } from "../utils/user";
import { AppLink } from "./AppLink";
import { GoogleAuthControl } from "./GoogleAuthControl";
import { LanguageDropdown } from "./LanguageDropdown";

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
  const personaGroupRef = useRef<HTMLDivElement | null>(null);
  const personaBtnRefs = useRef<Partial<Record<PersonaId, HTMLButtonElement | null>>>({});
  const [thumbStyle, setThumbStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measureActivePersona = useCallback(() => {
    const activeBtn = personaBtnRefs.current[selectedPersona];
    if (!activeBtn) return;
    setThumbStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [selectedPersona]);

  useLayoutEffect(() => {
    measureActivePersona();
  }, [measureActivePersona, selectedLanguage]);

  useEffect(() => {
    const group = personaGroupRef.current;
    if (!group || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measureActivePersona);
      return () => window.removeEventListener("resize", measureActivePersona);
    }
    const ro = new ResizeObserver(measureActivePersona);
    ro.observe(group);
    return () => ro.disconnect();
  }, [measureActivePersona]);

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
    <header className="ledger-bar relative z-30 rounded-xl px-3.5 py-3 sm:px-5">
      <div className="flex flex-col gap-3">
        {/* Top masthead row: Seal + Wordmark + Overview / Theme / Google Auth */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AppLink to="/" className="flex min-w-0 items-center gap-3">
            <img
              src="/icon-192.png?v=2"
              alt="Financial Enforcer"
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
                <span>Receipt OCR</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>Voice STT</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>Classifier</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>AI Coach</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>Voice Reply</span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>Live Call</span>
              </p>
            </div>
          </AppLink>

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
            {/* 11-Language Custom Dropdown */}
            <LanguageDropdown
              languages={languages}
              selectedLanguage={selectedLanguage}
              onLanguageChange={onLanguageChange}
              ariaLabel={t.languageSelectorAria}
            />

            <span className="hidden h-5 w-px bg-[var(--border)] sm:block" aria-hidden="true" />

            {/* 3-Persona Sliding Segmented Switch */}
            <div
              ref={personaGroupRef}
              role="group"
              aria-label={t.personaSelectorAria}
              className="relative inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-[var(--card)] p-0.5 ring-1 ring-[var(--border-subtle)]"
            >
              <span
                aria-hidden="true"
                style={{
                  width: `${thumbStyle.width}px`,
                  transform: `translate3d(${thumbStyle.left}px, 0, 0)`,
                }}
                className={`pointer-events-none absolute inset-y-0.5 left-0 rounded-[6px] bg-[var(--green)] shadow-sm motion-reduce:transition-none ${
                  thumbStyle.ready
                    ? "opacity-100 transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    : "opacity-0"
                }`}
              />
              {personaOptions.map((option) => {
                const active = selectedPersona === option.id;
                return (
                  <button
                    key={option.id}
                    ref={(el) => {
                      personaBtnRefs.current[option.id] = el;
                    }}
                    type="button"
                    onClick={() => onPersonaChange(option.id)}
                    aria-pressed={active}
                    className={`indic-text relative z-10 min-h-[34px] shrink-0 whitespace-nowrap rounded-[6px] px-3 py-1 text-[11px] font-semibold transition-colors duration-200 ${
                      active
                        ? `${thumbStyle.ready ? "bg-transparent" : "bg-[var(--green)]"} text-[var(--green-fg)]`
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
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
                className="inline-flex h-8 w-8 items-center justify-center rounded bg-[var(--green)] text-[var(--green-fg)] transition hover:bg-[var(--green-hover)] disabled:opacity-50"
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
