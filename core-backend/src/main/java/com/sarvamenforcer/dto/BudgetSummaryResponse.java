package com.sarvamenforcer.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record BudgetSummaryResponse(
        String userId,
        BigDecimal dailyLimitInr,
        BigDecimal spentTodayInr,
        BigDecimal remainingBudgetInr,
        LocalDate asOfDate
) {
}
