package com.sarvamenforcer.repository;

import com.sarvamenforcer.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    Optional<Expense> findByImageSha256(String imageSha256);

    List<Expense> findByUserIdOrderByCreatedAtDesc(String userId);

    @Transactional
    void deleteByUserId(String userId);

    @Transactional
    void deleteByUserIdAndImageSha256(String userId, String imageSha256);

    // Filter by createdAt in IST day bounds so older demo bills still count against today's budget.
    @Query("""
            SELECT COALESCE(SUM(e.amountInr), 0)
            FROM Expense e
            WHERE e.userId = :userId
              AND e.createdAt >= :startOfDay
              AND e.createdAt < :endOfDay
            """)
    BigDecimal sumAmountByUserIdAndCreatedAtBetween(
            @Param("userId") String userId,
            @Param("startOfDay") Instant startOfDay,
            @Param("endOfDay") Instant endOfDay
    );

    @Query("""
            SELECT COALESCE(SUM(e.amountInr), 0)
            FROM Expense e
            WHERE e.userId = :userId
              AND LOWER(COALESCE(e.category, '')) = 'impulse'
              AND e.createdAt >= :startOfDay
              AND e.createdAt < :endOfDay
            """)
    BigDecimal sumImpulseAmountByUserIdAndCreatedAtBetween(
            @Param("userId") String userId,
            @Param("startOfDay") Instant startOfDay,
            @Param("endOfDay") Instant endOfDay
    );

    long countByUserIdAndCreatedAtBetween(String userId, Instant startOfDay, Instant endOfDay);

    @Query(value = """
            SELECT CAST(e.created_at AT TIME ZONE 'Asia/Kolkata' AS DATE) AS istDate,
                   COALESCE(SUM(e.amount_inr), 0) AS totalSpent
            FROM expenses e
            WHERE e.user_id = :userId
              AND e.amount_inr IS NOT NULL
            GROUP BY CAST(e.created_at AT TIME ZONE 'Asia/Kolkata' AS DATE)
            ORDER BY istDate DESC
            """, nativeQuery = true)
    List<DailySpendProjection> sumDailySpendByUserIdInIst(@Param("userId") String userId);

    @Query(value = """
            SELECT CAST(e.created_at AT TIME ZONE 'Asia/Kolkata' AS DATE) AS istDate,
                   COALESCE(SUM(e.amount_inr), 0) AS totalSpent,
                   COUNT(*) AS expenseCount,
                   SUM(CASE WHEN LOWER(COALESCE(e.category, '')) = 'impulse' THEN 1 ELSE 0 END) AS impulseCount
            FROM expenses e
            WHERE e.user_id = :userId
              AND e.created_at >= :since
            GROUP BY CAST(e.created_at AT TIME ZONE 'Asia/Kolkata' AS DATE)
            ORDER BY istDate ASC
            """, nativeQuery = true)
    List<DailyHeatmapProjection> summarizeDailyActivityInIst(
            @Param("userId") String userId,
            @Param("since") Instant since
    );

    interface DailySpendProjection {
        LocalDate getIstDate();

        BigDecimal getTotalSpent();
    }

    interface DailyHeatmapProjection {
        LocalDate getIstDate();

        BigDecimal getTotalSpent();

        long getExpenseCount();

        long getImpulseCount();
    }
}
