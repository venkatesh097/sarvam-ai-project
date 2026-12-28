package com.sarvamenforcer.dto;

public record ConfirmExpenseResponse(
        ExpenseResponse expense,
        BudgetSummaryResponse budget,
        StreakSummaryResponse streak
) {
}
