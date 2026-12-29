import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import { AppLink } from "./AppLink";

interface FaqItem {
  id: string;
  question: string;
  answer: React.ReactNode;
}

interface FaqPageProps {
  t: TranslationKeys;
  selectedLanguage: string;
}

export function FaqPage({ t, selectedLanguage }: FaqPageProps) {
  const [openId, setOpenId] = useState<string>("guest-vs-google");

  const items: FaqItem[] = [
    {
      id: "guest-vs-google",
      question: "What is the difference between Guest Mode and a Google Account?",
      answer: (
        <p>
          Guest Mode lets you use every feature immediately with zero sign-up—including 1-click quick actions, receipt scanning, voice logging, and Impulse Court. You can also create a personal ledger using <strong>Email + Password</strong> (we store only a salted <code>PBKDF2-SHA256</code> hash, never plaintext) or <strong>Google Sign-In</strong>, keeping your expenses, daily cap, and 365-day streak private via a signed <code>HttpOnly</code> session cookie. Note: automated password-reset emails are not available yet.
        </p>
      ),
    },
    {
      id: "six-smart-tools",
      question: "How do the 6 smart tools work together?",
      answer: (
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong>Receipt OCR:</strong> Extracts merchant, total amount, line items, and OCR confidence from GST bills and UPI screenshots.</li>
          <li><strong>Voice STT:</strong> Transcribes code-mixed Indian voice notes and detects spoken language automatically.</li>
          <li><strong>Smart Classifier:</strong> Classifies intent and spending category (<code>essential</code>, <code>impulse</code>, <code>recurring</code>) with calibrated probabilities and regret scores.</li>
          <li><strong>AI Coach:</strong> Generates persona-matched verdicts (Strict CA, Indian Parent, Sarcastic Friend), Impulse Court rulings with Copium Score, and Nightly Audits.</li>
          <li><strong>Voice Reply:</strong> Speaks enforcement responses and verdicts aloud in native script across 11 Indian languages.</li>
          <li><strong>Live Call:</strong> Powers the live two-way <em>Call Enforcer</em> hotline proxied securely through our backend.</li>
        </ul>
      ),
    },
    {
      id: "eleven-languages",
      question: "Which 11 Indian languages are supported?",
      answer: (
        <p>
          The entire interface, voice transcripts, enforcer roasts, and spoken voice replies support <strong>English (en-IN)</strong>, <strong>Hindi (हिन्दी)</strong>, <strong>Tamil (தமிழ்)</strong>, <strong>Telugu (తెలుగు)</strong>, <strong>Kannada (ಕನ್ನಡ)</strong>, <strong>Malayalam (മലയാളം)</strong>, <strong>Marathi (मराठी)</strong>, <strong>Bengali (বাংলা)</strong>, <strong>Gujarati (ગુજરાતી)</strong>, <strong>Punjabi (ਪੰਜਾਬੀ)</strong>, and <strong>Odia (ଓଡ଼ିଆ)</strong>.
        </p>
      ),
    },
    {
      id: "heatmap-scoring",
      question: "How do the Daily Cap and 365-Day Heatmap scoring levels work?",
      answer: (
        <div className="space-y-2">
          <p>
            Every day is calculated in <strong>IST (Asia/Kolkata)</strong> against your configured daily cap:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Level 0 (Empty):</strong> No expenses logged that day.</li>
            <li><strong>Level 1 (Crimson — Over Cap):</strong> Entries logged, and total spend exceeded your daily cap.</li>
            <li><strong>Level 2 (Base Emerald — Within Cap):</strong> Stayed within cap, with 0% to under 25% saved.</li>
            <li><strong>Level 3 (Bright Emerald — Strong Discipline):</strong> Saved 25% to under 60% of your daily cap.</li>
            <li><strong>Level 4 (Peak Emerald — Peak Savings):</strong> Saved 60% or more of your daily cap.</li>
          </ul>
        </div>
      ),
    },
    {
      id: "duplicate-shield",
      question: "What is the SHA-256 Duplicate Shield (HTTP 409)?",
      answer: (
        <p>
          Before calling Receipt OCR, the backend computes a SHA-256 fingerprint of the uploaded receipt image bytes. If that exact image already exists in your ledger, the API returns <strong>HTTP 409 Conflict</strong> immediately—blocking double-counting and spending <strong>zero OCR quota</strong>.
        </p>
      ),
    },
    {
      id: "group-split",
      question: "How does Smart Group-Split work?",
      answer: (
        <p>
          On any logged expense, click <strong>Split Bill</strong> to divide the bill evenly among 2 to 10 people. Your budget meter and 365-day heatmap update immediately to reflect only your personal share, and you can copy a ready-to-send WhatsApp reminder message in one click.
        </p>
      ),
    },
    {
      id: "android-pwa",
      question: "Can I install this app on Android like a native app?",
      answer: (
        <p>
          Yes. Open the site in Chrome on Android, tap the menu (⋮), and choose <strong>Add to Home screen</strong> or <strong>Install app</strong>. It ships with a valid <code>manifest.json</code>, standalone display mode, crisp <code>192x192</code> and <code>512x512</code> icons, and a maskable adaptive icon so the forest-green octagon border never clips.
        </p>
      ),
    },
    {
      id: "privacy-data",
      question: "How is my data stored and protected?",
      answer: (
        <p>
          All AI service API keys stay strictly server-side—never shipped in browser JavaScript. There are no ad trackers, and we never ask for bank logins, UPI PINs, or card numbers. Read the full details in our{" "}
          <AppLink
            to="/privacy"
            className="font-semibold text-[var(--green-ink)] underline decoration-[var(--green-border)] hover:opacity-85"
          >
            Privacy Policy
          </AppLink>
          .
        </p>
      ),
    },
    {
      id: "mic-and-cold-start",
      question: "Why did my first request take longer, or why did the mic prompt fail?",
      answer: (
        <p>
          On free-tier hosting (Render), idle backend or AI services may take 15–30 seconds to wake up on the very first request. Browser microphone access requires HTTPS (or <code>localhost</code>) and permission granted in your site settings; if denied, you can still use Quick Actions, text queries, or audio file uploads.
        </p>
      ),
    },
  ];

  return (
    <article className="ledger-card rounded-xl border-t-[4px] border-t-[var(--green-ink)] p-6 sm:p-9">
      <div className="border-b border-[var(--border)] pb-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--green-ink)]">
          <HelpCircle className="h-4 w-4 shrink-0" />
          <span>{t.navFaq}</span>
        </div>
        <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {t.faqTitle}
        </h1>
        <p className="indic-text mt-2 max-w-[65ch] text-sm text-[var(--ink-secondary)]">
          {t.faqSubtitle}
        </p>
        {selectedLanguage !== "en-IN" && (
          <p className="indic-text mt-2 text-xs font-medium text-[var(--ink-muted)]">
            {t.englishReferenceNote}
          </p>
        )}
      </div>

      <div className="mt-6 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border)] bg-[var(--well)]">
        {items.map((item) => {
          const isOpen = openId === item.id;
          const headerId = `faq-btn-${item.id}`;
          const panelId = `faq-panel-${item.id}`;
          return (
            <div key={item.id}>
              <h2>
                <button
                  id={headerId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? "" : item.id)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--well-hover)] sm:px-5 sm:text-[15px]"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--green-ink)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </h2>
              <div
                id={panelId}
                role="region"
                aria-labelledby={headerId}
                aria-hidden={!isOpen}
                data-open={isOpen ? "true" : "false"}
                className="smooth-collapse"
              >
                <div className="smooth-collapse-inner">
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--card)] px-4 py-4 text-sm leading-relaxed text-[var(--ink-secondary)] sm:px-5">
                    {item.answer}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <AppLink
          to="/app"
          className="indic-text inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[var(--green)] px-5 py-2 text-sm font-semibold text-[var(--green-fg)] transition-colors hover:bg-[var(--green-hover)]"
        >
          {t.starterPrimaryCta}
        </AppLink>
        <AppLink
          to="/privacy"
          className="indic-text inline-flex min-h-[42px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--well)] px-4 py-2 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--green-border)] hover:text-[var(--green-ink)]"
        >
          {t.navPrivacy}
        </AppLink>
      </div>
    </article>
  );
}
