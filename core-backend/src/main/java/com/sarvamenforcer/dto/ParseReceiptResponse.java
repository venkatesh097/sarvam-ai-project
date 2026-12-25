package com.sarvamenforcer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;

/**
 * Exact 7-key JSON contract returned by POST /ai/parse-receipt in SPEC.md.
 */
public record ParseReceiptResponse(
        @JsonProperty("merchant") String merchant,
        @JsonProperty("amount_inr") BigDecimal amountInr,
        @JsonProperty("date") String date,
        @JsonProperty("payment_mode") String paymentMode,
        @JsonProperty("min_confidence") double minConfidence,
        @JsonProperty("needs_review") boolean needsReview,
        @JsonProperty("latency_ms") long latencyMs
) {
}
