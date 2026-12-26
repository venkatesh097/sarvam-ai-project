package com.sarvamenforcer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.Map;

/**
 * Exact JSON contract returned by POST /ai/evaluate-and-roast in SPEC.md.
 */
public record EvaluateRoastResponse(
        @JsonProperty("category") String category,
        @JsonProperty("prism_confidence") double prismConfidence,
        @JsonProperty("regret_score") double regretScore,
        @JsonProperty("roast_text") String roastText,
        @JsonProperty("audio_base64") String audioBase64,
        @JsonProperty("latency_ms") Map<String, Long> latencyMs
) {
}
