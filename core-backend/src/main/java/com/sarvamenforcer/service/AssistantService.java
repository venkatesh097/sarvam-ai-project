package com.sarvamenforcer.service;

import com.sarvamenforcer.dto.AssistantExtractedDto;
import com.sarvamenforcer.dto.AssistantRespondRequest;
import com.sarvamenforcer.dto.AssistantRespondResponse;
import com.sarvamenforcer.dto.AssistantResponse;
import com.sarvamenforcer.dto.AssistantTranscribeRouteResponse;
import com.sarvamenforcer.dto.BudgetSummaryResponse;
import com.sarvamenforcer.dto.ExpenseResponse;
import com.sarvamenforcer.dto.StreakSummaryResponse;
import com.sarvamenforcer.entity.Expense;
import com.sarvamenforcer.repository.ExpenseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AssistantService {

    private static final int MAX_TEXT_QUERY_CHARS = 400;
    private static final String DEMO_COURT_TRANSCRIPT =
            "Yaar 6,000 ka mechanical keyboard lena hai, mera coding speed double ho jayega";
    private static final String DEMO_COURT_MERCHANT = "Mechanical Keyboard";
    private static final BigDecimal DEMO_COURT_COST_INR = new BigDecimal("6000.00");
    private static final String DEMO_ASK_LEDGER_TRANSCRIPT =
            "Aaj mera total kharcha, bacha hua budget, impulse spend aur savings streak batao";
    private static final String NIGHTLY_AUDIT_TRANSCRIPT =
            "9:30 PM IST nightly financial audit: summarize today's total spend, remaining budget, impulse spend, expense count, and savings streak";

    private final ExpenseService expenseService;
    private final ExpenseRepository expenseRepository;
    private final AiClientService aiClientService;

    public AssistantResponse handleVoiceAssistant(
            MultipartFile file,
            String textQuery,
            String userId,
            String languageCode,
            String persona,
            boolean autoDetectLanguage
    ) {
        long startedAtNanos = System.nanoTime();
        String normalizedUserId = expenseService.normalizeUserId(userId);
        String normalizedLang = expenseService.normalizeLanguageCode(
                languageCode, ExpenseService.DEFAULT_ROAST_LANGUAGE, "languageCode"
        );
        String normalizedPersona = expenseService.normalizePersona(persona);

        boolean hasFile = file != null && !file.isEmpty();
        String cleanText = (textQuery != null) ? textQuery.trim() : "";
        if (!hasFile && cleanText.isEmpty()) {
            throw new IllegalArgumentException("Provide either an audio file or a text query.");
        }
        if (cleanText.length() > MAX_TEXT_QUERY_CHARS) {
            throw new IllegalArgumentException(
                    "textQuery must not exceed " + MAX_TEXT_QUERY_CHARS + " characters."
            );
        }

        // Step 1: Transcribe + Route intent via FastAPI (Saaras v4 + Prism + lightweight extraction)
        AssistantTranscribeRouteResponse routed = aiClientService.transcribeAndRouteAssistant(
                hasFile ? file : null,
                hasFile ? null : cleanText,
                normalizedLang,
                autoDetectLanguage
        );

        String intent = normalizeIntent(routed.intent());
        String effectiveLang = safeEffectiveLanguage(routed.effectiveLanguageCode(), normalizedLang);
        AssistantExtractedDto extracted = routed.extracted();

        // Step 2: Execute real PostgreSQL mutations only for log_expense or update_budget
        Expense createdExpenseEntity = null;
        if ("log_expense".equals(intent) && extracted != null && isPositive(extracted.amountInr())) {
            createdExpenseEntity = expenseService.saveAssistantVoiceExpense(
                    normalizedUserId,
                    routed.transcript(),
                    extracted.merchant(),
                    extracted.amountInr(),
                    extracted.splitNote(),
                    effectiveLang
            );
        } else if ("update_budget".equals(intent) && extracted != null && isPositive(extracted.newDailyLimitInr())) {
            expenseService.updateBudget(normalizedUserId, extracted.newDailyLimitInr());
        }

        // Step 3: Read live IST PostgreSQL state and synthesize persona response + Bulbul v4 audio
        LiveLedgerContext ctx = loadLiveLedgerContext(normalizedUserId);
        BigDecimal itemCost = (extracted != null && isPositive(extracted.itemCostInr()))
                ? extracted.itemCostInr().setScale(2, RoundingMode.HALF_UP)
                : null;
        String merchant = (extracted != null) ? extracted.merchant() : null;

        AssistantRespondResponse replied = aiClientService.respondAssistant(
                new AssistantRespondRequest(
                        intent,
                        routed.transcript(),
                        effectiveLang,
                        normalizedPersona,
                        ctx.budget().dailyLimitInr(),
                        ctx.budget().spentTodayInr(),
                        ctx.budget().remainingBudgetInr(),
                        ctx.impulseSpentTodayInr(),
                        ctx.expenseCountToday(),
                        ctx.streak().currentStreakDays(),
                        itemCost,
                        merchant
                )
        );

        ExpenseResponse createdExpense = null;
        if (createdExpenseEntity != null) {
            try {
                createdExpenseEntity = expenseService.attachAssistantReply(
                        createdExpenseEntity, replied.replyText(), effectiveLang
                );
            } catch (RuntimeException ex) {
                log.warn("Failed to store assistant reply on expenseId={}: {}",
                        createdExpenseEntity.getId(), ex.getMessage());
            }
            createdExpense = ExpenseResponse.from(createdExpenseEntity);
        }

        long totalMs = (System.nanoTime() - startedAtNanos) / 1_000_000L;
        Map<String, Long> mergedLatency = mergeLatencyMaps(routed.latencyMs(), replied.latencyMs(), totalMs);

        return new AssistantResponse(
                routed.transcript(),
                routed.detectedLanguageCode(),
                effectiveLang,
                intent,
                routed.intentConfidence(),
                replied.persona() != null ? replied.persona() : normalizedPersona,
                replied.verdict(),
                replied.copiumScore(),
                replied.replyText(),
                replied.audioBase64(),
                ctx.budget(),
                ctx.streak(),
                createdExpense,
                mergedLatency
        );
    }

    public AssistantResponse runDemoCourt(String userId, String languageCode, String persona) {
        return runDirectAssistantIntent(
                userId,
                languageCode,
                persona,
                "judge_impulse",
                DEMO_COURT_TRANSCRIPT,
                DEMO_COURT_COST_INR,
                DEMO_COURT_MERCHANT
        );
    }

    public AssistantResponse runDemoAskLedger(String userId, String languageCode, String persona) {
        return runDirectAssistantIntent(
                userId,
                languageCode,
                persona,
                "ask_ledger",
                DEMO_ASK_LEDGER_TRANSCRIPT,
                null,
                null
        );
    }

    public AssistantResponse runNightlyAudit(String userId, String languageCode, String persona) {
        return runDirectAssistantIntent(
                userId,
                languageCode,
                persona,
                "nightly_audit",
                NIGHTLY_AUDIT_TRANSCRIPT,
                null,
                null
        );
    }

    private AssistantResponse runDirectAssistantIntent(
            String userId,
            String languageCode,
            String persona,
            String intent,
            String transcript,
            BigDecimal itemCostInr,
            String merchant
    ) {
        long startedAtNanos = System.nanoTime();
        String normalizedUserId = expenseService.normalizeUserId(userId);
        String normalizedLang = expenseService.normalizeLanguageCode(
                languageCode, ExpenseService.DEFAULT_ROAST_LANGUAGE, "languageCode"
        );
        String normalizedPersona = expenseService.normalizePersona(persona);

        LiveLedgerContext ctx = loadLiveLedgerContext(normalizedUserId);
        AssistantRespondResponse replied = aiClientService.respondAssistant(
                new AssistantRespondRequest(
                        intent,
                        transcript,
                        normalizedLang,
                        normalizedPersona,
                        ctx.budget().dailyLimitInr(),
                        ctx.budget().spentTodayInr(),
                        ctx.budget().remainingBudgetInr(),
                        ctx.impulseSpentTodayInr(),
                        ctx.expenseCountToday(),
                        ctx.streak().currentStreakDays(),
                        itemCostInr,
                        merchant
                )
        );

        long totalMs = (System.nanoTime() - startedAtNanos) / 1_000_000L;
        Map<String, Long> mergedLatency = mergeLatencyMaps(null, replied.latencyMs(), totalMs);

        return new AssistantResponse(
                transcript,
                null,
                normalizedLang,
                intent,
                1.0,
                replied.persona() != null ? replied.persona() : normalizedPersona,
                replied.verdict(),
                replied.copiumScore(),
                replied.replyText(),
                replied.audioBase64(),
                ctx.budget(),
                ctx.streak(),
                null,
                mergedLatency
        );
    }

    private LiveLedgerContext loadLiveLedgerContext(String userId) {
        BudgetSummaryResponse budget = expenseService.buildBudgetSummary(userId);
        StreakSummaryResponse streak = expenseService.buildStreakSummary(userId, budget);

        LocalDate todayIst = budget.asOfDate();
        Instant startOfDay = todayIst.atStartOfDay(ExpenseService.IST_ZONE).toInstant();
        Instant endOfDay = todayIst.plusDays(1).atStartOfDay(ExpenseService.IST_ZONE).toInstant();

        BigDecimal rawImpulse = expenseRepository.sumImpulseAmountByUserIdAndCreatedAtBetween(
                userId, startOfDay, endOfDay
        );
        BigDecimal impulseSpent = (rawImpulse != null ? rawImpulse : BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
        long countToday = expenseRepository.countByUserIdAndCreatedAtBetween(userId, startOfDay, endOfDay);

        return new LiveLedgerContext(budget, streak, impulseSpent, Math.toIntExact(countToday));
    }

    private Map<String, Long> mergeLatencyMaps(
            Map<String, Long> routeLatency,
            Map<String, Long> respondLatency,
            long totalMs
    ) {
        Map<String, Long> merged = new LinkedHashMap<>();
        if (routeLatency != null) {
            putIfPresent(merged, "stt_ms", routeLatency.get("stt_ms"));
            putIfPresent(merged, "route_prism_ms", routeLatency.get("prism_ms"));
            putIfPresent(merged, "extract_ms", routeLatency.get("extract_ms"));
            putIfPresent(merged, "route_total_ms", routeLatency.get("total_ms"));
        }
        if (respondLatency != null) {
            putIfPresent(merged, "prism_ms", respondLatency.get("prism_ms"));
            putIfPresent(merged, "chat_ms", respondLatency.get("chat_ms"));
            putIfPresent(merged, "tts_ms", respondLatency.get("tts_ms"));
            putIfPresent(merged, "respond_total_ms", respondLatency.get("total_ms"));
        }
        merged.put("total_ms", totalMs);
        return merged;
    }

    private void putIfPresent(Map<String, Long> target, String key, Long value) {
        if (value != null) {
            target.put(key, value);
        }
    }

    private String normalizeIntent(String rawIntent) {
        if (rawIntent == null) return "ask_ledger";
        return switch (rawIntent.trim().toLowerCase()) {
            case "log_expense", "ask_ledger", "judge_impulse", "update_budget" -> rawIntent.trim().toLowerCase();
            default -> "ask_ledger";
        };
    }

    private String safeEffectiveLanguage(String candidate, String fallback) {
        try {
            return expenseService.normalizeLanguageCode(candidate, fallback, "effectiveLanguageCode");
        } catch (IllegalArgumentException ex) {
            return fallback;
        }
    }

    private boolean isPositive(BigDecimal value) {
        return value != null && value.compareTo(BigDecimal.ZERO) > 0;
    }

    private record LiveLedgerContext(
            BudgetSummaryResponse budget,
            StreakSummaryResponse streak,
            BigDecimal impulseSpentTodayInr,
            int expenseCountToday
    ) {
    }
}
