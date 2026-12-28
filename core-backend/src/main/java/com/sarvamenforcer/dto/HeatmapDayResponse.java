package com.sarvamenforcer.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record HeatmapDayResponse(
        LocalDate date,
        BigDecimal spentInr,
        BigDecimal capInr,
        BigDecimal savedInr,
        long expenseCount,
        long impulseCount,
        int level
) {
}
