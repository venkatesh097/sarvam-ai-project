package com.sarvamenforcer.dto;

import java.util.List;

public record ExpenseListResponse(
        List<ExpenseResponse> expenses,
        BudgetSummaryResponse budget,
        StreakSummaryResponse streak
) {
}
