import type {
  AssistantResponse,
  AuthStatusResponse,
  BudgetSummaryResponse,
  ConfirmExpenseRequest,
  ConfirmExpenseResponse,
  DemoResetResponse,
  ExpenseListResponse,
  HeatmapResponse,
  LanguagesResponse,
  LoginRequest,
  PersonaId,
  ReceiptUploadResponse,
  RegisterRequest,
  SplitExpenseRequest,
  SplitExpenseResponse,
  UpdateBudgetRequest,
  VoiceUploadResponse,
} from "../types/api";

export const DEFAULT_USER_ID = "demo-user";
export const DEFAULT_LANGUAGE_CODE = "hi-IN";
export const DEFAULT_PERSONA: PersonaId = "strict_ca";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly imageSha256?: string;
  readonly existingExpenseId?: number;
  readonly retryAfter?: string | null;

  constructor(
    status: number,
    message: string,
    extras?: {
      code?: string;
      imageSha256?: string;
      existingExpenseId?: number;
      retryAfter?: string | null;
    }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = extras?.code;
    this.imageSha256 = extras?.imageSha256;
    this.existingExpenseId = extras?.existingExpenseId;
    this.retryAfter = extras?.retryAfter;
  }
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  const retryAfter = response.headers.get("Retry-After");
  let body: Record<string, unknown> | null = null;
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    body = null;
  }

  const rawCode = typeof body?.error === "string" ? body.error : undefined;
  const rawMessage = typeof body?.message === "string" ? body.message : undefined;
  const imageSha256 = typeof body?.imageSha256 === "string" ? body.imageSha256 : undefined;
  const existingExpenseId =
    typeof body?.existingExpenseId === "number" ? body.existingExpenseId : undefined;

  if (response.status === 429) {
    return new ApiError(429, rawMessage ?? "", { code: rawCode ?? "rate_limit_exceeded", retryAfter });
  }

  return new ApiError(response.status, rawMessage ?? "", {
    code: rawCode ?? (rawMessage ? undefined : "http_fallback"),
    imageSha256,
    existingExpenseId,
    retryAfter,
  });
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { credentials: "same-origin", ...init });
  } catch {
    throw new ApiError(0, "", { code: "network_error" });
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as T;
}

export function fetchLanguages(): Promise<LanguagesResponse> {
  return requestJson<LanguagesResponse>("/api/languages");
}

export function fetchExpenses(userId = DEFAULT_USER_ID): Promise<ExpenseListResponse> {
  const params = new URLSearchParams({ userId });
  return requestJson<ExpenseListResponse>(`/api/expenses?${params.toString()}`);
}

export function fetchHeatmap(userId = DEFAULT_USER_ID, days = 365): Promise<HeatmapResponse> {
  const params = new URLSearchParams({ userId, days: String(days) });
  return requestJson<HeatmapResponse>(`/api/expenses/heatmap?${params.toString()}`);
}

export function fetchAuthStatus(): Promise<AuthStatusResponse> {
  return requestJson<AuthStatusResponse>("/api/auth/me");
}

export function signInWithGoogleCredential(credential: string): Promise<AuthStatusResponse> {
  return requestJson<AuthStatusResponse>("/api/auth/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ credential }),
  });
}

