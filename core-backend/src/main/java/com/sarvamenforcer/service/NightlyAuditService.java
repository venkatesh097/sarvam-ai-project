package com.sarvamenforcer.service;

import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.dto.AssistantResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

@Slf4j
@Service
@RequiredArgsConstructor
public class NightlyAuditService {

    private final AssistantService assistantService;
    private final AtomicReference<AssistantResponse> latestScheduledAudit = new AtomicReference<>();

    @Scheduled(cron = "0 30 21 * * *", zone = "Asia/Kolkata")
    public void runScheduledNightlyAudit() {
        try {
            AssistantResponse audit = assistantService.runNightlyAudit(
                    BudgetSeeder.DEMO_USER_ID,
                    ExpenseService.DEFAULT_ROAST_LANGUAGE,
                    ExpenseService.DEFAULT_PERSONA
            );
            latestScheduledAudit.set(audit);
            log.info(
                    "Nightly voice audit completed for user={} spent={} remaining={} streak={}d",
                    BudgetSeeder.DEMO_USER_ID,
                    audit.budget().spentTodayInr(),
                    audit.budget().remainingBudgetInr(),
                    audit.streak().currentStreakDays()
            );
        } catch (RuntimeException ex) {
            log.warn("Scheduled nightly voice audit failed safely: {}", ex.getMessage());
        }
    }

    public AssistantResponse runManualNightlyAudit(String userId, String languageCode, String persona) {
        AssistantResponse audit = assistantService.runNightlyAudit(userId, languageCode, persona);
        if (BudgetSeeder.DEMO_USER_ID.equals(userId)) {
            latestScheduledAudit.set(audit);
        }
        return audit;
    }

    public Optional<AssistantResponse> getLatestAudit() {
        return Optional.ofNullable(latestScheduledAudit.get());
    }
}
