package com.sarvamenforcer.controller;

import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.dto.ConfirmExpenseRequest;
import com.sarvamenforcer.dto.ConfirmExpenseResponse;
import com.sarvamenforcer.dto.ExpenseListResponse;
import com.sarvamenforcer.dto.HeatmapResponse;
import com.sarvamenforcer.dto.ReceiptUploadResponse;
import com.sarvamenforcer.dto.SplitExpenseRequest;
import com.sarvamenforcer.dto.SplitExpenseResponse;
import com.sarvamenforcer.dto.VoiceUploadResponse;
import com.sarvamenforcer.service.AuthService;
import com.sarvamenforcer.service.ExpenseService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/expenses")
@RequiredArgsConstructor
public class ExpenseController {

    private final ExpenseService expenseService;
    private final AuthService authService;

    @PostMapping(path = "/receipt", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ReceiptUploadResponse> uploadReceipt(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "language", defaultValue = "en-IN") String language,
            @RequestParam(value = "languageCode", defaultValue = ExpenseService.DEFAULT_ROAST_LANGUAGE) String languageCode,
            @RequestParam(value = "persona", defaultValue = ExpenseService.DEFAULT_PERSONA) String persona,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        ReceiptUploadResponse response = expenseService.ingestReceipt(file, effectiveUserId, language, languageCode, persona);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping(path = "/voice", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<VoiceUploadResponse> uploadVoice(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "languageCode", defaultValue = ExpenseService.DEFAULT_ROAST_LANGUAGE) String languageCode,
            @RequestParam(value = "persona", defaultValue = ExpenseService.DEFAULT_PERSONA) String persona,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        VoiceUploadResponse response = expenseService.ingestVoice(file, effectiveUserId, languageCode, persona);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ExpenseListResponse listExpenses(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        return expenseService.listExpenses(effectiveUserId);
    }

    @GetMapping("/heatmap")
    public HeatmapResponse getHeatmap(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "days", defaultValue = "365") int days,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        return expenseService.buildHeatmap(effectiveUserId, days);
    }

    @PatchMapping(path = "/{id}/split", consumes = MediaType.APPLICATION_JSON_VALUE)
    public SplitExpenseResponse splitExpense(
            @PathVariable("id") Long id,
            @Valid @RequestBody SplitExpenseRequest request,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, null);
        return expenseService.splitExpense(id, request, effectiveUserId);
    }

    @PatchMapping(path = "/{id}/confirm", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ConfirmExpenseResponse confirmExpense(
            @PathVariable("id") Long id,
            @Valid @RequestBody ConfirmExpenseRequest request,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, null);
        return expenseService.confirmExpense(id, request, effectiveUserId);
    }
}
