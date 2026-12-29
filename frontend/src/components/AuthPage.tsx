import { ArrowRight, ChevronDown, LogIn, ShieldCheck, UserPlus } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import type { AuthStatusResponse, LoginRequest, RegisterRequest } from "../types/api";
import { AppLink } from "./AppLink";
import { EmailAuthForm } from "./EmailAuthForm";
import { GoogleAuthControl } from "./GoogleAuthControl";

interface AuthPageProps {
  mode: "create-account" | "signin";
  t: TranslationKeys;
  theme: "light" | "dark";
  authStatus: AuthStatusResponse | null;
  authBusy: boolean;
  errorMessage: string | null;
  onClearError: () => void;
  onRegister: (payload: RegisterRequest) => Promise<void>;
  onLogin: (payload: LoginRequest) => Promise<void>;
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
  onClearError,
  onRegister,
  onLogin,
  onGoogleCredential,
  onLogout,
  onContinueToApp,
}: AuthPageProps) {
  const isCreate = mode === "create-account";
  const isSignedIn = Boolean(authStatus?.authenticated && authStatus.user);
  const googleEnabled = Boolean(authStatus?.googleAuthEnabled ?? authStatus?.authEnabled);

  return (
    <div className="mx-auto max-w-xl">
      <article className="ledger-card rounded-xl border-t-[4px] border-t-[var(--green-ink)] p-6 sm:p-9">
        {/* Switching tab strip with sliding pill */}
        <div
          role="tablist"
          aria-label={t.authModeTabsAria}
          className="ledger-well relative grid grid-cols-2 rounded-lg p-1"
        >
          <span
            aria-hidden="true"
            style={{
              width: "calc(50% - 4px)",
              transform: isCreate ? "translate3d(4px, 0, 0)" : "translate3d(calc(100% + 4px), 0, 0)",
            }}
            className="pointer-events-none absolute inset-y-1 left-0 rounded-md bg-[var(--green)] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />
          <AppLink
            to="/create-account"
            role="tab"
            aria-selected={isCreate}
            onClick={onClearError}
            className={`indic-text relative z-10 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-200 ${
              isCreate
                ? "text-[var(--green-fg)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5 shrink-0" />
            <span>{t.navCreateAccount}</span>
          </AppLink>
          <AppLink
            to="/signin"
            role="tab"
            aria-selected={!isCreate}
            onClick={onClearError}
            className={`indic-text relative z-10 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-200 ${
              !isCreate
                ? "text-[var(--green-fg)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            <LogIn className="h-3.5 w-3.5 shrink-0" />
            <span>{t.navSignIn}</span>
          </AppLink>
        </div>

        <div
          key={mode}
          className={isCreate ? "tab-slide-from-left" : "tab-slide-from-right"}
        >
        {/* Heading */}
        <div className="mt-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
            {isCreate ? t.authCreateTitle : t.authSignInTitle}
          </h1>
          <p className="indic-text mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {isCreate ? t.authCreateSubtitle : t.authSignInSubtitle}
          </p>
        </div>

        {/* Auth content */}
        <div className="mt-6 space-y-5">
          {isSignedIn ? (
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
            <>
              <div className="ledger-well rounded-xl p-4 sm:p-5">
                <EmailAuthForm
                  mode={mode}
                  t={t}
                  busy={authBusy}
                  serverError={errorMessage}
                  onClearError={onClearError}
                  onRegister={onRegister}
                  onLogin={onLogin}
                />
              </div>

              {googleEnabled && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" />
                    <span className="indic-text text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                      {t.authOrDivider}
                    </span>
                    <span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" />
                  </div>
                  <div className="flex justify-center">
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
                </div>
              )}
            </>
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
                Stores only your account identifier, email address, display name, optional avatar URL, and login timestamps in PostgreSQL.
              </li>
              <li>
                Email/password accounts store only a salted <code>PBKDF2-SHA256</code> hash (210,000 iterations)—plaintext passwords are never saved or logged.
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
            onClick={onClearError}
            className="indic-text text-xs font-medium text-[var(--ink-secondary)] underline decoration-[var(--border)] hover:text-[var(--green-ink)]"
          >
            {isCreate ? t.authSwitchToSignIn : t.authSwitchToCreate}
          </AppLink>
        </div>
        </div>
      </article>
    </div>
  );
}
