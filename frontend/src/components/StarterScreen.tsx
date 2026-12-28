import {
  ArrowRight,
  Brain,
  Phone,
  ScanText,
  ShieldCheck,
  Sparkles,
  Volume2,
  Mic,
} from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";
import type { LanguageOption } from "../types/api";

interface StarterScreenProps {
  t: TranslationKeys;
  languages: LanguageOption[];
  selectedLanguage: string;
  onLanguageChange: (code: string) => void;
  onEnterWorkspace: () => void;
  onJumpToJudgeMode: () => void;
}

export function StarterScreen({
  t,
  languages,
  selectedLanguage,
  onLanguageChange,
  onEnterWorkspace,
  onJumpToJudgeMode,
}: StarterScreenProps) {
  const capabilities = [
    { name: "Document AI", desc: t.starterCapDocAi, icon: ScanText, color: "text-[#0F5132]" },
    { name: "Saaras v4", desc: t.starterCapSaaras, icon: Mic, color: "text-[#0E7490]" },
    { name: "Prism", desc: t.starterCapPrism, icon: ShieldCheck, color: "text-[#B45309]" },
    { name: "105B", desc: t.starterCapChat, icon: Brain, color: "text-[#B91C1C]" },
    { name: "Bulbul v4", desc: t.starterCapBulbul, icon: Volume2, color: "text-[#0F5132]" },
    { name: "Voice Agents", desc: t.starterCapVoiceAgents, icon: Phone, color: "text-[#3730A3]" },
  ];

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-3 py-8 sm:px-6 sm:py-12">
      <div className="ledger-grid" aria-hidden="true" />

      <main className="animate-enter relative z-10 w-full max-w-4xl">
        <article className="ledger-card rounded-xl border-t-[4px] border-t-[#0F5132] p-6 sm:p-10 lg:p-12">
          {/* Editorial masthead rule */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#141413]/14 pb-5">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#0F5132] bg-[#E8F3ED] font-display text-lg font-semibold leading-none text-[#0F5132]"
              >
                ₹
              </span>
              <span className="font-tabular-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#57534E]">
                IST · INR
              </span>
            </div>

            <span className="indic-text rounded-full border border-[#0F5132]/25 bg-[#E8F3ED] px-3 py-1 text-[11px] font-semibold text-[#0F5132]">
              {t.noMicBadge}
            </span>
          </div>

          {/* Display Headline & Clear Resolution Purpose */}
          <div className="mt-7 sm:mt-8">
            <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#141413] sm:text-5xl lg:text-[3.5rem]">
              {t.starterHeadline}
            </h1>

            <p className="indic-text mt-3 text-base font-semibold text-[#0F5132] sm:text-lg">
              {t.starterResolutionLine}
            </p>

            <p className="indic-text mt-4 max-w-[65ch] text-sm leading-relaxed text-[#44403C] sm:text-base">
              {t.starterSubtitle}
            </p>
          </div>

          {/* Primary Action Row */}
          <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
            <button
              type="button"
              onClick={onEnterWorkspace}
              className="indic-text inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-lg bg-[#0F5132] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0A3D25] active:scale-[0.99] sm:text-[15px]"
            >
              <span>{t.starterPrimaryCta}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onJumpToJudgeMode}
              className="indic-text group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-[#0F5132] underline decoration-[#0F5132]/40 decoration-1 transition-colors hover:text-[#0A3D25] hover:decoration-[#0A3D25] sm:justify-start"
            >
              <Sparkles className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
              <span>{t.starterSecondaryCta}</span>
            </button>
          </div>

          {/* Ruled 6-Sarvam-Product Capability Index */}
          <section
            aria-labelledby="starter-capabilities-heading"
            className="mt-9 border-t border-[#141413]/14 pt-6 sm:mt-10"
          >
            <h2
              id="starter-capabilities-heading"
              className="indic-text text-xs font-semibold uppercase tracking-[0.08em] text-[#57534E]"
            >
              {t.starterCapabilitiesHeading}
            </h2>

            <dl className="mt-3 grid grid-cols-2 divide-y divide-[#141413]/10 border-y border-[#141413]/10 sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
              {capabilities.map(({ name, desc, icon: Icon, color }, idx) => (
                <div
                  key={name}
                  className={`flex min-w-0 flex-col justify-between gap-1 py-3 ${
                    idx % 2 === 1 ? "border-l border-[#141413]/10 pl-3" : "pr-3"
                  } sm:border-l-0 sm:px-3 ${
                    idx % 3 === 0 ? "sm:pl-0" : "sm:border-l sm:border-[#141413]/10"
                  } lg:px-3 lg:first:pl-0 lg:last:pr-0`}
                >
                  <dt className="flex items-center gap-1.5 text-xs font-bold text-[#141413]">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${color}`} aria-hidden="true" />
                    <span className="truncate">{name}</span>
                  </dt>
                  <dd className="indic-text text-[11px] leading-snug text-[#57534E]">
                    {desc}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Interactive 11-Language Pill Strip */}
          <section
            aria-labelledby="starter-languages-heading"
            className="mt-6"
          >
            <h2
              id="starter-languages-heading"
              className="indic-text text-xs font-semibold uppercase tracking-[0.08em] text-[#57534E]"
            >
              {t.starterLanguagesHeading}
            </h2>
            <div
              role="group"
              aria-label={t.languageSelectorAria}
              className="mt-2.5 flex flex-wrap gap-1.5"
            >
              {languages.map((lang) => {
                const active = lang.code === selectedLanguage;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onLanguageChange(lang.code)}
                    aria-pressed={active}
                    className={`indic-text min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? "border-[#0F5132] bg-[#0F5132] text-white"
                        : "border-[#141413]/14 bg-[#F0ECE3] text-[#141413] hover:border-[#0F5132]/45 hover:bg-[#E8F3ED] hover:text-[#0F5132]"
                    }`}
                  >
                    {lang.nativeName}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Double-ruled passbook footer */}
          <footer className="passbook-double-rule indic-text mt-8 flex flex-wrap items-center justify-between gap-2 pt-4 text-[11px] font-medium text-[#57534E]">
            <span>{t.starterNote}</span>
            <span className="font-tabular-mono text-[#57534E]">11 LOCALES · 6 APIS</span>
          </footer>
        </article>
      </main>
    </div>
  );
}
