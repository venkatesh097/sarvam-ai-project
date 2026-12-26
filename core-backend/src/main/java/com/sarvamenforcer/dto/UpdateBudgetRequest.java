package com.sarvamenforcer.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record UpdateBudgetRequest(
        String userId,
        @NotNull(message = "dailyLimitInr is required.")
        @DecimalMin(value = "0.00", message = "dailyLimitInr must be non-negative.")
        BigDecimal dailyLimitInr
) {
}
