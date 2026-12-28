package com.sarvamenforcer.controller;

import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.dto.AssistantResponse;
import com.sarvamenforcer.service.ExpenseService;
import com.sarvamenforcer.service.NightlyAuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
public class AuditController {

    private final NightlyAuditService nightlyAuditService;

    @PostMapping("/nightly")
    public AssistantResponse runNightlyAudit(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "languageCode", defaultValue = ExpenseService.DEFAULT_ROAST_LANGUAGE) String languageCode,
            @RequestParam(value = "persona", defaultValue = ExpenseService.DEFAULT_PERSONA) String persona
    ) {
        return nightlyAuditService.runManualNightlyAudit(userId, languageCode, persona);
    }
}
