package com.sarvamenforcer.dto;

import java.util.Map;

public record EnforcementSummary(
        String category,
        double prismConfidence,
        double regretScore,
        String roastText,
        String audioBase64,
        Map<String, Long> latencyMs
) {
    public static EnforcementSummary from(EvaluateRoastResponse response) {
        return new EnforcementSummary(
                response.category(),
                response.prismConfidence(),
                response.regretScore(),
                response.roastText(),
                response.audioBase64(),
                response.latencyMs()
        );
    }
}
