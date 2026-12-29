import type { ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import type { LanguageOption } from "../types/api";
import type { RouteId } from "../utils/router";
import { AppLink } from "./AppLink";
import { LanguageDropdown } from "./LanguageDropdown";
import { SiteFooter } from "./SiteFooter";

interface SubPageShellProps {
  t: TranslationKeys;
  currentRoute: RouteId;
  languages: LanguageOption[];
  selectedLanguage: string;
  onLanguageChange: (code: string) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  maxWidthClass?: string;
  children: ReactNode;
}

export function SubPageShell({
  t,
  currentRoute,
  languages,
  selectedLanguage,
  onLanguageChange,
  theme,
  onToggleTheme,
  maxWidthClass = "max-w-4xl",
  children,
}: SubPageShellProps) {
  const navItems: { to: string; label: string; route: RouteId }[] = [
    { to: "/", label: t.navHome, route: "home" },
    { to: "/app", label: t.navApp, route: "app" },
    { to: "/faq", label: t.navFaq, route: "faq" },
    { to: "/privacy", label: t.navPrivacy, route: "privacy" },
  ];

  const contentKey =
    currentRoute === "create-account" || currentRoute === "signin"
      ? "auth"
      : currentRoute;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden px-3 py-5 sm:px-6 sm:py-8">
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

      <div className={`relative z-10 mx-auto flex w-full flex-1 flex-col gap-6 ${maxWidthClass}`}>
        <header className="ledger-bar relative z-30 rounded-xl px-3.5 py-3 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <AppLink to="/" className="flex min-w-0 items-center gap-2.5">
              <img
                src="/icon-192.png?v=2"
                alt="Financial Enforcer"
                className="h-9 w-9 shrink-0 object-contain"
              />
              <span className="font-display truncate text-sm font-semibold text-[var(--ink)] sm:text-base">
                {t.appTitle}
              </span>
            </AppLink>

            <div className="flex flex-wrap items-center gap-2">
              <nav aria-label={t.primaryNavAria} className="flex flex-wrap items-center gap-1">
                {navItems.map((item) => {
                  const active = currentRoute === item.route;
                  return (
                    <AppLink
                      key={item.to}
                      to={item.to}
                      aria-current={active ? "page" : undefined}
                      className={`indic-text rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[var(--green-wash)] text-[var(--green-ink)] ring-1 ring-[var(--green-border)]"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--well)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {item.label}
                    </AppLink>
                  );
                })}
              </nav>

              <LanguageDropdown
                languages={languages}
                selectedLanguage={selectedLanguage}
                onLanguageChange={onLanguageChange}
                ariaLabel={t.languageSelectorAria}
                variant="compact"
                align="right"
              />

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === "dark" ? t.themeSwitchToLight : t.themeSwitchToDark}
                title={theme === "dark" ? t.themeSwitchToLight : t.themeSwitchToDark}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--well)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--green-border)] hover:text-[var(--green-ink)]"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </header>

        <main key={contentKey} className="route-enter flex-1">{children}</main>

        <SiteFooter t={t} currentRoute={currentRoute} />
      </div>
    </div>
  );
}
