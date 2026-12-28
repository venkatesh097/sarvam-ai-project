package com.sarvamenforcer.dto;

import java.math.BigDecimal;
import java.util.List;

public record HeatmapResponse(
        String userId,
        int days,
        BigDecimal currentDailyCapInr,
        int activeDays,
        int underCapDays,
        BigDecimal totalSavedInr,
        List<HeatmapDayResponse> entries
) {
}
