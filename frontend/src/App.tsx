import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import {
  ApiError,
  DEFAULT_PERSONA,
  DEFAULT_USER_ID,
  confirmExpense,
  fetchExpenses,
  fetchLanguages,
  runDemoAskLedger,
  runDemoCourt,
  runDemoDuplicate,
  runDemoLowConfidence,
  runDemoReceipt,
  runDemoReset,
  runDemoVoice,
  runNightlyAudit,
  sendAssistantQuery,
  splitExpense,
  updateBudget,
  uploadReceipt,
  uploadVoice,
} from "./api/client";
import { CapturePanel } from "./components/CapturePanel";
import { CommandBar } from "./components/CommandBar";
import { DuplicateGuardCard } from "./components/DuplicateGuardCard";
import { EnforcementCard } from "./components/EnforcementCard";
import { ExpenseFeed } from "./components/ExpenseFeed";
import { HeroKpiStrip } from "./components/HeroKpiStrip";
import { JudgeModeBanner, type DemoAction } from "./components/JudgeModeBanner";
import { LiveCallWidget } from "./components/LiveCallWidget";
import { StarterScreen } from "./components/StarterScreen";
import {
  VoiceAssistantPanel,
  type AssistantDemoAction,
} from "./components/VoiceAssistantPanel";
import {
  DEFAULT_UI_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  getTranslations,
  isSupportedLanguageCode,
  tFormat,
  type TranslationKeys,
} from "./i18n/translations";
import type {
  ActiveEnforcementView,
  AssistantResponse,
  BudgetSummaryResponse,
  ConfirmExpenseRequest,
  DuplicateReceiptInfo,
  ExpenseResponse,
  LanguageOption,
  PersonaId,
  ReceiptUploadResponse,
  StreakSummaryResponse,
  VoiceUploadResponse,
} from "./types/api";
import { formatInr } from "./utils/audio";

