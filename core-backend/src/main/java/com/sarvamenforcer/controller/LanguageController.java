package com.sarvamenforcer.controller;

import com.sarvamenforcer.dto.LanguagesResponse;
import com.sarvamenforcer.service.AiClientService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/languages")
@RequiredArgsConstructor
public class LanguageController {

    private final AiClientService aiClientService;

    @GetMapping
    public LanguagesResponse getSupportedLanguages() {
        return aiClientService.getLanguages();
    }
}
