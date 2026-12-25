package com.sarvamenforcer.config;

import com.sarvamenforcer.entity.Budget;
import com.sarvamenforcer.repository.BudgetRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Slf4j
@Component
@RequiredArgsConstructor
public class BudgetSeeder implements ApplicationRunner {

    public static final String DEMO_USER_ID = "demo-user";
    public static final BigDecimal DEFAULT_DAILY_LIMIT_INR = new BigDecimal("500.00");

    private final BudgetRepository budgetRepository;

    @Override
    public void run(ApplicationArguments args) {
        if (budgetRepository.findByUserId(DEMO_USER_ID).isEmpty()) {
            budgetRepository.save(new Budget(DEMO_USER_ID, DEFAULT_DAILY_LIMIT_INR));
            log.info("Seeded default budget for userId={} dailyLimitInr={}", DEMO_USER_ID, DEFAULT_DAILY_LIMIT_INR);
        }
    }
}
