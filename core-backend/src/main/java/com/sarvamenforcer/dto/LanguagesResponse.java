package com.sarvamenforcer.dto;

import java.util.List;

public record LanguagesResponse(
        List<LanguageOption> languages
) {
}
