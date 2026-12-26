package com.sarvamenforcer.dto;

public record ReceiptUploadResponse(
        ExpenseResponse expense,
        BudgetSummaryResponse budget,
        AiExtractionSummary ai,
        EnforcementSummary enforcement,
        String warning
) {
}
