package com.sarvamenforcer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;

/**
 * JSON payload sent to POST /ai/evaluate-and-roast in SPEC.md.
 */
public record EvaluateRoastRequest(
        @JsonProperty("merchant") String merchant,
        @JsonProperty("amount_inr") BigDecimal amountInr,
        @JsonProperty("daily_budget_inr") BigDecimal dailyBudgetInr,
        @JsonProperty("spent_today_inr") BigDecimal spentTodayInr,
        @JsonProperty("language_code") String languageCode,
        @JsonProperty("persona") String persona
) {
    public EvaluateRoastRequest(
            String merchant,
            BigDecimal amountInr,
            BigDecimal dailyBudgetInr,
            BigDecimal spentTodayInr,
            String languageCode
    ) {
        this(merchant, amountInr, dailyBudgetInr, spentTodayInr, languageCode, "strict_ca");
    }
}
