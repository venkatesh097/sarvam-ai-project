import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import {
  ApiError,
  DEFAULT_PERSONA,
  DEFAULT_USER_ID,
  confirmExpense,
  fetchAuthStatus,
  fetchExpenses,
  fetchHeatmap,
  fetchLanguages,
  loginWithEmail,
  logoutSession,
  registerWithEmail,
  runDemoAskLedger,
  runDemoCourt,
  runDemoDuplicate,
  runDemoLowConfidence,
  runDemoReceipt,
  runDemoReset,
  runDemoVoice,
  runNightlyAudit,
  sendAssistantQuery,
  signInWithGoogleCredential,
  splitExpense,
  updateBudget,
  uploadReceipt,
  uploadVoice,
} from "./api/client";
import { AuthPage } from "./components/AuthPage";
import { CapturePanel } from "./components/CapturePanel";
import { CommandBar } from "./components/CommandBar";
import { DisciplineHeatmap } from "./components/DisciplineHeatmap";
import { DuplicateGuardCard } from "./components/DuplicateGuardCard";
import { EnforcementCard } from "./components/EnforcementCard";
import { ExpenseFeed } from "./components/ExpenseFeed";
import { FaqPage } from "./components/FaqPage";
import { HeroKpiStrip } from "./components/HeroKpiStrip";
import { JudgeModeBanner, type DemoAction } from "./components/JudgeModeBanner";
import { LiveCallWidget } from "./components/LiveCallWidget";
import { NotFoundPage } from "./components/NotFoundPage";
import { PrivacyPage } from "./components/PrivacyPage";
import { SiteFooter } from "./components/SiteFooter";
import { StarterScreen } from "./components/StarterScreen";
import { SubPageShell } from "./components/SubPageShell";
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
  AuthStatusResponse,
  BudgetSummaryResponse,
  ConfirmExpenseRequest,
  DuplicateReceiptInfo,
  ExpenseResponse,
  HeatmapResponse,
  LanguageOption,
  LoginRequest,
  PersonaId,
  ReceiptUploadResponse,
  RegisterRequest,
  StreakSummaryResponse,
  VoiceUploadResponse,
} from "./types/api";
import { formatInr } from "./utils/audio";
import { useRoute } from "./utils/router";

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
const THEME_STORAGE_KEY = "sarvam_theme";

