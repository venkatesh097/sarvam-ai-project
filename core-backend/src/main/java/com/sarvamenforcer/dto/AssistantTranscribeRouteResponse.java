package com.sarvamenforcer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.Map;

public record AssistantTranscribeRouteResponse(
        @JsonProperty("transcript") String transcript,
        @JsonProperty("detected_language_code") String detectedLanguageCode,
        @JsonProperty("effective_language_code") String effectiveLanguageCode,
        @JsonProperty("intent") String intent,
        @JsonProperty("intent_confidence") double intentConfidence,
        @JsonProperty("extracted") AssistantExtractedDto extracted,
        @JsonProperty("latency_ms") Map<String, Long> latencyMs
) {
}
