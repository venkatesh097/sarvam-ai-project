package com.sarvamenforcer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;

/**
 * Exact JSON contract returned by POST /ai/parse-voice in SPEC.md.
 */
public record ParseVoiceResponse(
        @JsonProperty("transcript") String transcript,
        @JsonProperty("merchant") String merchant,
        @JsonProperty("amount_inr") BigDecimal amountInr,
        @JsonProperty("needs_review") boolean needsReview,
        @JsonProperty("latency_ms") long latencyMs
) {
}