function loadInitialTheme(): "light" | "dark" {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
    if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
  } catch {
    // Ignore storage / matchMedia errors.
  }
  return "light";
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
  const { pathname, route, navigate } = useRoute();
  const [languages, setLanguages] = useState<LanguageOption[]>(FALLBACK_LANGUAGES);
  const [selectedLanguage, setSelectedLanguage] = useState<string>(loadInitialLanguage);
  const [selectedPersona, setSelectedPersona] = useState<PersonaId>(loadInitialPersona);
  const [autoDetectLanguage, setAutoDetectLanguage] = useState<boolean>(false);
  const [theme, setTheme] = useState<"light" | "dark">(loadInitialTheme);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [heatmap, setHeatmap] = useState<HeatmapResponse | null>(null);
  const [loadingHeatmap, setLoadingHeatmap] = useState<boolean>(false);

  const signedInUser =
    authStatus?.authenticated && authStatus.user ? authStatus.user : null;
  const effectiveUserId = signedInUser ? signedInUser.userId : DEFAULT_USER_ID;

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
  const langSwapTimersRef = useRef<number[]>([]);
  const languageRef = useRef<string>(selectedLanguage);
  languageRef.current = selectedLanguage;

  const handleLanguageChange = useCallback((nextCode: string) => {
    if (nextCode === languageRef.current) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setSelectedLanguage(nextCode);
      return;
    }

    // Clear any in-flight fallback timers if the user switches rapidly.
    for (const id of langSwapTimersRef.current) {
      window.clearTimeout(id);
    }
    langSwapTimersRef.current = [];

    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => { finished: Promise<void> };
    };

    if (typeof doc.startViewTransition === "function") {
      document.documentElement.dataset.langTransition = "active";
      try {
        const vt = doc.startViewTransition(() => {
          flushSync(() => {
            setSelectedLanguage(nextCode);
          });
        });
        void vt.finished.finally(() => {
          delete document.documentElement.dataset.langTransition;
        });
      } catch {
        delete document.documentElement.dataset.langTransition;
        setSelectedLanguage(nextCode);
      }
      return;
    }

    // Smooth CSS fallback for browsers without the View Transitions API.
    const root = document.documentElement;
    root.dataset.langPhase = "out";
    const t1 = window.setTimeout(() => {
      setSelectedLanguage(nextCode);
      root.dataset.langPhase = "in";
      const t2 = window.setTimeout(() => {
        delete root.dataset.langPhase;
      }, 260);
      langSwapTimersRef.current.push(t2);
    }, 100);
    langSwapTimersRef.current.push(t1);
  }, []);

  useEffect(() => {
    return () => {
      for (const id of langSwapTimersRef.current) {
        window.clearTimeout(id);
      }
      delete document.documentElement.dataset.langTransition;
      delete document.documentElement.dataset.langPhase;
    };
  }, []);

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

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "dark" ? "#070B12" : "#F6F3EC");
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write issues.
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((curr) => (curr === "dark" ? "light" : "dark"));
  };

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

  const refreshHeatmap = useCallback(async (userId = DEFAULT_USER_ID) => {
    setLoadingHeatmap(true);
    try {
      const data = await fetchHeatmap(userId, 365);
      setHeatmap(data);
    } catch {
      // Non-fatal; keep existing heatmap visible.
    } finally {
      setLoadingHeatmap(false);
    }
  }, []);

  const refreshExpenses = useCallback(
    async (showSpinner = false, userId = effectiveUserId) => {
      if (showSpinner) setLoadingFeed(true);
      try {
        const data = await fetchExpenses(userId);
        setExpenses(data.expenses);
        setBudget(data.budget);
        setStreak(data.streak);
      } catch (err) {
        setErrorBanner(localizedError(err, getTranslations(languageRef.current)));
      } finally {
        if (showSpinner) setLoadingFeed(false);
      }
      void refreshHeatmap(userId);
    },
    [effectiveUserId, refreshHeatmap]
  );

  useEffect(() => {
    void fetchAuthStatus()
      .then((status) => {
        setAuthStatus(status);
        const uid =
          status.authenticated && status.user ? status.user.userId : DEFAULT_USER_ID;
        void refreshExpenses(true, uid);
      })
      .catch(() => {
        setAuthStatus({
          authEnabled: false,
          googleAuthEnabled: false,
          localAuthEnabled: true,
          authenticated: false,
          clientId: null,
          user: null,
        });
        void refreshExpenses(true, DEFAULT_USER_ID);
      });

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyAuthSuccess = async (status: AuthStatusResponse, enterOnSuccess = false) => {
    setAuthStatus(status);
    setActiveEnforcement(null);
    setAssistantResult(null);
    setDuplicateAlert(null);
    setErrorBanner(null);
    const uid = status.authenticated && status.user ? status.user.userId : DEFAULT_USER_ID;
    if (enterOnSuccess) {
      navigate("/app");
    }
    await refreshExpenses(true, uid);
    showToast(
      tFormat(t.authSignedInToast, {
        name: status.user?.displayName || status.user?.email || t.authSignedInFallback,
      })
    );
  };

  const mapAuthError = (err: unknown): string => {
    if (err instanceof ApiError) {
      if (err.status === 429) return err.message || t.authErrRateLimited;
      if (err.status === 0) return t.networkError;
      if (err.code === "email_exists" || err.status === 409) return t.authErrEmailExists;
      if (err.code === "invalid_credentials" || err.status === 401) return t.authErrInvalidCredentials;
      if (err.code === "password_mismatch") return t.authErrPasswordMismatch;
      if (err.code === "invalid_password") return t.authErrPasswordLength;
      if (err.code === "invalid_email") return t.authErrInvalidEmail;
      if (err.code === "missing_credentials") return t.authErrMissingCredentials;
      return err.message || t.authFailedError;
    }
    return t.authFailedError;
  };

  const handleEmailRegister = async (payload: RegisterRequest) => {
    setAuthBusy(true);
    setErrorBanner(null);
    try {
      const status = await registerWithEmail(payload);
      await applyAuthSuccess(status, true);
    } catch (err) {
      setErrorBanner(mapAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailLogin = async (payload: LoginRequest) => {
    setAuthBusy(true);
    setErrorBanner(null);
    try {
      const status = await loginWithEmail(payload);
      await applyAuthSuccess(status, true);
    } catch (err) {
      setErrorBanner(mapAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleCredential = async (
    credential: string,
    enterOnSuccess = false
  ) => {
    setAuthBusy(true);
    setErrorBanner(null);
    try {
      const status = await signInWithGoogleCredential(credential);
      await applyAuthSuccess(status, enterOnSuccess);
    } catch {
      setErrorBanner(t.authFailedError);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setAuthBusy(true);
    setErrorBanner(null);
    try {
      const status = await logoutSession();
      setAuthStatus(status);
      setActiveEnforcement(null);
      setAssistantResult(null);
      setDuplicateAlert(null);
      await refreshExpenses(true, DEFAULT_USER_ID);
      showToast(t.authSignedOutToast);
    } catch (err) {
      setErrorBanner(localizedError(err, t));
    } finally {
      setAuthBusy(false);
    }
  };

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
        userId: effectiveUserId,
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
        userId: effectiveUserId,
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
      const res = await runDemoCourt(selectedLanguage, selectedPersona, effectiveUserId);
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
      const res = await runDemoAskLedger(selectedLanguage, selectedPersona, effectiveUserId);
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
      const res = await runNightlyAudit(selectedLanguage, selectedPersona, effectiveUserId);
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
      const res = await runDemoReceipt(selectedLanguage, effectiveUserId, selectedPersona);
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
      const res = await runDemoVoice(selectedLanguage, effectiveUserId, selectedPersona);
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
      const res = await runDemoDuplicate(effectiveUserId, selectedPersona);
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
      const res = await runDemoReset(effectiveUserId);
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
      const res = await uploadReceipt(file, selectedLanguage, effectiveUserId, "en-IN", selectedPersona);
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
      const res = await uploadVoice(file, selectedLanguage, effectiveUserId, selectedPersona);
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
      void refreshHeatmap(effectiveUserId);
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
      void refreshHeatmap(effectiveUserId);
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
      const res = await runDemoLowConfidence(effectiveUserId);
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
    navigate("/app");
    if (jumpToJudgeMode) {
      window.setTimeout(() => {
        const el = document.getElementById("judge-mode-section");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          el.focus({ preventScroll: true });
        }
      }, 90);
    }
  };

  if (route === "home") {
    return (
      <StarterScreen
        t={t}
        languages={languages}
        selectedLanguage={selectedLanguage}
        onLanguageChange={handleLanguageChange}
        theme={theme}
        onToggleTheme={toggleTheme}
        authStatus={authStatus}
        authBusy={authBusy}
        onGoogleCredential={(cred) => void handleGoogleCredential(cred, true)}
        onLogout={() => void handleLogout()}
        onEnterWorkspace={() => enterWorkspace(false)}
        onJumpToJudgeMode={() => enterWorkspace(true)}
      />
    );
  }

  if (route === "create-account" || route === "signin") {
    return (
      <SubPageShell
        t={t}
        currentRoute={route}
        languages={languages}
        selectedLanguage={selectedLanguage}
        onLanguageChange={handleLanguageChange}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        <AuthPage
          mode={route}
          t={t}
          theme={theme}
          authStatus={authStatus}
          authBusy={authBusy}
          errorMessage={errorBanner}
          onClearError={() => setErrorBanner(null)}
          onRegister={handleEmailRegister}
          onLogin={handleEmailLogin}
          onGoogleCredential={(cred) => void handleGoogleCredential(cred, true)}
          onLogout={() => void handleLogout()}
          onContinueToApp={() => enterWorkspace(false)}
        />
      </SubPageShell>
    );
  }

  if (route === "faq") {
    return (
      <SubPageShell
        t={t}
        currentRoute="faq"
        languages={languages}
        selectedLanguage={selectedLanguage}
        onLanguageChange={handleLanguageChange}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        <FaqPage t={t} selectedLanguage={selectedLanguage} />
      </SubPageShell>
    );
  }

  if (route === "privacy") {
    return (
      <SubPageShell
        t={t}
        currentRoute="privacy"
        languages={languages}
        selectedLanguage={selectedLanguage}
        onLanguageChange={handleLanguageChange}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        <PrivacyPage t={t} selectedLanguage={selectedLanguage} />
      </SubPageShell>
    );
  }

  if (route === "not-found") {
    return (
      <SubPageShell
        t={t}
        currentRoute="not-found"
        languages={languages}
        selectedLanguage={selectedLanguage}
        onLanguageChange={handleLanguageChange}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        <NotFoundPage t={t} pathname={pathname} />
      </SubPageShell>
    );
  }

  return (
    <>
    <div className="scroll-progress-bar" aria-hidden="true" />
    <div
      data-budget-state={budgetState}
      className="relative min-h-screen overflow-x-hidden px-3 py-4 sm:px-5 sm:py-6 lg:px-8"
    >
      <div className="ledger-grid" aria-hidden="true" />
      <div className="parallax-layer" aria-hidden="true">
        <div className="parallax-margin-ticks hidden sm:block" />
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
      <div className="route-enter relative z-10 mx-auto max-w-7xl space-y-5 sm:space-y-6">
        <CommandBar
          t={t}
          languages={languages}
          selectedLanguage={selectedLanguage}
          onLanguageChange={handleLanguageChange}
          selectedPersona={selectedPersona}
          onPersonaChange={setSelectedPersona}
          budget={budget}
          onUpdateBudget={handleUpdateBudget}
          budgetSaving={budgetSaving}
          onOpenOverview={() => navigate("/")}
          theme={theme}
          onToggleTheme={toggleTheme}
          authStatus={authStatus}
          authBusy={authBusy}
          onGoogleCredential={handleGoogleCredential}
          onLogout={handleLogout}
        />

        {/* Toast / Status Feedback */}
        {statusToast && (
          <div
            role="status"
            aria-live="polite"
            className="indic-text animate-enter flex items-center justify-between gap-2 rounded-lg border border-[var(--green-border)] bg-[var(--green-wash)] px-4 py-2.5 text-xs font-medium text-[var(--green-ink)]"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {statusToast}
            </span>
            <button
              type="button"
              onClick={() => setStatusToast(null)}
              className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md p-1.5 transition hover:opacity-80"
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
            className="indic-text animate-enter flex items-center justify-between gap-2 rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-wash)] px-4 py-2.5 text-xs font-medium text-[var(--vermilion-ink)]"
          >
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {errorBanner}
            </span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md p-1.5 transition hover:opacity-80"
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

        <div className="scroll-reveal">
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
        </div>

        {/* Main 2-column command grid */}
        <main className="scroll-reveal grid grid-cols-1 gap-5 lg:grid-cols-12">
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

        {/* GitHub-style 365-Day Discipline / Savings Heatmap Calendar */}
        <div className="scroll-reveal">
          <DisciplineHeatmap
            t={t}
            heatmap={heatmap}
            loading={loadingHeatmap}
            selectedLanguage={selectedLanguage}
          />
        </div>

        <div className="scroll-reveal">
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
        </div>

        <SiteFooter t={t} currentRoute="app" extraBottomPadding />
      </div>
    </div>
    <LiveCallWidget
      t={t}
      selectedLanguage={selectedLanguage}
      userId={effectiveUserId}
      displayName={signedInUser?.displayName ?? null}
    />
    </>
  );
}
