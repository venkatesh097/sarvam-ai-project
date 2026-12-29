export type ExpenseStatus = "CONFIRMED" | "PENDING_CONFIRMATION";
export type ExpenseSourceType = "RECEIPT" | "VOICE";
export type PersonaId = "strict_ca" | "indian_parent" | "sarcastic_friend";
export type AssistantIntent =
  | "log_expense"
  | "ask_ledger"
  | "judge_impulse"
  | "update_budget"
  | "nightly_audit";
export type CourtVerdict = "approved" | "denied";

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
}

export interface LanguagesResponse {
  languages: LanguageOption[];
}

export interface BudgetSummaryResponse {
  userId: string;
  dailyLimitInr: number;
  spentTodayInr: number;
  remainingBudgetInr: number;
  asOfDate: string;
}

export interface StreakSummaryResponse {
  underBudgetToday: boolean;
  savedTodayInr: number;
  currentStreakDays: number;
  totalSavedInr: number;
}

export interface ExpenseResponse {
  id: number;
  userId: string;
  merchant: string | null;
  amountInr: number | null;
  expenseDate: string | null;
  paymentMode: string;
  imageSha256: string | null;
  status: ExpenseStatus;
  sourceType: ExpenseSourceType;
  transcript: string | null;
  category: string | null;
  prismConfidence: number | null;
  regretScore: number | null;
  roastText: string | null;
  languageCode: string | null;
  createdAt: string;
}

export interface ExpenseListResponse {
  expenses: ExpenseResponse[];
  budget: BudgetSummaryResponse;
  streak: StreakSummaryResponse;
}

export interface EnforcementSummary {
  category: string;
  prismConfidence: number;
  regretScore: number;
  roastText: string;
  audioBase64: string | null;
  latencyMs: Record<string, number> | null;
}

export interface AiExtractionSummary {
  minConfidence: number;
  needsReview: boolean;
  latencyMs: number;
}

export interface VoiceExtractionSummary {
  transcript: string;
  needsReview: boolean;
  latencyMs: number;
}

export interface ReceiptUploadResponse {
  expense: ExpenseResponse;
  budget: BudgetSummaryResponse;
  ai: AiExtractionSummary;
  enforcement: EnforcementSummary | null;
  warning: string | null;
}

export interface VoiceUploadResponse {
  expense: ExpenseResponse;
  budget: BudgetSummaryResponse;
  ai: VoiceExtractionSummary;
  enforcement: EnforcementSummary | null;
  warning: string | null;
}

export interface SplitExpenseRequest {
  splitCount?: number;
  myShareInr?: number;
}

export interface SplitExpenseResponse {
  expense: ExpenseResponse;
  budget: BudgetSummaryResponse;
  streak: StreakSummaryResponse;
}

export interface ConfirmExpenseRequest {
  merchant?: string;
  amountInr: number;
}

export interface ConfirmExpenseResponse {
  expense: ExpenseResponse;
  budget: BudgetSummaryResponse;
  streak: StreakSummaryResponse;
}

export interface UpdateBudgetRequest {
  userId: string;
  dailyLimitInr: number;
}

export interface DemoResetResponse {
  status: string;
  budget: BudgetSummaryResponse;
  streak: StreakSummaryResponse;
}

export interface DuplicateReceiptInfo {
  message: string;
  imageSha256: string;
  existingExpenseId?: number;
  source: "demo" | "upload";
}

export interface ActiveEnforcementView {
  expense: ExpenseResponse;
  enforcement: EnforcementSummary | null;
  warning: string | null;
  sourceType: ExpenseSourceType;
  transcript: string | null;
  extractionLatencyMs: number;
  minConfidence?: number;
  needsReview: boolean;
  isDemo: boolean;
  receivedAt: number;
}

export interface AssistantResponse {
  transcript: string;
  detectedLanguageCode: string | null;
  effectiveLanguageCode: string;
  intent: AssistantIntent;
  intentConfidence: number;
  persona: PersonaId;
  verdict: CourtVerdict | null;
  copiumScore: number | null;
  replyText: string;
  audioBase64: string | null;
  budget: BudgetSummaryResponse;
  streak: StreakSummaryResponse;
  createdExpense: ExpenseResponse | null;
  latencyMs: Record<string, number> | null;
}

export type AuthProvider = "local" | "google";

export interface AuthUser {
  userId: string;
  email: string | null;
  displayName: string | null;
  pictureUrl: string | null;
  provider?: AuthProvider | null;
}

export interface AuthStatusResponse {
  authEnabled: boolean;
  googleAuthEnabled?: boolean;
  localAuthEnabled?: boolean;
  authenticated: boolean;
  clientId: string | null;
  user: AuthUser | null;
}

export interface RegisterRequest {
  displayName?: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface HeatmapDay {
  date: string;
  spentInr: number;
  capInr: number;
  savedInr: number;
  expenseCount: number;
  impulseCount: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface HeatmapResponse {
  userId: string;
  days: number;
  currentDailyCapInr: number;
  activeDays: number;
  underCapDays: number;
  totalSavedInr: number;
  entries: HeatmapDay[];
}