export function registerWithEmail(payload: RegisterRequest): Promise<AuthStatusResponse> {
  return requestJson<AuthStatusResponse>("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function loginWithEmail(payload: LoginRequest): Promise<AuthStatusResponse> {
  return requestJson<AuthStatusResponse>("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function logoutSession(): Promise<AuthStatusResponse> {
  return requestJson<AuthStatusResponse>("/api/auth/logout", {
    method: "POST",
  });
}

export function updateBudget(payload: UpdateBudgetRequest): Promise<BudgetSummaryResponse> {
  return requestJson<BudgetSummaryResponse>("/api/budget", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function uploadReceipt(
  file: File,
  languageCode: string,
  userId = DEFAULT_USER_ID,
  ocrLanguage = "en-IN",
  persona: PersonaId = DEFAULT_PERSONA
): Promise<ReceiptUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("userId", userId);
  formData.append("language", ocrLanguage);
  formData.append("languageCode", languageCode);
  formData.append("persona", persona);

  return requestJson<ReceiptUploadResponse>("/api/expenses/receipt", {
    method: "POST",
    body: formData,
  });
}

export function uploadVoice(
  file: File,
  languageCode: string,
  userId = DEFAULT_USER_ID,
  persona: PersonaId = DEFAULT_PERSONA
): Promise<VoiceUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("userId", userId);
  formData.append("languageCode", languageCode);
  formData.append("persona", persona);

  return requestJson<VoiceUploadResponse>("/api/expenses/voice", {
    method: "POST",
    body: formData,
  });
}

export function splitExpense(
  id: number,
  request: SplitExpenseRequest
): Promise<SplitExpenseResponse> {
  return requestJson<SplitExpenseResponse>(`/api/expenses/${id}/split`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
}

export function confirmExpense(
  id: number,
  request: ConfirmExpenseRequest
): Promise<ConfirmExpenseResponse> {
  return requestJson<ConfirmExpenseResponse>(`/api/expenses/${id}/confirm`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
}

export function runDemoLowConfidence(
  userId = DEFAULT_USER_ID
): Promise<ConfirmExpenseResponse> {
  const params = new URLSearchParams({ userId });
  return requestJson<ConfirmExpenseResponse>(`/api/demo/low-confidence?${params.toString()}`, {
    method: "POST",
  });
}

export function runNightlyAudit(
  languageCode: string,
  persona: PersonaId,
  userId = DEFAULT_USER_ID
): Promise<AssistantResponse> {
  const params = new URLSearchParams({ userId, languageCode, persona });
  return requestJson<AssistantResponse>(`/api/audit/nightly?${params.toString()}`, {
    method: "POST",
  });
}

export function runDemoReceipt(
  languageCode: string,
  userId = DEFAULT_USER_ID,
  persona: PersonaId = DEFAULT_PERSONA
): Promise<ReceiptUploadResponse> {
  const params = new URLSearchParams({ userId, languageCode, persona });
  return requestJson<ReceiptUploadResponse>(`/api/demo/receipt?${params.toString()}`, {
    method: "POST",
  });
}

export function runDemoVoice(
  languageCode: string,
  userId = DEFAULT_USER_ID,
  persona: PersonaId = DEFAULT_PERSONA
): Promise<VoiceUploadResponse> {
  const params = new URLSearchParams({ userId, languageCode, persona });
  return requestJson<VoiceUploadResponse>(`/api/demo/voice?${params.toString()}`, {
    method: "POST",
  });
}

export function runDemoDuplicate(
  userId = DEFAULT_USER_ID,
  persona: PersonaId = DEFAULT_PERSONA
): Promise<ReceiptUploadResponse> {
  const params = new URLSearchParams({ userId, persona });
  return requestJson<ReceiptUploadResponse>(`/api/demo/duplicate?${params.toString()}`, {
    method: "POST",
  });
}

export function sendAssistantQuery(options: {
  file?: File;
  textQuery?: string;
  languageCode: string;
  persona: PersonaId;
  autoDetectLanguage: boolean;
  userId?: string;
}): Promise<AssistantResponse> {
  const formData = new FormData();
  if (options.file) {
    formData.append("file", options.file);
  }
  if (options.textQuery && options.textQuery.trim()) {
    formData.append("textQuery", options.textQuery.trim());
  }
  formData.append("userId", options.userId ?? DEFAULT_USER_ID);
  formData.append("languageCode", options.languageCode);
  formData.append("persona", options.persona);
  formData.append("autoDetectLanguage", String(options.autoDetectLanguage));

  return requestJson<AssistantResponse>("/api/assistant/voice", {
    method: "POST",
    body: formData,
  });
}

export function runDemoCourt(
  languageCode: string,
  persona: PersonaId,
  userId = DEFAULT_USER_ID
): Promise<AssistantResponse> {
  const params = new URLSearchParams({ userId, languageCode, persona });
  return requestJson<AssistantResponse>(`/api/demo/court?${params.toString()}`, {
    method: "POST",
  });
}

export function runDemoAskLedger(
  languageCode: string,
  persona: PersonaId,
  userId = DEFAULT_USER_ID
): Promise<AssistantResponse> {
  const params = new URLSearchParams({ userId, languageCode, persona });
  return requestJson<AssistantResponse>(`/api/demo/ask-ledger?${params.toString()}`, {
    method: "POST",
  });
}

export function runDemoReset(userId = DEFAULT_USER_ID): Promise<DemoResetResponse> {
  const params = new URLSearchParams({ userId });
  return requestJson<DemoResetResponse>(`/api/demo/reset?${params.toString()}`, {
    method: "POST",
  });
}

export function formatFriendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return "";
}
