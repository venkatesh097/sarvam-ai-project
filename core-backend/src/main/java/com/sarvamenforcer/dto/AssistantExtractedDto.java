package com.sarvamenforcer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;

public record AssistantExtractedDto(
        @JsonProperty("merchant") String merchant,
        @JsonProperty("amount_inr") BigDecimal amountInr,
        @JsonProperty("item_cost_inr") BigDecimal itemCostInr,
        @JsonProperty("new_daily_limit_inr") BigDecimal newDailyLimitInr,
        @JsonProperty("split_note") String splitNote
) {
}
