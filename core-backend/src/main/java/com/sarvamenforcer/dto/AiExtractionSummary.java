package com.sarvamenforcer.dto;

public record AiExtractionSummary(
        double minConfidence,
        boolean needsReview,
        long latencyMs
) {
}
