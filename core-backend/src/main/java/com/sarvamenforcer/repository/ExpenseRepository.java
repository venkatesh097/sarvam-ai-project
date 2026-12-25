package com.sarvamenforcer.repository;

import com.sarvamenforcer.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    Optional<Expense> findByImageSha256(String imageSha256);

    List<Expense> findByUserIdOrderByCreatedAtDesc(String userId);

    @Query("""
            SELECT COALESCE(SUM(e.amountInr), 0)
            FROM Expense e
            WHERE e.userId = :userId
              AND e.expenseDate = :expenseDate
            """)
    BigDecimal sumAmountByUserIdAndExpenseDate(
            @Param("userId") String userId,
            @Param("expenseDate") LocalDate expenseDate
    );
}
