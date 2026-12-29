import { ArrowRight, ChevronDown, Info, Lock, ShieldCheck, UserPlus, LogIn } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import type { AuthStatusResponse } from "../types/api";
import { AppLink } from "./AppLink";
import { GoogleAuthControl } from "./GoogleAuthControl";

interface AuthPageProps {
  mode: "create-account" | "signin";
  t: TranslationKeys;
  theme: "light" | "dark";
  authStatus: AuthStatusResponse | null;
  authBusy: boolean;
  errorMessage: string | null;
  onGoogleCredential: (credential: string) => void;
  onLogout: () => void;
  onContinueToApp: () => void;
}

export function AuthPage({
  mode,
  t,
  theme,
  authStatus,
  authBusy,
  errorMessage,
  onGoogleCredential,
  onLogout,
  onContinueToApp,
}: AuthPageProps) {
  const isCreate = mode === "create-account";
  const isSignedIn = Boolean(authStatus?.authEnabled && authStatus.authenticated && authStatus.user);

  return (
    <div className="mx-auto max-w-xl">
      <article className="ledger-card rounded-xl border-t-[4px] border-t-[var(--green-ink)] p-6 sm:p-9">
        {/* Switching tab strip */}
        <div
          role="tablist"
          aria-label={t.authModeTabsAria}
          className="ledger-well grid grid-cols-2 gap-1 rounded-lg p-1"
        >
          <AppLink
            to="/create-account"
            role="tab"
            aria-selected={isCreate}
            className={`indic-text inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              isCreate
                ? "bg-[var(--green)] text-[var(--green-fg)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--card)] hover:text-[var(--ink)]"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5 shrink-0" />
            <span>{t.navCreateAccount}</span>
          </AppLink>
          <AppLink
            to="/signin"
            role="tab"
            aria-selected={!isCreate}
            className={`indic-text inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              !isCreate
                ? "bg-[var(--green)] text-[var(--green-fg)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--card)] hover:text-[var(--ink)]"
            }`}
          >
            <LogIn className="h-3.5 w-3.5 shrink-0" />
            <span>{t.navSignIn}</span>
          </AppLink>
        </div>

        {/* Heading */}
        <div className="mt-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
            {isCreate ? t.authCreateTitle : t.authSignInTitle}
          </h1>
          <p className="indic-text mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {isCreate ? t.authCreateSubtitle : t.authSignInSubtitle}
          </p>
        </div>

        {/* Error alert */}
        {errorMessage && (
          <div
            role="alert"
            className="indic-text mt-5 rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-wash)] px-3.5 py-2.5 text-xs font-medium text-[var(--vermilion-ink)]"
          >
            {errorMessage}
          </div>
        )}

        {/* Interactive Google Auth Area */}
        <div className="mt-6 space-y-4">
          {authStatus?.authEnabled ? (
            isSignedIn ? (
              <GoogleAuthControl
                t={t}
                authStatus={authStatus}
                theme={theme}
                busy={authBusy}
                onCredential={onGoogleCredential}
                onLogout={onLogout}
                variant="starter"
                onContinue={onContinueToApp}
              />
            ) : (
              <div className="ledger-well flex flex-col items-center justify-center gap-3 rounded-xl px-4 py-6 text-center">
                <p className="indic-text inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--green-ink)]" />
                  <span>Zero passwords — verified Google ID token only</span>
                </p>
                <GoogleAuthControl
                  t={t}
                  authStatus={authStatus}
                  theme={theme}
                  busy={authBusy}
                  onCredential={onGoogleCredential}
                  onLogout={onLogout}
                  variant="starter"
                />
              </div>
            )
          ) : (
            <div className="indic-text flex items-start gap-2.5 rounded-xl border border-[var(--brass-border)] bg-[var(--brass-wash)] px-4 py-3.5 text-xs leading-relaxed text-[var(--brass-ink)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Google Sign-In is currently disabled on this deployment (<code>GOOGLE_CLIENT_ID</code>{" "}
                is not configured). You can still explore the complete workspace immediately in Guest Mode.
              </span>
            </div>
          )}

          {/* Mandatory visible Privacy Policy consent line */}
          <p className="indic-text flex items-start gap-2 text-xs leading-relaxed text-[var(--ink-muted)]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green-ink)]" />
            <span>
              {t.authPrivacyConsentPrefix}{" "}
              <AppLink
                to="/privacy"
                className="font-semibold text-[var(--green-ink)] underline decoration-[var(--green-border)] hover:opacity-85"
              >
                {t.navPrivacy}
              </AppLink>
              .
            </span>
          </p>

          {/* Collapsible quick data-summary note */}
          <details className="group rounded-lg border border-[var(--border)] bg-[var(--well)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
            <summary className="indic-text flex cursor-pointer list-none items-center justify-between gap-2 font-semibold text-[var(--ink)]">
              <span>{t.authDataSummaryToggle}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-2.5 list-disc space-y-1 pl-4 leading-relaxed text-[var(--ink-secondary)]">
              <li>
                Stores only your Google account identifier (<code>google:&lt;sub&gt;</code>), email, display name, profile avatar URL, and login timestamps in PostgreSQL.
              </li>
              <li>
                Uses a signed <code>HttpOnly; SameSite=Lax</code> session cookie (<code>Secure</code> over HTTPS, 7-day expiry).
              </li>
              <li>
                Never requests bank logins, UPI PINs, or card numbers. No third-party ad trackers.
              </li>
            </ul>
          </details>
        </div>

        {/* Guest fallback link */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
          <AppLink
            to="/app"
            className="indic-text inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--card)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--green-border)] hover:bg-[var(--green-wash)] hover:text-[var(--green-ink)] sm:text-sm"
          >
            <span>{t.authContinueGuest}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </AppLink>

          <AppLink
            to={isCreate ? "/signin" : "/create-account"}
            className="indic-text text-xs font-medium text-[var(--ink-secondary)] underline decoration-[var(--border)] hover:text-[var(--green-ink)]"
          >
            {isCreate ? t.authSwitchToSignIn : t.authSwitchToCreate}
          </AppLink>
        </div>
      </article>
    </div>
  );
}
