import { useEffect, useRef, useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { tFormat, type TranslationKeys } from "../i18n/translations";
import type { AuthStatusResponse } from "../types/api";
import { extractFirstName } from "../utils/user";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: "standard" | "icon";
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      logo_alignment?: "left" | "center";
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

// Module-level GIS singleton guards so multiple mounts (StarterScreen + CommandBar)
// never duplicate google.accounts.id.initialize() or attach stale callbacks.
let initializedClientId: string | null = null;
let latestCredentialHandler: ((credential: string) => void) | null = null;

interface GoogleAuthControlProps {
  t: TranslationKeys;
  authStatus: AuthStatusResponse | null;
  theme: "light" | "dark";
  busy: boolean;
  onCredential: (credential: string) => void;
  onLogout: () => void;
  variant?: "compact" | "starter";
  onContinue?: () => void;
}

export function GoogleAuthControl({
  t,
  authStatus,
  theme,
  busy,
  onCredential,
  onLogout,
  variant = "compact",
  onContinue,
}: GoogleAuthControlProps) {
  const btnContainerRef = useRef<HTMLDivElement | null>(null);
  const [avatarBroken, setAvatarBroken] = useState(false);

  latestCredentialHandler = onCredential;

  useEffect(() => {
    setAvatarBroken(false);
  }, [authStatus?.user?.pictureUrl]);

  const googleEnabled = Boolean(authStatus?.googleAuthEnabled ?? authStatus?.authEnabled);

  useEffect(() => {
    if (!googleEnabled || authStatus?.authenticated || !authStatus?.clientId) {
      return;
    }

    let cancelled = false;
    let pollTimer: number | null = null;
    const clientId = authStatus.clientId;

    const tryRender = (): boolean => {
      if (cancelled || !btnContainerRef.current) return false;
      const gsi = window.google?.accounts?.id;
      if (!gsi) return false;

      if (initializedClientId !== clientId) {
        gsi.initialize({
          client_id: clientId,
          callback: (res) => {
            if (res.credential && latestCredentialHandler) {
              latestCredentialHandler(res.credential);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        initializedClientId = clientId;
      }

      btnContainerRef.current.innerHTML = "";
      gsi.renderButton(btnContainerRef.current, {
        type: "standard",
        theme: theme === "dark" ? "filled_black" : "outline",
        size: variant === "starter" ? "large" : "medium",
        text: variant === "starter" ? "continue_with" : "signin_with",
        shape: "pill",
        logo_alignment: "left",
      });
      return true;
    };

    if (!tryRender()) {
      let attempts = 0;
      pollTimer = window.setInterval(() => {
        attempts += 1;
        if (tryRender() || attempts >= 25) {
          if (pollTimer !== null) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
        }
      }, 250);
    }

    return () => {
      cancelled = true;
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
    };
  }, [googleEnabled, authStatus?.authenticated, authStatus?.clientId, theme, variant]);

  if (authStatus?.authenticated && authStatus.user) {
    const label = authStatus.user.displayName || authStatus.user.email || "";
    const firstName = extractFirstName(authStatus.user.displayName);
    const displayLabel = label || t.authSignedInFallback;
    const initial = displayLabel.trim().charAt(0).toUpperCase() || "G";

    if (variant === "starter") {
      return (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--well)] px-3.5 py-2.5">
          {authStatus.user.pictureUrl && !avatarBroken ? (
            <img
              src={authStatus.user.pictureUrl}
              alt={displayLabel}
              referrerPolicy="no-referrer"
              onError={() => setAvatarBroken(true)}
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-[var(--border)]"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--green)] text-sm font-bold text-[var(--green-fg)]"
            >
              {initial}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="indic-text truncate text-xs text-[var(--ink-muted)]">
              {tFormat(t.authSignedInAs, { name: displayLabel })}
            </p>
            <p className="truncate text-sm font-semibold text-[var(--ink)]">
              {firstName ? tFormat(t.welcomeUser, { name: firstName }) : displayLabel}
            </p>
          </div>
          {onContinue && (
            <button
              type="button"
              onClick={onContinue}
              className="indic-text inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[var(--green)] px-4 py-2 text-xs font-semibold text-[var(--green-fg)] transition-colors hover:bg-[var(--green-hover)] active:scale-[0.99] sm:text-sm"
            >
              {firstName
                ? tFormat(t.authContinueAs, { name: firstName })
                : t.starterPrimaryCta}
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            disabled={busy}
            className="indic-text inline-flex min-h-[34px] items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--ink-muted)] underline decoration-[var(--border-strong)] transition-colors hover:text-[var(--vermilion-ink)] disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            <span>{t.authSignOut}</span>
          </button>
        </div>
      );
    }

    return (
      <div className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] py-0.5 pl-1 pr-1.5">
        {authStatus.user.pictureUrl && !avatarBroken ? (
          <img
            src={authStatus.user.pictureUrl}
            alt={displayLabel}
            referrerPolicy="no-referrer"
            onError={() => setAvatarBroken(true)}
            className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-[var(--border)]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--green)] text-xs font-bold text-[var(--green-fg)]"
          >
            {initial}
          </span>
        )}
        <span className="max-w-[110px] truncate text-xs font-semibold text-[var(--ink)] sm:max-w-[130px]">
          {firstName || displayLabel}
        </span>
        <button
          type="button"
          onClick={onLogout}
          disabled={busy}
          title={t.authSignOut}
          aria-label={t.authSignOut}
          className="indic-text inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--vermilion-wash)] hover:text-[var(--vermilion-ink)] disabled:opacity-50"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">{t.authSignOut}</span>
        </button>
      </div>
    );
  }

  if (!googleEnabled) {
    return null;
  }

  return (
    <div
      style={{ colorScheme: theme }}
      className={`inline-flex max-w-full items-center overflow-hidden rounded-full ${
        theme === "dark" ? "bg-[#131314]" : "bg-transparent"
      } ${
        variant === "starter" ? "min-h-[44px]" : "min-h-[36px]"
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
      aria-label={t.authSignInGoogle}
    >
      <div
        ref={btnContainerRef}
        style={{ colorScheme: theme }}
        className={variant === "starter" ? "min-h-[40px]" : "min-h-[32px]"}
      />
    </div>
  );
}
