package com.sarvamenforcer.dto;

public record DemoResetResponse(
        String status,
        BudgetSummaryResponse budget,
        StreakSummaryResponse streak
) {
}
