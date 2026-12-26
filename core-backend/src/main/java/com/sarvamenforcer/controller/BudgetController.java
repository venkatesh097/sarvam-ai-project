package com.sarvamenforcer.controller;

import com.sarvamenforcer.dto.BudgetSummaryResponse;
import com.sarvamenforcer.dto.UpdateBudgetRequest;
import com.sarvamenforcer.service.ExpenseService;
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

    @PutMapping
    public BudgetSummaryResponse updateBudget(@Valid @RequestBody UpdateBudgetRequest request) {
        return expenseService.updateBudget(request.userId(), request.dailyLimitInr());
    }
}
