package com.sarvamenforcer.dto;

public record SplitExpenseResponse(
        ExpenseResponse expense,
        BudgetSummaryResponse budget,
        StreakSummaryResponse streak
) {
}
