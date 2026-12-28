import { useEffect, useRef, useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import type { AuthStatusResponse } from "../types/api";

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

interface GoogleAuthControlProps {
  t: TranslationKeys;
  authStatus: AuthStatusResponse | null;
  theme: "light" | "dark";
  busy: boolean;
  onCredential: (credential: string) => void;
  onLogout: () => void;
}

export function GoogleAuthControl({
  t,
  authStatus,
  theme,
  busy,
  onCredential,
  onLogout,
}: GoogleAuthControlProps) {
  const btnContainerRef = useRef<HTMLDivElement | null>(null);
  const onCredentialRef = useRef(onCredential);
  const [avatarBroken, setAvatarBroken] = useState(false);

  onCredentialRef.current = onCredential;

  useEffect(() => {
    setAvatarBroken(false);
  }, [authStatus?.user?.pictureUrl]);

  useEffect(() => {
    if (!authStatus?.authEnabled || authStatus.authenticated || !authStatus.clientId) {
      return;
    }

    let cancelled = false;
    let pollTimer: number | null = null;
    const clientId = authStatus.clientId;

    const tryRender = (): boolean => {
      if (cancelled || !btnContainerRef.current) return false;
      const gsi = window.google?.accounts?.id;
      if (!gsi) return false;

      btnContainerRef.current.innerHTML = "";
      gsi.initialize({
        client_id: clientId,
        callback: (res) => {
          if (res.credential) {
            onCredentialRef.current(res.credential);
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      gsi.renderButton(btnContainerRef.current, {
        type: "standard",
        theme: theme === "dark" ? "filled_black" : "outline",
        size: "medium",
        text: "signin_with",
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
  }, [authStatus?.authEnabled, authStatus?.authenticated, authStatus?.clientId, theme]);

  if (!authStatus?.authEnabled) {
    return null;
  }

  if (authStatus.authenticated && authStatus.user) {
    const label = authStatus.user.displayName || authStatus.user.email || "Google";
    const initial = label.trim().charAt(0).toUpperCase() || "G";

    return (
      <div className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] py-0.5 pl-1 pr-1.5">
        {authStatus.user.pictureUrl && !avatarBroken ? (
          <img
            src={authStatus.user.pictureUrl}
            alt={label}
            referrerPolicy="no-referrer"
            onError={() => setAvatarBroken(true)}
            className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-[var(--border)]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--green)] text-xs font-bold text-white"
          >
            {initial}
          </span>
        )}
        <span className="max-w-[110px] truncate text-xs font-semibold text-[var(--ink)] sm:max-w-[130px]">
          {label}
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

  return (
    <div
      className="inline-flex min-h-[36px] items-center"
      aria-label={t.authSignInGoogle}
    >
      <div ref={btnContainerRef} className="min-h-[32px]" />
    </div>
  );
}
