package com.sarvamenforcer.dto;

public record VoiceUploadResponse(
        ExpenseResponse expense,
        BudgetSummaryResponse budget,
        VoiceExtractionSummary ai,
        EnforcementSummary enforcement,
        String warning
) {
}
