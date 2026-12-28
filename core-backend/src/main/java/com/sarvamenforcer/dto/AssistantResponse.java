package com.sarvamenforcer.dto;

import java.util.Map;

public record AssistantResponse(
        String transcript,
        String detectedLanguageCode,
        String effectiveLanguageCode,
        String intent,
        double intentConfidence,
        String persona,
        String verdict,
        Double copiumScore,
        String replyText,
        String audioBase64,
        BudgetSummaryResponse budget,
        StreakSummaryResponse streak,
        ExpenseResponse createdExpense,
        Map<String, Long> latencyMs
) {
}
