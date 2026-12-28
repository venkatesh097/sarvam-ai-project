package com.sarvamenforcer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.Map;

public record AssistantRespondResponse(
        @JsonProperty("reply_text") String replyText,
        @JsonProperty("audio_base64") String audioBase64,
        @JsonProperty("language_code") String languageCode,
        @JsonProperty("persona") String persona,
        @JsonProperty("verdict") String verdict,
        @JsonProperty("copium_score") Double copiumScore,
        @JsonProperty("latency_ms") Map<String, Long> latencyMs
) {
}
