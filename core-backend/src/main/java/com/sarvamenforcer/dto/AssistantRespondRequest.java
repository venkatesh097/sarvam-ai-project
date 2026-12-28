package com.sarvamenforcer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;

public record AssistantRespondRequest(
        @JsonProperty("intent") String intent,
        @JsonProperty("transcript") String transcript,
        @JsonProperty("language_code") String languageCode,
        @JsonProperty("persona") String persona,
        @JsonProperty("daily_budget_inr") BigDecimal dailyBudgetInr,
        @JsonProperty("spent_today_inr") BigDecimal spentTodayInr,
        @JsonProperty("remaining_budget_inr") BigDecimal remainingBudgetInr,
        @JsonProperty("impulse_spent_today_inr") BigDecimal impulseSpentTodayInr,
        @JsonProperty("expense_count_today") int expenseCountToday,
        @JsonProperty("streak_days") int streakDays,
        @JsonProperty("item_cost_inr") BigDecimal itemCostInr,
        @JsonProperty("merchant") String merchant
) {
}
