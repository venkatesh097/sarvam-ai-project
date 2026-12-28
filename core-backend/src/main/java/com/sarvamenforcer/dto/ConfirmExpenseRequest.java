package com.sarvamenforcer.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record ConfirmExpenseRequest(
        String merchant,
        @NotNull(message = "amountInr is required")
        @DecimalMin(value = "0.01", message = "amountInr must be greater than 0")
        BigDecimal amountInr
) {
}
