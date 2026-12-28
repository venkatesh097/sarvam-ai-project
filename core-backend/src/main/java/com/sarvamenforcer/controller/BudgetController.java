package com.sarvamenforcer.controller;

import com.sarvamenforcer.dto.BudgetSummaryResponse;
import com.sarvamenforcer.dto.UpdateBudgetRequest;
import com.sarvamenforcer.service.AuthService;
import com.sarvamenforcer.service.ExpenseService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/budget")
@RequiredArgsConstructor
public class BudgetController {

    private final ExpenseService expenseService;
    private final AuthService authService;

    @PutMapping
    public BudgetSummaryResponse updateBudget(
            @Valid @RequestBody UpdateBudgetRequest request,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, request.userId());
        return expenseService.updateBudget(effectiveUserId, request.dailyLimitInr());
    }
}
