import {
  ArrowRight,
  Brain,
  Mic,
  Moon,
  Phone,
  ScanText,
  ShieldCheck,
  Sparkles,
  Sun,
  Volume2,
} from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import type { AuthStatusResponse, LanguageOption } from "../types/api";
import { AppLink } from "./AppLink";
import { GoogleAuthControl } from "./GoogleAuthControl";
import { SiteFooter } from "./SiteFooter";

interface StarterScreenProps {
  t: TranslationKeys;
  languages: LanguageOption[];
  selectedLanguage: string;
  onLanguageChange: (code: string) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  authStatus: AuthStatusResponse | null;
  authBusy: boolean;
  onGoogleCredential: (credential: string) => void;
  onLogout: () => void;
  onEnterWorkspace: () => void;
  onJumpToJudgeMode: () => void;
}

export function StarterScreen({
  t,
  languages,
  selectedLanguage,
  onLanguageChange,
  theme,
  onToggleTheme,
  authStatus,
  authBusy,
  onGoogleCredential,
  onLogout,
  onEnterWorkspace,
  onJumpToJudgeMode,
}: StarterScreenProps) {
  const isSignedIn = Boolean(authStatus?.authenticated && authStatus.user);
  const googleEnabled = Boolean(authStatus?.googleAuthEnabled ?? authStatus?.authEnabled);

  const capabilities = [
    { name: "Receipt OCR", desc: t.starterCapDocAi, icon: ScanText, color: "text-[var(--green-ink)]" },
    { name: "Voice STT", desc: t.starterCapSaaras, icon: Mic, color: "text-[var(--teal-ink)]" },
    { name: "Classifier", desc: t.starterCapPrism, icon: ShieldCheck, color: "text-[var(--brass-ink)]" },
    { name: "AI Coach", desc: t.starterCapChat, icon: Brain, color: "text-[var(--vermilion-ink)]" },
    { name: "Voice Reply", desc: t.starterCapBulbul, icon: Volume2, color: "text-[var(--green-ink)]" },
    { name: "Live Call", desc: t.starterCapVoiceAgents, icon: Phone, color: "text-[var(--indigo-ink)]" },
  ];

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden px-3 py-8 sm:px-6 sm:py-12">
      <div className="ledger-grid" aria-hidden="true" />
      <div className="parallax-layer" aria-hidden="true">
        <span className="parallax-rupee">₹</span>
        <svg className="parallax-corner-seal" viewBox="0 0 120 120" fill="none">
          <polygon
            points="38,8 82,8 112,38 112,82 82,112 38,112 8,82 8,38"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <polygon
            points="44,20 76,20 100,44 100,76 76,100 44,100 20,76 20,44"
            stroke="currentColor"
            strokeWidth="1"
            strokeOpacity="0.6"
          />
        </svg>
      </div>

      <main className="animate-enter relative z-10 w-full max-w-4xl">
        <article className="ledger-card rounded-xl border-t-[4px] border-t-[var(--green-ink)] p-6 sm:p-10 lg:p-12">
          {/* Editorial masthead rule */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-5">
            <div className="flex items-center gap-3">
              <img
                src="/icon-192.png?v=2"
                alt="Financial Enforcer"
                className="h-10 w-10 shrink-0 object-contain"
              />
              <span className="font-tabular-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                IST · INR
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <nav aria-label={t.primaryNavAria} className="hidden items-center gap-1 sm:flex">
                <AppLink
                  to="/faq"
                  className="indic-text rounded-md px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--well)] hover:text-[var(--green-ink)]"
                >
                  {t.navFaq}
                </AppLink>
                <AppLink
                  to="/privacy"
                  className="indic-text rounded-md px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--well)] hover:text-[var(--green-ink)]"
                >
                  {t.navPrivacy}
                </AppLink>
              </nav>
              <span className="indic-text rounded-full border border-[var(--green-border)] bg-[var(--green-wash)] px-3 py-1 text-[11px] font-semibold text-[var(--green-ink)]">
                {t.noMicBadge}
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === "dark" ? t.themeSwitchToLight : t.themeSwitchToDark}
                title={theme === "dark" ? t.themeSwitchToLight : t.themeSwitchToDark}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--well)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--green-border)] hover:text-[var(--green-ink)]"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Display Headline & Clear Resolution Purpose */}
          <div className="mt-7 sm:mt-8">
            <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[var(--ink)] sm:text-5xl lg:text-[3.5rem]">
              {t.starterHeadline}
            </h1>

            <p className="indic-text mt-3 text-base font-semibold text-[var(--green-ink)] sm:text-lg">
              {t.starterResolutionLine}
            </p>

            <p className="indic-text mt-4 max-w-[65ch] text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              {t.starterSubtitle}
            </p>
          </div>

          {/* Signed-In Profile Card OR Guest + Real Google Sign-In Actions */}
          {isSignedIn ? (
            <div className="mt-7 space-y-3 sm:mt-8">
              <GoogleAuthControl
                t={t}
                authStatus={authStatus}
                theme={theme}
                busy={authBusy}
                onCredential={onGoogleCredential}
                onLogout={onLogout}
                variant="starter"
                onContinue={onEnterWorkspace}
              />
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onJumpToJudgeMode}
                  className="indic-text group inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-1 py-1.5 text-sm font-semibold text-[var(--green-ink)] underline decoration-[var(--green-border)] decoration-1 transition-colors hover:opacity-85"
                >
                  <Sparkles className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
                  <span>{t.starterSecondaryCta}</span>
                </button>
                {authStatus?.user?.email &&
                  authStatus.user.email !== authStatus.user.displayName && (
                    <span className="indic-text text-xs text-[var(--ink-muted)]">
                      {authStatus.user.email}
                    </span>
                  )}
              </div>
            </div>
          ) : (
            <div className="mt-7 space-y-3.5 sm:mt-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <AppLink
                  to="/app"
                  className="indic-text inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-lg bg-[var(--green)] px-6 py-3 text-sm font-semibold text-[var(--green-fg)] transition-colors duration-150 hover:bg-[var(--green-hover)] active:scale-[0.99] sm:text-[15px]"
                >
                  <span>{t.starterPrimaryCta}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </AppLink>

                {googleEnabled && (
                  <GoogleAuthControl
                    t={t}
                    authStatus={authStatus}
                    theme={theme}
                    busy={authBusy}
                    onCredential={onGoogleCredential}
                    onLogout={onLogout}
                    variant="starter"
                  />
                )}
              </div>

              {/* Clean account & info quick links */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <button
                  type="button"
                  onClick={onJumpToJudgeMode}
                  className="indic-text group inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg px-0.5 py-1 text-sm font-semibold text-[var(--green-ink)] underline decoration-[var(--green-border)] decoration-1 transition-colors hover:opacity-85"
                >
                  <Sparkles className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
                  <span>{t.starterSecondaryCta}</span>
                </button>

                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <AppLink
                    to="/create-account"
                    className="indic-text rounded-md border border-[var(--border)] bg-[var(--well)] px-3 py-1.5 text-[var(--ink)] transition-colors hover:border-[var(--green-border)] hover:text-[var(--green-ink)]"
                  >
                    {t.navCreateAccount}
                  </AppLink>
                  <AppLink
                    to="/signin"
                    className="indic-text rounded-md border border-[var(--border)] bg-[var(--well)] px-3 py-1.5 text-[var(--ink)] transition-colors hover:border-[var(--green-border)] hover:text-[var(--green-ink)]"
                  >
                    {t.navSignIn}
                  </AppLink>
                </div>
              </div>
            </div>
          )}

          {/* Subtle Guest + Optional Google Sign-In note */}
          <p className="indic-text mt-3 text-xs text-[var(--ink-muted)]">
            {t.authGuestHint}
          </p>

          {/* Ruled 6-Capability Index */}
          <section
            aria-labelledby="starter-capabilities-heading"
            className="mt-8 border-t border-[var(--border)] pt-6"
          >
            <h2
              id="starter-capabilities-heading"
              className="indic-text text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]"
            >
              {t.starterCapabilitiesHeading}
            </h2>

            <dl className="mt-3 grid grid-cols-2 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
              {capabilities.map(({ name, desc, icon: Icon, color }, idx) => (
                <div
                  key={name}
                  className={`flex min-w-0 flex-col justify-between gap-1 py-3 ${
                    idx % 2 === 1 ? "border-l border-[var(--border-subtle)] pl-3" : "pr-3"
                  } sm:border-l-0 sm:px-3 ${
                    idx % 3 === 0 ? "sm:pl-0" : "sm:border-l sm:border-[var(--border-subtle)]"
                  } lg:px-3 lg:first:pl-0 lg:last:pr-0`}
                >
                  <dt className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${color}`} aria-hidden="true" />
                    <span className="truncate">{name}</span>
                  </dt>
                  <dd className="indic-text text-[11px] leading-snug text-[var(--ink-muted)]">
                    {desc}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Interactive 11-Language Pill Strip */}
          <section aria-labelledby="starter-languages-heading" className="mt-6">
            <h2
              id="starter-languages-heading"
              className="indic-text text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]"
            >
              {t.starterLanguagesHeading}
            </h2>
            <div
              role="group"
              aria-label={t.languageSelectorAria}
              className="mt-2.5 flex flex-wrap gap-1.5"
            >
              {languages.map((lang) => {
                const active = lang.code === selectedLanguage;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onLanguageChange(lang.code)}
                    aria-pressed={active}
                    className={`indic-text min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? "border-[var(--green)] bg-[var(--green)] text-[var(--green-fg)]"
                        : "border-[var(--border)] bg-[var(--well)] text-[var(--ink)] hover:border-[var(--green-border)] hover:bg-[var(--green-wash)] hover:text-[var(--green-ink)]"
                    }`}
                  >
                    {lang.nativeName}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="mt-8">
            <SiteFooter t={t} currentRoute="home" />
          </div>
        </article>
      </main>
    </div>
  );
}
