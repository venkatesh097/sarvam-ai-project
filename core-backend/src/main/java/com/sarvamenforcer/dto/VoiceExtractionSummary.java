package com.sarvamenforcer.dto;

public record VoiceExtractionSummary(
        String transcript,
        boolean needsReview,
        long latencyMs
) {
}