const FALLBACK_LANGUAGES: LanguageOption[] = [
  { code: "en-IN", name: "English", nativeName: "English" },
  { code: "hi-IN", name: "Hindi", nativeName: "हिन्दी" },
  { code: "ta-IN", name: "Tamil", nativeName: "தமிழ்" },
  { code: "te-IN", name: "Telugu", nativeName: "తెలుగు" },
  { code: "kn-IN", name: "Kannada", nativeName: "ಕನ್ನಡ" },
  { code: "ml-IN", name: "Malayalam", nativeName: "മലയാളം" },
  { code: "mr-IN", name: "Marathi", nativeName: "मराठी" },
  { code: "bn-IN", name: "Bengali", nativeName: "বাংলা" },
  { code: "gu-IN", name: "Gujarati", nativeName: "ગુજરાતી" },
  { code: "pa-IN", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ" },
  { code: "od-IN", name: "Odia", nativeName: "ଓଡ଼ିଆ" },
];

const PERSONA_STORAGE_KEY = "sarvam-enforcer-persona";
const ENTERED_WORKSPACE_KEY = "sarvam_entered_workspace";

function loadInitialEnteredWorkspace(): boolean {
  try {
    return window.sessionStorage.getItem(ENTERED_WORKSPACE_KEY) === "1";
  } catch {
    return false;
  }
}

function loadInitialPersona(): PersonaId {
  try {
    const stored = window.localStorage.getItem(PERSONA_STORAGE_KEY);
    if (stored === "strict_ca" || stored === "indian_parent" || stored === "sarcastic_friend") {
      return stored;
    }
  } catch {
    // Ignore storage access issues.
  }
  return DEFAULT_PERSONA;
}

function loadInitialLanguage(): string {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isSupportedLanguageCode(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access issues (private browsing / sandboxed iframes).
  }
  return DEFAULT_UI_LANGUAGE;
}

function localizedError(err: unknown, t: TranslationKeys): string {
  if (err instanceof ApiError) {
    if (err.status === 429) return t.rateLimitError;
    if (err.status === 0) return t.networkError;
    if (err.status === 413) return t.fileTooLargeError;
    if (err.status === 409) return t.duplicateDefaultMessage;
    if (err.code === "http_fallback" || (!err.message && err.status >= 400)) {
      return tFormat(t.httpErrorFallback, { status: err.status });
    }
    return err.message || t.genericError;
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return t.genericError;
}

export default function App() {
  const [languages, setLanguages] = useState<LanguageOption[]>(FALLBACK_LANGUAGES);
  const [selectedLanguage, setSelectedLanguage] = useState<string>(loadInitialLanguage);
  const [selectedPersona, setSelectedPersona] = useState<PersonaId>(loadInitialPersona);
  const [autoDetectLanguage, setAutoDetectLanguage] = useState<boolean>(false);
  const [showStarter, setShowStarter] = useState<boolean>(() => !loadInitialEnteredWorkspace());

  const t = useMemo(() => getTranslations(selectedLanguage), [selectedLanguage]);

  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [budget, setBudget] = useState<BudgetSummaryResponse | null>(null);
  const [streak, setStreak] = useState<StreakSummaryResponse | null>(null);
  const [loadingFeed, setLoadingFeed] = useState<boolean>(true);

  const [activeDemo, setActiveDemo] = useState<DemoAction | null>(null);
  const [assistantBusy, setAssistantBusy] = useState<boolean>(false);
  const [assistantDemo, setAssistantDemo] = useState<AssistantDemoAction | null>(null);
  const [assistantResult, setAssistantResult] = useState<{
    data: AssistantResponse;
    receivedAt: number;
  } | null>(null);
  const [testingLowConfidence, setTestingLowConfidence] = useState<boolean>(false);
  const [submittingCapture, setSubmittingCapture] = useState<boolean>(false);
  const [captureSource, setCaptureSource] = useState<"RECEIPT" | "VOICE" | null>(null);
  const [budgetSaving, setBudgetSaving] = useState<boolean>(false);
  const [slowRequestNotice, setSlowRequestNotice] = useState<boolean>(false);

  const [activeEnforcement, setActiveEnforcement] = useState<ActiveEnforcementView | null>(null);
  const [duplicateAlert, setDuplicateAlert] = useState<DuplicateReceiptInfo | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const slowTimerRef = useRef<number | null>(null);
  const languageRef = useRef<string>(selectedLanguage);
  languageRef.current = selectedLanguage;

  // Persist language choice and update <html lang="..."> for proper Indic script shaping.
  useEffect(() => {
    document.documentElement.lang = selectedLanguage;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, selectedLanguage);
    } catch {
      // Ignore storage write issues.
    }
  }, [selectedLanguage]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PERSONA_STORAGE_KEY, selectedPersona);
    } catch {
      // Ignore storage write issues.
    }
  }, [selectedPersona]);

  const clearSlowTimer = () => {
    if (slowTimerRef.current !== null) {
      window.clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    setSlowRequestNotice(false);
  };

  const startSlowTimer = () => {
    clearSlowTimer();
    slowTimerRef.current = window.setTimeout(() => {
      setSlowRequestNotice(true);
    }, 4000);
  };

  const showToast = (message: string) => {
    setStatusToast(message);
    window.setTimeout(() => {
      setStatusToast((curr) => (curr === message ? null : curr));
    }, 3200);
  };

  const refreshExpenses = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoadingFeed(true);
    try {
      const data = await fetchExpenses(DEFAULT_USER_ID);
      setExpenses(data.expenses);
      setBudget(data.budget);
      setStreak(data.streak);
    } catch (err) {
      setErrorBanner(localizedError(err, getTranslations(languageRef.current)));
    } finally {
      if (showSpinner) setLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    void refreshExpenses(true);
    void fetchLanguages()
      .then((res) => {
        if (res.languages?.length) {
          setLanguages(res.languages);
          setSelectedLanguage((curr) =>
            res.languages.some((l) => l.code === curr) ? curr : DEFAULT_UI_LANGUAGE
          );
        }
      })
      .catch(() => {
        // Keep the 11-language fallback so the command bar remains usable offline.
      });

    return () => clearSlowTimer();
  }, [refreshExpenses]);

  const applyReceiptResult = (res: ReceiptUploadResponse, isDemo: boolean) => {
    setBudget(res.budget);
    setDuplicateAlert(null);
    setErrorBanner(null);
    setActiveEnforcement({
      expense: res.expense,
      enforcement: res.enforcement,
      warning: res.warning,
      sourceType: "RECEIPT",
      transcript: null,
      extractionLatencyMs: res.ai.latencyMs,
      minConfidence: res.ai.minConfidence,
      needsReview: res.ai.needsReview,
      isDemo,
      receivedAt: Date.now(),
    });
  };

  const applyVoiceResult = (res: VoiceUploadResponse, isDemo: boolean) => {
    setBudget(res.budget);
    setDuplicateAlert(null);
    setErrorBanner(null);
    setActiveEnforcement({
      expense: res.expense,
      enforcement: res.enforcement,
      warning: res.warning,
      sourceType: "VOICE",
      transcript: res.ai.transcript,
      extractionLatencyMs: res.ai.latencyMs,
      needsReview: res.ai.needsReview,
      isDemo,
      receivedAt: Date.now(),
    });
  };

  const handleApiFailure = (err: unknown, duplicateSource: "demo" | "upload") => {
    if (err instanceof ApiError && err.status === 409) {
      setErrorBanner(null);
      setDuplicateAlert({
        message: err.message || t.duplicateDefaultMessage,
        imageSha256: err.imageSha256 ?? "",
        existingExpenseId: err.existingExpenseId,
        source: duplicateSource,
      });
      return;
    }
    setErrorBanner(localizedError(err, t));
  };

  const handleUpdateBudget = async (newLimitInr: number): Promise<boolean> => {
    setBudgetSaving(true);
    setErrorBanner(null);
    try {
      const updated = await updateBudget({
        userId: DEFAULT_USER_ID,
        dailyLimitInr: newLimitInr,
      });
      setBudget(updated);
      await refreshExpenses(false);
      showToast(tFormat(t.budgetUpdatedToast, { amount: formatInr(updated.dailyLimitInr) }));
      return true;
    } catch (err) {
      setErrorBanner(localizedError(err, t));
      return false;
    } finally {
      setBudgetSaving(false);
    }
  };

  const applyAssistantResult = async (res: AssistantResponse) => {
    setBudget(res.budget);
    setStreak(res.streak);
    setErrorBanner(null);
    setAssistantResult({ data: res, receivedAt: Date.now() });
    if (res.intent === "log_expense" || res.intent === "update_budget") {
      await refreshExpenses(false);
    }
  };

  const handleAssistantSubmit = async (payload: { file?: File; textQuery?: string }) => {
    setAssistantBusy(true);
    setErrorBanner(null);
    startSlowTimer();
    try {
      const res = await sendAssistantQuery({
        file: payload.file,
        textQuery: payload.textQuery,
        languageCode: selectedLanguage,
        persona: selectedPersona,
        autoDetectLanguage,
        userId: DEFAULT_USER_ID,
      });
      await applyAssistantResult(res);
    } catch (err) {
      setErrorBanner(localizedError(err, t));
    } finally {
      clearSlowTimer();
      setAssistantBusy(false);
    }
  };

  const handleDemoCourt = async () => {
    setAssistantBusy(true);
    setAssistantDemo("court");
    setErrorBanner(null);
    startSlowTimer();
    try {
      const res = await runDemoCourt(selectedLanguage, selectedPersona, DEFAULT_USER_ID);
      await applyAssistantResult(res);
    } catch (err) {
      setErrorBanner(localizedError(err, t));
    } finally {
      clearSlowTimer();
      setAssistantDemo(null);
      setAssistantBusy(false);
    }
  };

  const handleDemoAskLedger = async () => {
    setAssistantBusy(true);
    setAssistantDemo("ask-ledger");
    setErrorBanner(null);
    startSlowTimer();
    try {
      const res = await runDemoAskLedger(selectedLanguage, selectedPersona, DEFAULT_USER_ID);
      await applyAssistantResult(res);
    } catch (err) {
      setErrorBanner(localizedError(err, t));
    } finally {
      clearSlowTimer();
      setAssistantDemo(null);
      setAssistantBusy(false);
    }
  };

  const handleNightlyAudit = async () => {
    setAssistantBusy(true);
    setAssistantDemo("nightly-audit");
    setErrorBanner(null);
    startSlowTimer();
    try {
      const res = await runNightlyAudit(selectedLanguage, selectedPersona, DEFAULT_USER_ID);
      await applyAssistantResult(res);
    } catch (err) {
      setErrorBanner(localizedError(err, t));
    } finally {
      clearSlowTimer();
      setAssistantDemo(null);
      setAssistantBusy(false);
    }
  };

  const handleDemoReceipt = async () => {
    setActiveDemo("receipt");
    setErrorBanner(null);
    setDuplicateAlert(null);
    startSlowTimer();
    try {
      const res = await runDemoReceipt(selectedLanguage, DEFAULT_USER_ID, selectedPersona);
      applyReceiptResult(res, true);
      await refreshExpenses(false);
    } catch (err) {
      handleApiFailure(err, "demo");
    } finally {
      clearSlowTimer();
      setActiveDemo(null);
    }
  };

  const handleDemoVoice = async () => {
    setActiveDemo("voice");
    setErrorBanner(null);
    setDuplicateAlert(null);
    startSlowTimer();
    try {
      const res = await runDemoVoice(selectedLanguage, DEFAULT_USER_ID, selectedPersona);
      applyVoiceResult(res, true);
      await refreshExpenses(false);
    } catch (err) {
      handleApiFailure(err, "demo");
    } finally {
      clearSlowTimer();
      setActiveDemo(null);
    }
  };

  const handleDemoDuplicate = async () => {
    setActiveDemo("duplicate");
    setErrorBanner(null);
    setDuplicateAlert(null);
    startSlowTimer();
    try {
      const res = await runDemoDuplicate(DEFAULT_USER_ID, selectedPersona);
      // Fallback in case the seed row was absent and upload succeeded instead of returning 409.
      applyReceiptResult(res, true);
      await refreshExpenses(false);
      showToast(t.demoReceiptSeededToast);
    } catch (err) {
      handleApiFailure(err, "demo");
    } finally {
      clearSlowTimer();
      setActiveDemo(null);
    }
  };

  const handleDemoReset = async () => {
    setActiveDemo("reset");
    setErrorBanner(null);
    setDuplicateAlert(null);
    try {
      const res = await runDemoReset(DEFAULT_USER_ID);
      setBudget(res.budget);
      setStreak(res.streak);
      setExpenses([]);
      setActiveEnforcement(null);
      setAssistantResult(null);
      await refreshExpenses(false);
      showToast(t.demoResetToast);
    } catch (err) {
      setErrorBanner(localizedError(err, t));
    } finally {
      setActiveDemo(null);
    }
  };

  const handleUploadReceipt = async (file: File) => {
    setSubmittingCapture(true);
    setCaptureSource("RECEIPT");
    setErrorBanner(null);
    setDuplicateAlert(null);
    startSlowTimer();
    try {
      const res = await uploadReceipt(file, selectedLanguage, DEFAULT_USER_ID, "en-IN", selectedPersona);
      applyReceiptResult(res, false);
      await refreshExpenses(false);
    } catch (err) {
      handleApiFailure(err, "upload");
    } finally {
      clearSlowTimer();
      setSubmittingCapture(false);
      setCaptureSource(null);
    }
  };

  const handleUploadVoice = async (file: File) => {
    setSubmittingCapture(true);
    setCaptureSource("VOICE");
    setErrorBanner(null);
    setDuplicateAlert(null);
    startSlowTimer();
    try {
      const res = await uploadVoice(file, selectedLanguage, DEFAULT_USER_ID, selectedPersona);
      applyVoiceResult(res, false);
      await refreshExpenses(false);
    } catch (err) {
      handleApiFailure(err, "upload");
    } finally {
      clearSlowTimer();
      setSubmittingCapture(false);
      setCaptureSource(null);
    }
  };

  const handleSplitExpense = async (id: number, splitCount: number): Promise<boolean> => {
    setErrorBanner(null);
    try {
      // SplitExpenseRequest accepts exactly one of splitCount or myShareInr.
      const res = await splitExpense(id, { splitCount });
      setBudget(res.budget);
      setStreak(res.streak);
      setExpenses((curr) => curr.map((item) => (item.id === id ? res.expense : item)));
      setActiveEnforcement((curr) =>
        curr && curr.expense.id === id ? { ...curr, expense: res.expense } : curr
      );
      showToast(tFormat(t.splitUpdatedToast, { count: splitCount }));
      return true;
    } catch (err) {
      setErrorBanner(localizedError(err, t));
      return false;
    }
  };

  const handleConfirmExpense = async (
    id: number,
    payload: ConfirmExpenseRequest
  ): Promise<boolean> => {
    setErrorBanner(null);
    try {
      const res = await confirmExpense(id, payload);
      setBudget(res.budget);
      setStreak(res.streak);
      setExpenses((curr) => curr.map((item) => (item.id === id ? res.expense : item)));
      setActiveEnforcement((curr) =>
        curr && curr.expense.id === id ? { ...curr, expense: res.expense } : curr
      );
      showToast(tFormat(t.expenseConfirmedToast, { amount: formatInr(res.expense.amountInr) }));
      return true;
    } catch (err) {
      setErrorBanner(localizedError(err, t));
      return false;
    }
  };

  const handleTestLowConfidence = async () => {
    setTestingLowConfidence(true);
    setErrorBanner(null);
    try {
      const res = await runDemoLowConfidence(DEFAULT_USER_ID);
      setBudget(res.budget);
      setStreak(res.streak);
      await refreshExpenses(false);
      showToast(t.lowConfidenceCreatedToast);
    } catch (err) {
      setErrorBanner(localizedError(err, t));
    } finally {
      setTestingLowConfidence(false);
    }
  };

  const loadingSource: "RECEIPT" | "VOICE" | null =
    activeDemo === "receipt"
      ? "RECEIPT"
      : activeDemo === "voice"
      ? "VOICE"
      : submittingCapture
      ? captureSource
      : null;

  const isOverBudget = budget ? budget.remainingBudgetInr < 0 : false;
  const budgetRatio =
    budget && budget.dailyLimitInr > 0
      ? budget.spentTodayInr / budget.dailyLimitInr
      : budget && budget.spentTodayInr > 0
      ? 1
      : 0;

  const budgetState: "safe" | "caution" | "danger" =
    isOverBudget || budgetRatio >= 1
      ? "danger"
      : budgetRatio >= 0.75
      ? "caution"
      : "safe";

  const enterWorkspace = (jumpToJudgeMode = false) => {
    try {
      window.sessionStorage.setItem(ENTERED_WORKSPACE_KEY, "1");
    } catch {
      // Ignore storage access issues (private browsing / sandboxed iframes).
    }
    setShowStarter(false);
    if (jumpToJudgeMode) {
      window.setTimeout(() => {
        const el = document.getElementById("judge-mode-section");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          el.focus({ preventScroll: true });
        }
      }, 60);
    }
  };

  if (showStarter) {
    return (
      <StarterScreen
        t={t}
        languages={languages}
        selectedLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
        onEnterWorkspace={() => enterWorkspace(false)}
        onJumpToJudgeMode={() => enterWorkspace(true)}
      />
    );
  }

  return (
    <>
    <div
      data-budget-state={budgetState}
      className="relative min-h-screen overflow-x-hidden px-3 py-4 sm:px-5 sm:py-6 lg:px-8"
    >
      <div className="ledger-grid" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-7xl space-y-5 sm:space-y-6">
        <CommandBar
          t={t}
          languages={languages}
          selectedLanguage={selectedLanguage}
          onLanguageChange={setSelectedLanguage}
          selectedPersona={selectedPersona}
          onPersonaChange={setSelectedPersona}
          budget={budget}
          onUpdateBudget={handleUpdateBudget}
          budgetSaving={budgetSaving}
          onOpenOverview={() => setShowStarter(true)}
        />

        {/* Toast / Status Feedback */}
        {statusToast && (
          <div
            role="status"
            aria-live="polite"
            className="indic-text animate-enter flex items-center justify-between gap-2 rounded-lg border border-[#0F5132]/30 bg-[#E8F3ED] px-4 py-2.5 text-xs font-medium text-[#0F5132]"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F5132]" />
              {statusToast}
            </span>
            <button
              type="button"
              onClick={() => setStatusToast(null)}
              className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md p-1.5 text-[#0F5132] transition hover:bg-[#0F5132]/10"
              aria-label={t.dismissAria}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* General Error / 429 Banner */}
        {errorBanner && (
          <div
            role="alert"
            className="indic-text animate-enter flex items-center justify-between gap-2 rounded-lg border border-[#B91C1C]/35 bg-[#FEE2E2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]"
          >
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#B91C1C]" />
              {errorBanner}
            </span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md p-1.5 text-[#B91C1C] transition hover:bg-[#B91C1C]/10"
              aria-label={t.dismissAria}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* SHA-256 Duplicate Alert Card (HTTP 409) */}
        {duplicateAlert && (
          <DuplicateGuardCard
            t={t}
            duplicate={duplicateAlert}
            onDismiss={() => setDuplicateAlert(null)}
          />
        )}

        <HeroKpiStrip t={t} budget={budget} streak={streak} loading={loadingFeed} />

        <JudgeModeBanner
          t={t}
          activeAction={activeDemo}
          slowRequestNotice={slowRequestNotice}
          onDemoReceipt={handleDemoReceipt}
          onDemoVoice={handleDemoVoice}
          onDemoDuplicate={handleDemoDuplicate}
          onDemoReset={handleDemoReset}
          disabled={submittingCapture || assistantBusy}
        />

        <VoiceAssistantPanel
          t={t}
          languages={languages}
          selectedPersona={selectedPersona}
          autoDetectLanguage={autoDetectLanguage}
          onAutoDetectChange={setAutoDetectLanguage}
          activeResult={assistantResult}
          submitting={assistantBusy}
          activeDemo={assistantDemo}
          onSubmitVoiceOrText={handleAssistantSubmit}
          onDemoCourt={handleDemoCourt}
          onDemoAskLedger={handleDemoAskLedger}
          onNightlyAudit={handleNightlyAudit}
          onError={setErrorBanner}
        />

        {/* Main 2-column command grid */}
        <main className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <CapturePanel
              t={t}
              onSubmitReceipt={handleUploadReceipt}
              onSubmitVoice={handleUploadVoice}
              submitting={submittingCapture || activeDemo !== null || assistantBusy}
              onError={setErrorBanner}
            />
          </div>

          <div className="lg:col-span-7">
            <EnforcementCard
              t={t}
              active={activeEnforcement}
              loadingSource={loadingSource}
              isOverBudget={isOverBudget}
              budgetRatio={budgetRatio}
            />
          </div>
        </main>

        <ExpenseFeed
          t={t}
          selectedLanguage={selectedLanguage}
          expenses={expenses}
          loading={loadingFeed}
          testingLowConfidence={testingLowConfidence}
          onSplitExpense={handleSplitExpense}
          onConfirmExpense={handleConfirmExpense}
          onTestLowConfidence={handleTestLowConfidence}
        />

        <footer className="passbook-double-rule indic-text pb-24 pt-4 text-center text-[11px] font-medium tracking-wide text-[#57534E] sm:pb-20">
          {t.footerText}
        </footer>
      </div>
    </div>
    <LiveCallWidget t={t} selectedLanguage={selectedLanguage} />
    </>
  );
}
