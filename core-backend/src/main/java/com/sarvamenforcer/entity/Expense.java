package com.sarvamenforcer.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "expenses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Expense {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, length = 100)
    private String userId;

    // Nullable so low-confidence or partial OCR receipts can still be saved for review.
    @Column(name = "merchant", length = 255)
    private String merchant;

    @Column(name = "amount_inr", precision = 12, scale = 2)
    private BigDecimal amountInr;

    @Column(name = "expense_date")
    private LocalDate expenseDate;

    @Column(name = "payment_mode", nullable = false, length = 32)
    private String paymentMode;

    // Nullable for voice expenses; PostgreSQL UNIQUE allows multiple NULLs while deduping non-null receipt hashes.
    @Column(name = "image_sha256", unique = true, length = 64)
    private String imageSha256;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 32)
    private ExpenseStatus status;

    // Day 2 columns remain DB-nullable so Hibernate ddl-auto=update migrates existing Day 1 rows cleanly.
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "source_type", length = 16)
    private ExpenseSourceType sourceType = ExpenseSourceType.RECEIPT;

    @Column(name = "transcript", columnDefinition = "TEXT")
    private String transcript;

    @Column(name = "category", length = 32)
    private String category;

    @Column(name = "prism_confidence")
    private Double prismConfidence;

    @Column(name = "regret_score")
    private Double regretScore;

    @Column(name = "roast_text", columnDefinition = "TEXT")
    private String roastText;

    @Builder.Default
    @Column(name = "language_code", length = 16)
    private String languageCode = "hi-IN";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void initDefaults() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
        if (this.sourceType == null) {
            this.sourceType = ExpenseSourceType.RECEIPT;
        }
        if (this.languageCode == null || this.languageCode.isBlank()) {
            this.languageCode = "hi-IN";
        }
    }
}
