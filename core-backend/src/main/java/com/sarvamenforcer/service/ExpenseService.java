package com.sarvamenforcer.service;

import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.dto.AiExtractionSummary;
import com.sarvamenforcer.dto.BudgetSummaryResponse;
import com.sarvamenforcer.dto.ExpenseListResponse;
import com.sarvamenforcer.dto.ExpenseResponse;
import com.sarvamenforcer.dto.ParseReceiptResponse;
import com.sarvamenforcer.dto.ReceiptUploadResponse;
import com.sarvamenforcer.entity.Budget;
import com.sarvamenforcer.entity.Expense;
import com.sarvamenforcer.entity.ExpenseStatus;
import com.sarvamenforcer.exception.DuplicateReceiptException;
import com.sarvamenforcer.repository.BudgetRepository;
import com.sarvamenforcer.repository.ExpenseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.HexFormat;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ExpenseService {

    private static final HexFormat HEX_FORMAT = HexFormat.of();

    private final BudgetRepository budgetRepository;
    private final ExpenseRepository expenseRepository;
    private final AiClientService aiClientService;

    public ReceiptUploadResponse ingestReceipt(MultipartFile file, String userId, String language) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded receipt file must not be empty.");
        }

        String normalizedUserId = normalizeUserId(userId);
        byte[] fileBytes = readBytes(file);
        String imageSha256 = sha256Hex(fileBytes);

        // Reject duplicates before spending latency/quota on FastAPI + Sarvam Document AI.
        expenseRepository.findByImageSha256(imageSha256).ifPresent(existing -> {
            throw new DuplicateReceiptException(imageSha256, existing.getId());
        });

        // External HTTP call intentionally runs outside a database transaction.
        ParseReceiptResponse parsed = aiClientService.parseReceipt(
                fileBytes,
                file.getOriginalFilename(),
                file.getContentType(),
                language
        );

        Expense expense = Expense.builder()
                .userId(normalizedUserId)
                .merchant(blankToNull(parsed.merchant()))
                .amountInr(scaleAmount(parsed.amountInr()))
                .expenseDate(parseDateOrNull(parsed.date()))
                .paymentMode(defaultPaymentMode(parsed.paymentMode()))
                .imageSha256(imageSha256)
                .status(parsed.needsReview() ? ExpenseStatus.PENDING_CONFIRMATION : ExpenseStatus.CONFIRMED)
                .build();

        Expense saved;
        try {
            saved = expenseRepository.save(expense);
        } catch (DataIntegrityViolationException ex) {
            // Handles concurrent uploads of the same image slipping past the pre-check.
            Long existingId = expenseRepository.findByImageSha256(imageSha256)
                    .map(Expense::getId)
                    .orElse(null);
            throw new DuplicateReceiptException(imageSha256, existingId);
        }

        BudgetSummaryResponse budgetSummary = buildBudgetSummary(normalizedUserId);
        AiExtractionSummary aiSummary = new AiExtractionSummary(
                parsed.minConfidence(),
                parsed.needsReview(),
                parsed.latencyMs()
        );
        return new ReceiptUploadResponse(ExpenseResponse.from(saved), budgetSummary, aiSummary);
    }

    public ExpenseListResponse listExpenses(String userId) {
        String normalizedUserId = normalizeUserId(userId);
        List<ExpenseResponse> expenses = expenseRepository
                .findByUserIdOrderByCreatedAtDesc(normalizedUserId)
                .stream()
                .map(ExpenseResponse::from)
                .toList();
        return new ExpenseListResponse(expenses, buildBudgetSummary(normalizedUserId));
    }

    private BudgetSummaryResponse buildBudgetSummary(String userId) {
        LocalDate today = LocalDate.now();
        BigDecimal dailyLimit = budgetRepository.findByUserId(userId)
                .map(Budget::getDailyLimitInr)
                .orElse(BudgetSeeder.DEFAULT_DAILY_LIMIT_INR)
                .setScale(2, RoundingMode.HALF_UP);

        // Sums all saved expenses (including pending review) whose receipt date is today.
        BigDecimal rawSpent = expenseRepository.sumAmountByUserIdAndExpenseDate(userId, today);
        BigDecimal spentToday = (rawSpent != null ? rawSpent : BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal remaining = dailyLimit.subtract(spentToday).setScale(2, RoundingMode.HALF_UP);

        return new BudgetSummaryResponse(userId, dailyLimit, spentToday, remaining, today);
    }

    private String normalizeUserId(String userId) {
        return (userId == null || userId.isBlank()) ? BudgetSeeder.DEMO_USER_ID : userId.trim();
    }

    private byte[] readBytes(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException ex) {
            throw new IllegalArgumentException("Failed to read uploaded receipt file.", ex);
        }
    }

    private String sha256Hex(byte[] bytes) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HEX_FORMAT.formatHex(digest.digest(bytes));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm is unavailable in this JVM.", ex);
        }
    }

    private BigDecimal scaleAmount(BigDecimal amount) {
        return amount == null ? null : amount.setScale(2, RoundingMode.HALF_UP);
    }

    private LocalDate parseDateOrNull(String rawDate) {
        if (rawDate == null || rawDate.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(rawDate.trim());
        } catch (DateTimeParseException ex) {
            log.warn("AI service returned unparseable date '{}'; storing null", rawDate);
            return null;
        }
    }

    private String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private String defaultPaymentMode(String paymentMode) {
        return (paymentMode == null || paymentMode.isBlank()) ? "unknown" : paymentMode.trim().toLowerCase();
    }
}
