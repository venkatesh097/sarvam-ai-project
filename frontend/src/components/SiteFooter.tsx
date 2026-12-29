import type { TranslationKeys } from "../i18n/translations";
import type { RouteId } from "../utils/router";
import { AppLink } from "./AppLink";

interface SiteFooterProps {
  t: TranslationKeys;
  currentRoute: RouteId;
  extraBottomPadding?: boolean;
}

export function SiteFooter({
  t,
  currentRoute,
  extraBottomPadding = false,
}: SiteFooterProps) {
  const links: { to: string; label: string; route: RouteId }[] = [
    { to: "/", label: t.navHome, route: "home" },
    { to: "/app", label: t.navApp, route: "app" },
    { to: "/create-account", label: t.navCreateAccount, route: "create-account" },
    { to: "/signin", label: t.navSignIn, route: "signin" },
    { to: "/faq", label: t.navFaq, route: "faq" },
    { to: "/privacy", label: t.navPrivacy, route: "privacy" },
  ];

  return (
    <footer
      className={`passbook-double-rule indic-text pt-5 text-center text-[11px] font-medium text-[var(--ink-muted)] ${
        extraBottomPadding ? "pb-24 sm:pb-20" : "pb-8"
      }`}
    >
      <nav
        aria-label={t.footerNavAria}
        className="mb-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
      >
        {links.map((link) => {
          const active = currentRoute === link.route;
          return (
            <AppLink
              key={link.to}
              to={link.to}
              aria-current={active ? "page" : undefined}
              className={`rounded px-1.5 py-0.5 text-xs transition-colors ${
                active
                  ? "font-semibold text-[var(--green-ink)] underline decoration-[var(--green-border)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--green-ink)] hover:underline"
              }`}
            >
              {link.label}
            </AppLink>
          );
        })}
      </nav>
      <p className="tracking-wide">{t.footerText}</p>
    </footer>
  );
}
