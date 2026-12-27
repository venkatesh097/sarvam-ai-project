package com.sarvamenforcer.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.math.BigDecimal;

public record SplitExpenseRequest(
        @Min(value = 2, message = "splitCount must be between 2 and 20.")
        @Max(value = 20, message = "splitCount must be between 2 and 20.")
        Integer splitCount,

        @DecimalMin(value = "0.01", message = "myShareInr must be greater than 0.")
        BigDecimal myShareInr
) {
}
