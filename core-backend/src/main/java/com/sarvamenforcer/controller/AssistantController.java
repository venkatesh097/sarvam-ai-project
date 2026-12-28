package com.sarvamenforcer.controller;

import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.dto.AssistantResponse;
import com.sarvamenforcer.service.AssistantService;
import com.sarvamenforcer.service.AuthService;
import com.sarvamenforcer.service.ExpenseService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/assistant")
@RequiredArgsConstructor
public class AssistantController {

    private final AssistantService assistantService;
    private final AuthService authService;

    @PostMapping(path = "/voice", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AssistantResponse handleVoice(
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "textQuery", required = false) String textQuery,
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "languageCode", defaultValue = ExpenseService.DEFAULT_ROAST_LANGUAGE) String languageCode,
            @RequestParam(value = "persona", defaultValue = ExpenseService.DEFAULT_PERSONA) String persona,
            @RequestParam(value = "autoDetectLanguage", defaultValue = "false") boolean autoDetectLanguage,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        return assistantService.handleVoiceAssistant(
                file, textQuery, effectiveUserId, languageCode, persona, autoDetectLanguage
        );
    }
}
