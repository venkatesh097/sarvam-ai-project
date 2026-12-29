import { useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2, LogIn, UserPlus } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import type { LoginRequest, RegisterRequest } from "../types/api";

interface EmailAuthFormProps {
  mode: "create-account" | "signin";
  t: TranslationKeys;
  busy: boolean;
  serverError: string | null;
  onClearError: () => void;
  onRegister: (payload: RegisterRequest) => Promise<void>;
  onLogin: (payload: LoginRequest) => Promise<void>;
}

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function EmailAuthForm({
  mode,
  t,
  busy,
  serverError,
  onClearError,
  onRegister,
  onLogin,
}: EmailAuthFormProps) {
  const isCreate = mode === "create-account";
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const liveMismatch =
    isCreate && confirmPassword.length > 0 && password !== confirmPassword;

  const displayedError = localError || serverError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const trimmedEmail = email.trim();
    if (!SIMPLE_EMAIL_REGEX.test(trimmedEmail)) {
      setLocalError(t.authErrInvalidEmail);
      return;
    }

    if (isCreate) {
      if (password.trim().length === 0 || password.length < 8 || password.length > 128) {
        setLocalError(t.authErrPasswordLength);
        return;
      }
      if (password !== confirmPassword) {
        setLocalError(t.authErrPasswordMismatch);
        return;
      }
      await onRegister({
        displayName: displayName.trim() || undefined,
        email: trimmedEmail,
        password,
        confirmPassword,
      });
    } else {
      if (!password) {
        setLocalError(t.authErrMissingCredentials);
        return;
      }
      await onLogin({
        email: trimmedEmail,
        password,
      });
    }
  };

  const inputBaseClass =
    "indic-text h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none transition-colors focus:border-[var(--green-ink)] focus-visible:ring-2 focus-visible:ring-[var(--green-wash)] disabled:opacity-60";

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
      {displayedError && (
        <div
          id="auth-form-error"
          role="alert"
          className="indic-text flex items-start gap-2 rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-wash)] px-3.5 py-2.5 text-xs font-medium text-[var(--vermilion-ink)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{displayedError}</span>
        </div>
      )}

      {isCreate && (
        <div className="space-y-1.5">
          <label
            htmlFor="auth-display-name"
            className="indic-text block text-xs font-semibold text-[var(--ink)]"
          >
            {t.authNameLabel}
          </label>
          <input
            id="auth-display-name"
            name="displayName"
            type="text"
            maxLength={80}
            autoComplete="name"
            disabled={busy}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={t.authNamePlaceholder}
            className={inputBaseClass}
          />
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="auth-email"
          className="indic-text block text-xs font-semibold text-[var(--ink)]"
        >
          {t.authEmailLabel}
        </label>
        <input
          id="auth-email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          disabled={busy}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (localError) setLocalError(null);
            if (serverError) onClearError();
          }}
          placeholder="you@gmail.com"
          aria-invalid={Boolean(displayedError && localError === t.authErrInvalidEmail)}
          aria-describedby={displayedError ? "auth-form-error" : undefined}
          className={inputBaseClass}
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="auth-password"
          className="indic-text block text-xs font-semibold text-[var(--ink)]"
        >
          {t.authPasswordLabel}
        </label>
        <div className="relative">
          <input
            id="auth-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            maxLength={128}
            autoComplete={isCreate ? "new-password" : "current-password"}
            disabled={busy}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (localError) setLocalError(null);
              if (serverError) onClearError();
            }}
            aria-invalid={Boolean(localError === t.authErrPasswordLength)}
            aria-describedby={
              isCreate ? "auth-password-helper" : displayedError ? "auth-form-error" : undefined
            }
            className={`${inputBaseClass} pr-11`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
            title={showPassword ? t.authHidePassword : t.authShowPassword}
            className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-lg text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {isCreate && (
          <p id="auth-password-helper" className="indic-text text-[11px] text-[var(--ink-muted)]">
            {t.authPasswordHelper}
          </p>
        )}
      </div>

      {isCreate && (
        <div className="space-y-1.5">
          <label
            htmlFor="auth-confirm-password"
            className="indic-text block text-xs font-semibold text-[var(--ink)]"
          >
            {t.authConfirmPasswordLabel}
          </label>
          <div className="relative">
            <input
              id="auth-confirm-password"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              required
              maxLength={128}
              autoComplete="new-password"
              disabled={busy}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (localError) setLocalError(null);
                if (serverError) onClearError();
              }}
              aria-invalid={liveMismatch || localError === t.authErrPasswordMismatch}
              aria-describedby={liveMismatch ? "auth-confirm-mismatch" : undefined}
              className={`${inputBaseClass} pr-11 ${
                liveMismatch ? "border-[var(--vermilion-ink)] focus:border-[var(--vermilion-ink)]" : ""
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? t.authHidePassword : t.authShowPassword}
              title={showConfirm ? t.authHidePassword : t.authShowPassword}
              className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-lg text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {liveMismatch && (
            <p
              id="auth-confirm-mismatch"
              role="alert"
              className="indic-text text-[11px] font-medium text-[var(--vermilion-ink)]"
            >
              {t.authErrPasswordMismatch}
            </p>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={busy || liveMismatch}
        className="indic-text inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--green)] px-5 py-2.5 text-sm font-semibold text-[var(--green-fg)] transition-colors hover:bg-[var(--green-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
      >
        {busy ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : isCreate ? (
          <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{isCreate ? t.navCreateAccount : t.navSignIn}</span>
      </button>

      {isCreate && (
        <p className="indic-text text-[11px] leading-relaxed text-[var(--ink-muted)]">
          {t.authNoResetNote}
        </p>
      )}
    </form>
  );
}
