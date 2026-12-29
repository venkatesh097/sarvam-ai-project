import { ArrowRight, Compass, Home } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import { AppLink } from "./AppLink";

interface NotFoundPageProps {
  t: TranslationKeys;
  pathname: string;
}

export function NotFoundPage({ t, pathname }: NotFoundPageProps) {
  return (
    <div className="mx-auto max-w-lg">
      <article className="ledger-card rounded-xl border-t-[4px] border-t-[var(--vermilion-ink)] p-7 text-center sm:p-10">
        <span
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--vermilion-border)] bg-[var(--vermilion-wash)] text-[var(--vermilion-ink)]"
        >
          <Compass className="h-6 w-6" />
        </span>
        <p className="font-tabular-mono mt-4 text-xs font-bold uppercase tracking-[0.14em] text-[var(--vermilion-ink)]">
          HTTP 404
        </p>
        <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
          {t.notFoundTitle}
        </h1>
        <p className="indic-text mt-2 text-sm text-[var(--ink-secondary)]">
          {t.notFoundSubtitle}
        </p>
        <p className="font-tabular-mono mt-2 inline-block rounded-md border border-[var(--border)] bg-[var(--well)] px-2.5 py-1 text-xs text-[var(--ink-muted)]">
          {pathname}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <AppLink
            to="/app"
            className="indic-text inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--green)] px-5 py-2.5 text-sm font-semibold text-[var(--green-fg)] transition-colors hover:bg-[var(--green-hover)]"
          >
            <span>{t.navApp}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </AppLink>
          <AppLink
            to="/"
            className="indic-text inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--well)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--green-border)] hover:text-[var(--green-ink)]"
          >
            <Home className="h-4 w-4 shrink-0" />
            <span>{t.navHome}</span>
          </AppLink>
        </div>
      </article>
    </div>
  );
}
