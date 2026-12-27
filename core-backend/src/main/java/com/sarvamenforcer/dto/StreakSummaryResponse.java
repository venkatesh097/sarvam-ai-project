package com.sarvamenforcer.dto;

import java.math.BigDecimal;

public record StreakSummaryResponse(
        boolean underBudgetToday,
        BigDecimal savedTodayInr,
        int currentStreakDays,
        BigDecimal totalSavedInr
) {
}
