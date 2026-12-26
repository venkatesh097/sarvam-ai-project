package com.sarvamenforcer.dto;

import com.sarvamenforcer.entity.Expense;
import com.sarvamenforcer.entity.ExpenseSourceType;
import com.sarvamenforcer.entity.ExpenseStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record ExpenseResponse(
        Long id,
        String userId,
        String merchant,
        BigDecimal amountInr,
        LocalDate expenseDate,
        String paymentMode,
        String imageSha256,
        ExpenseStatus status,
        ExpenseSourceType sourceType,
        String transcript,
        String category,
        Double prismConfidence,
        Double regretScore,
        String roastText,
        String languageCode,
        Instant createdAt
) {
    public static ExpenseResponse from(Expense expense) {
        return new ExpenseResponse(
                expense.getId(),
                expense.getUserId(),
                expense.getMerchant(),
                expense.getAmountInr(),
                expense.getExpenseDate(),
                expense.getPaymentMode(),
                expense.getImageSha256(),
                expense.getStatus(),
                expense.getSourceType() != null ? expense.getSourceType() : ExpenseSourceType.RECEIPT,
                expense.getTranscript(),
                expense.getCategory(),
                expense.getPrismConfidence(),
                expense.getRegretScore(),
                expense.getRoastText(),
                expense.getLanguageCode(),
                expense.getCreatedAt()
        );
    }
}
