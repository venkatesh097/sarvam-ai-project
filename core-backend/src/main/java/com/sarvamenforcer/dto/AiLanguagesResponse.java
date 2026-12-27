package com.sarvamenforcer.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record AiLanguagesResponse(
        @JsonProperty("default") String defaultLanguage,
        List<AiLanguageItem> languages
) {
    public record AiLanguageItem(
            String code,
            @JsonProperty("display_name") String displayName,
            @JsonProperty("native_script") String nativeScript,
            String speaker
    ) {
    }
}
