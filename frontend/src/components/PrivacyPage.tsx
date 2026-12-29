import { ShieldCheck } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import { AppLink } from "./AppLink";

// Customize this placeholder email before public launch if needed.
export const PRIVACY_CONTACT_EMAIL = "privacy@your-domain.example";

interface PrivacyPageProps {
  t: TranslationKeys;
  selectedLanguage: string;
}

export function PrivacyPage({ t, selectedLanguage }: PrivacyPageProps) {
  return (
    <article className="ledger-card rounded-xl border-t-[4px] border-t-[var(--green-ink)] p-6 sm:p-9">
      <div className="border-b border-[var(--border)] pb-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--green-ink)]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{t.navPrivacy}</span>
        </div>
        <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {t.privacyTitle}
        </h1>
        <p className="indic-text mt-2 text-sm text-[var(--ink-secondary)]">
          {t.privacySubtitle}
        </p>
        <p className="font-tabular-mono mt-2 text-xs font-medium text-[var(--ink-muted)]">
          Effective date: December 29, 2026
        </p>
        {selectedLanguage !== "en-IN" && (
          <p className="indic-text mt-2 text-xs font-medium text-[var(--ink-muted)]">
            {t.englishReferenceNote}
          </p>
        )}
      </div>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            1. Guest Mode vs. Signed-In Google Account Data
          </h2>
          <p>
            <strong>Guest Mode:</strong> You can use the entire workspace without signing in. Entries created in Guest Mode live inside a shared sandbox and can be cleared at any time using the <em>Clear Entries</em> button. Do not upload sensitive personal documents in Guest Mode.
          </p>
          <p>
            <strong>Google Sign-In Account:</strong> When you choose to create an account or sign in with Google, we verify your Google ID token on the server and store only the following profile fields in PostgreSQL:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li><code>user_id</code> — prefixed Google subject identifier (<code>google:&lt;sub&gt;</code>)</li>
            <li><code>email</code> — verified Google email address</li>
            <li><code>display_name</code> — from your Google token (<code>name</code> / <code>given_name</code>)</li>
            <li><code>picture_url</code> — optional HTTPS avatar URL</li>
            <li><code>created_at</code> and <code>last_login_at</code> timestamps</li>
          </ul>
          <p>
            Your logged expenses, daily budget cap, and 365-day discipline streak are scoped strictly to your authenticated <code>user_id</code>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            2. Cookies &amp; Browser Local Storage
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Session cookie:</strong> A signed, <code>HttpOnly</code>, <code>SameSite=Lax</code> cookie (<code>Secure</code> over HTTPS), valid for up to 7 days. It is used solely to keep your Google session signed in.
            </li>
            <li>
              <strong>Local storage preferences:</strong> Your browser stores your light/dark theme, selected UI language, and enforcer persona locally on your device.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            3. Receipt Images, Voice Clips &amp; AI Processing
          </h2>
          <p>
            When you upload a receipt image or PDF, our backend computes a <strong>SHA-256 hash</strong> of the file bytes and stores that hash to power the Duplicate Shield (<code>HTTP 409</code>) so duplicate receipts are blocked before consuming OCR quota. Receipt files, voice audio clips, and text queries are forwarded server-side to our AI processing services—for <strong>Receipt OCR</strong>, <strong>Speech-to-Text</strong>, <strong>Spending Classification</strong>, <strong>AI Coaching</strong>, <strong>Voice Synthesis</strong>, and <strong>Live Voice Calls</strong>—to extract amounts, classify categories, generate enforcement feedback, and synthesize speech.
          </p>
          <p>
            <strong>Never requested:</strong> This application never asks for bank account logins, net-banking passwords, UPI PINs, OTPs, CVVs, or card numbers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            4. Security, Tracking &amp; Key Isolation
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>We do <strong>not</strong> use third-party advertising trackers or sell personal data.</li>
            <li>
              Internal service credentials and third-party AI API keys stay strictly server-side behind authenticated backend proxies—never exposed in frontend bundles.
            </li>
            <li>
              Standard HTTP security headers (CSP, <code>X-Content-Type-Options: nosniff</code>, <code>X-Frame-Options: DENY</code>, <code>Cross-Origin-Opener-Policy: same-origin-allow-popups</code>, <code>Permissions-Policy: microphone=(self)</code>, and HSTS on HTTPS) are enabled on responses.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            5. Your Controls &amp; Contact
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li><strong>Sign Out:</strong> Clears your session cookie immediately and returns you to Guest Mode.</li>
            <li><strong>Clear Entries:</strong> Wipes entries in the Guest Mode sandbox and resets the daily cap to ₹500.</li>
            <li>
              <strong>Revoke Google Access:</strong> Remove app access at any time from your Google Account under <em>Security → Third-party apps &amp; services</em>.
            </li>
            <li>
              <strong>Questions or deletion requests:</strong> Email{" "}
              <a
                href={`mailto:${PRIVACY_CONTACT_EMAIL}`}
                className="font-semibold text-[var(--green-ink)] underline decoration-[var(--green-border)] hover:opacity-85"
              >
                {PRIVACY_CONTACT_EMAIL}
              </a>
              .
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-[var(--brass-border)] bg-[var(--brass-wash)] p-4 text-xs leading-relaxed text-[var(--brass-ink)]">
          <strong>Disclaimer:</strong> Financial Enforcer is an educational and personal budgeting tool. AI-generated categorizations, regret scores, roasts, and Impulse Court verdicts are for entertainment and awareness only and do <strong>not</strong> constitute licensed financial, tax, or investment advice.
        </section>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-5">
        <AppLink
          to="/app"
          className="indic-text inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[var(--green)] px-5 py-2 text-sm font-semibold text-[var(--green-fg)] transition-colors hover:bg-[var(--green-hover)]"
        >
          {t.starterPrimaryCta}
        </AppLink>
        <AppLink
          to="/faq"
          className="indic-text inline-flex min-h-[42px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--well)] px-4 py-2 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--green-border)] hover:text-[var(--green-ink)]"
        >
          {t.navFaq}
        </AppLink>
      </div>
    </article>
  );
}
