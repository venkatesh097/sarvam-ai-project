import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe2 } from "lucide-react";
import type { LanguageOption } from "../types/api";

interface LanguageDropdownProps {
  languages: LanguageOption[];
  selectedLanguage: string;
  onLanguageChange: (code: string) => void;
  ariaLabel: string;
  variant?: "default" | "compact";
  align?: "left" | "right";
}

export function LanguageDropdown({
  languages,
  selectedLanguage,
  onLanguageChange,
  ariaLabel,
  variant = "default",
  align = "left",
}: LanguageDropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectedIndex = Math.max(
    0,
    languages.findIndex((lang) => lang.code === selectedLanguage)
  );
  const current = languages[selectedIndex] ?? languages[0];

  useEffect(() => {
    if (!open) return;
    setActiveIndex(selectedIndex);

    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const selectLanguage = (code: string) => {
    setOpen(false);
    triggerRef.current?.focus();
    window.requestAnimationFrame(() => {
      onLanguageChange(code);
    });
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
        return;
      }
      const delta = e.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((prev) => (prev + delta + languages.length) % languages.length);
    } else if (e.key === "Home" && open) {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End" && open) {
      e.preventDefault();
      setActiveIndex(languages.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      if (open && languages[activeIndex]) {
        e.preventDefault();
        selectLanguage(languages[activeIndex].code);
      }
    }
  };

  const handleListKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % languages.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + languages.length) % languages.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(languages.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const target = languages[activeIndex];
      if (target) selectLanguage(target.code);
    }
  };

  const isCompact = variant === "compact";
  const showEnglishOnTrigger =
    !isCompact && current && current.nativeName !== current.name;

  return (
    <div ref={rootRef} className="relative z-40">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          setOpen((prev) => {
            if (!prev) setActiveIndex(selectedIndex);
            return !prev;
          });
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`indic-text group inline-flex cursor-pointer items-center gap-2 rounded-lg border transition-all duration-150 ${
          isCompact
            ? "min-h-[36px] px-2.5 py-1 text-xs"
            : "min-h-[38px] max-w-[240px] px-3 py-1.5 text-xs"
        } ${
          open
            ? "border-[var(--green-border)] bg-[var(--card)] text-[var(--ink)] ring-2 ring-[var(--green-wash)]"
            : "border-[var(--border)] bg-[var(--well)] text-[var(--ink)] hover:border-[var(--green-border)] hover:bg-[var(--card)]"
        }`}
      >
        <Globe2 className="h-4 w-4 shrink-0 text-[var(--green-ink)]" aria-hidden="true" />
        <span className="truncate font-semibold">
          {current ? current.nativeName : selectedLanguage}
          {showEnglishOnTrigger ? (
            <span className="ml-1.5 font-medium text-[var(--ink-muted)]">
              · {current.name}
            </span>
          ) : null}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`ml-auto h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${
            open ? "rotate-180 text-[var(--green-ink)]" : "group-hover:text-[var(--ink)]"
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          tabIndex={-1}
          onKeyDown={handleListKeyDown}
          className={`animate-dropdown absolute top-[calc(100%+6px)] z-50 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--card)] shadow-[var(--drawer-shadow)] ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="max-h-72 overflow-y-auto p-1.5">
            {languages.map((lang, idx) => {
              const isSelected = lang.code === selectedLanguage;
              const isHighlighted = idx === activeIndex;
              const hasNativeDiff = lang.nativeName !== lang.name;
              const shortCode = lang.code.split("-")[0]?.toUpperCase() ?? "";

              return (
                <button
                  key={lang.code}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectLanguage(lang.code)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors duration-100 ${
                    isSelected
                      ? "bg-[var(--green-wash)] text-[var(--green-ink)]"
                      : isHighlighted
                      ? "bg-[var(--well-hover)] text-[var(--ink)]"
                      : "text-[var(--ink)] hover:bg-[var(--well-hover)]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`font-tabular-mono inline-flex h-6 w-7 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold ${
                        isSelected
                          ? "border-[var(--green-border)] bg-[var(--card)] text-[var(--green-ink)]"
                          : "border-[var(--border-subtle)] bg-[var(--well)] text-[var(--ink-muted)]"
                      }`}
                    >
                      {shortCode}
                    </span>
                    <div className="min-w-0">
                      <p className="indic-text truncate text-xs font-semibold leading-snug">
                        {lang.nativeName}
                      </p>
                      {hasNativeDiff && (
                        <p
                          className={`truncate text-[10px] leading-tight ${
                            isSelected ? "text-[var(--green-ink)] opacity-85" : "text-[var(--ink-muted)]"
                          }`}
                        >
                          {lang.name}
                        </p>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <Check
                      className="h-4 w-4 shrink-0 text-[var(--green-ink)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
