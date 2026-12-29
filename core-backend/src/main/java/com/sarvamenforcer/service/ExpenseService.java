package com.sarvamenforcer.service;

import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.dto.AiExtractionSummary;
import com.sarvamenforcer.dto.BudgetSummaryResponse;
import com.sarvamenforcer.dto.ConfirmExpenseRequest;
import com.sarvamenforcer.dto.ConfirmExpenseResponse;
import com.sarvamenforcer.dto.DemoResetResponse;
import com.sarvamenforcer.dto.EnforcementSummary;
import com.sarvamenforcer.dto.EvaluateRoastRequest;
import com.sarvamenforcer.dto.EvaluateRoastResponse;
import com.sarvamenforcer.dto.ExpenseListResponse;
import com.sarvamenforcer.dto.ExpenseResponse;
import com.sarvamenforcer.dto.HeatmapDayResponse;
import com.sarvamenforcer.dto.HeatmapResponse;
import com.sarvamenforcer.dto.ParseReceiptResponse;
import com.sarvamenforcer.dto.ParseVoiceResponse;
import com.sarvamenforcer.dto.ReceiptUploadResponse;
import com.sarvamenforcer.dto.SplitExpenseRequest;
import com.sarvamenforcer.dto.SplitExpenseResponse;
import com.sarvamenforcer.dto.StreakSummaryResponse;
import com.sarvamenforcer.dto.VoiceExtractionSummary;
import com.sarvamenforcer.dto.VoiceUploadResponse;
import com.sarvamenforcer.entity.Budget;
import com.sarvamenforcer.entity.Expense;
import com.sarvamenforcer.entity.ExpenseSourceType;
import com.sarvamenforcer.entity.ExpenseStatus;
import com.sarvamenforcer.exception.DuplicateReceiptException;
import com.sarvamenforcer.exception.ExpenseNotFoundException;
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
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class ExpenseService {

    public static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");
    public static final String DEFAULT_ROAST_LANGUAGE = "hi-IN";
    public static final String DEFAULT_OCR_LANGUAGE = "en-IN";
    public static final String DEFAULT_PERSONA = "strict_ca";

    private static final HexFormat HEX_FORMAT = HexFormat.of();
    private static final String UNKNOWN_MERCHANT = "Unknown Merchant";
    private static final Pattern USER_ID_PATTERN = Pattern.compile("^(?:(?:google|local):)?[a-zA-Z0-9_-]{1,80}$");
    private static final BigDecimal HEATMAP_LEVEL_3_RATIO = new BigDecimal("0.25");
    private static final BigDecimal HEATMAP_LEVEL_4_RATIO = new BigDecimal("0.60");
    private static final Pattern CONTROL_CHARS_PATTERN = Pattern.compile("[\\x00-\\x1f\\x7f]");
    private static final Set<String> SUPPORTED_PERSONAS = Set.of(
            "strict_ca", "indian_parent", "sarcastic_friend"
    );
    private static final Map<String, String> SUPPORTED_LANGUAGES = Map.ofEntries(
            Map.entry("hi-in", "hi-IN"),
            Map.entry("ta-in", "ta-IN"),
            Map.entry("te-in", "te-IN"),
            Map.entry("kn-in", "kn-IN"),
            Map.entry("ml-in", "ml-IN"),
            Map.entry("mr-in", "mr-IN"),
            Map.entry("bn-in", "bn-IN"),
            Map.entry("gu-in", "gu-IN"),
            Map.entry("pa-in", "pa-IN"),
            Map.entry("od-in", "od-IN"),
            Map.entry("en-in", "en-IN")
    );

    private final BudgetRepository budgetRepository;
    private final ExpenseRepository expenseRepository;
    private final AiClientService aiClientService;

    public ReceiptUploadResponse ingestReceipt(
            MultipartFile file,
            String userId,
            String ocrLanguage,
            String languageCode
    ) {
        return ingestReceipt(file, userId, ocrLanguage, languageCode, DEFAULT_PERSONA);
    }

    public ReceiptUploadResponse ingestReceipt(
            MultipartFile file,
            String userId,
            String ocrLanguage,
            String languageCode,
            String persona
    ) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded receipt file must not be empty.");
        }

        String normalizedUserId = normalizeUserId(userId);
        String normalizedOcrLanguage = normalizeLanguageCode(ocrLanguage, DEFAULT_OCR_LANGUAGE, "language");
        String normalizedLanguageCode = normalizeLanguageCode(languageCode, DEFAULT_ROAST_LANGUAGE, "languageCode");
        String normalizedPersona = normalizePersona(persona);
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
                normalizedOcrLanguage
        );

        Expense expense = Expense.builder()
                .userId(normalizedUserId)
                .sourceType(ExpenseSourceType.RECEIPT)
                .merchant(blankToNull(parsed.merchant()))
                .amountInr(scaleAmount(parsed.amountInr()))
                .expenseDate(parseDateOrNull(parsed.date()))
                .paymentMode(defaultPaymentMode(parsed.paymentMode()))
                .imageSha256(imageSha256)
                .languageCode(normalizedLanguageCode)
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
        EnforcementOutcome outcome = applyEnforcement(saved, budgetSummary, normalizedLanguageCode, normalizedPersona);
        AiExtractionSummary aiSummary = new AiExtractionSummary(
                parsed.minConfidence(),
                parsed.needsReview(),
                parsed.latencyMs()
        );
        return new ReceiptUploadResponse(
                ExpenseResponse.from(outcome.expense()),
                budgetSummary,
                aiSummary,
                outcome.enforcement(),
                outcome.warning()
        );
    }

    public VoiceUploadResponse ingestVoice(MultipartFile file, String userId, String languageCode) {
        return ingestVoice(file, userId, languageCode, DEFAULT_PERSONA);
    }

    public VoiceUploadResponse ingestVoice(
            MultipartFile file,
            String userId,
            String languageCode,
            String persona
    ) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded voice file must not be empty.");
        }

        String normalizedUserId = normalizeUserId(userId);
        String normalizedLanguageCode = normalizeLanguageCode(languageCode, DEFAULT_ROAST_LANGUAGE, "languageCode");
        String normalizedPersona = normalizePersona(persona);

        // Voice expenses skip SHA-256 image deduplication and store imageSha256 = null.
        ParseVoiceResponse parsed = aiClientService.parseVoice(file);

        Expense expense = Expense.builder()
                .userId(normalizedUserId)
                .sourceType(ExpenseSourceType.VOICE)
                .transcript(blankToNull(parsed.transcript()))
                .merchant(blankToNull(parsed.merchant()))
                .amountInr(scaleAmount(parsed.amountInr()))
                .expenseDate(LocalDate.now(IST_ZONE))
                .paymentMode("unknown")
                .imageSha256(null)
                .languageCode(normalizedLanguageCode)
                .status(parsed.needsReview() ? ExpenseStatus.PENDING_CONFIRMATION : ExpenseStatus.CONFIRMED)
                .build();

        Expense saved = expenseRepository.save(expense);
        BudgetSummaryResponse budgetSummary = buildBudgetSummary(normalizedUserId);
        EnforcementOutcome outcome = applyEnforcement(saved, budgetSummary, normalizedLanguageCode, normalizedPersona);
        VoiceExtractionSummary aiSummary = new VoiceExtractionSummary(
                parsed.transcript(),
                parsed.needsReview(),
                parsed.latencyMs()
        );
        return new VoiceUploadResponse(
                ExpenseResponse.from(outcome.expense()),
                budgetSummary,
                aiSummary,
                outcome.enforcement(),
                outcome.warning()
        );
    }

    public ExpenseListResponse listExpenses(String userId) {
        String normalizedUserId = normalizeUserId(userId);
        List<ExpenseResponse> expenses = expenseRepository
                .findByUserIdOrderByCreatedAtDesc(normalizedUserId)
                .stream()
                .map(ExpenseResponse::from)
                .toList();
        BudgetSummaryResponse budgetSummary = buildBudgetSummary(normalizedUserId);
        StreakSummaryResponse streakSummary = buildStreakSummary(normalizedUserId, budgetSummary);
        return new ExpenseListResponse(expenses, budgetSummary, streakSummary);
    }

    public SplitExpenseResponse splitExpense(Long id, SplitExpenseRequest request) {
        return splitExpense(id, request, null);
    }

    public SplitExpenseResponse splitExpense(Long id, SplitExpenseRequest request, String requesterUserId) {
        if (request == null) {
            throw new IllegalArgumentException("Request body must not be empty.");
        }
        boolean hasSplitCount = request.splitCount() != null;
        boolean hasMyShare = request.myShareInr() != null;
        if (hasSplitCount == hasMyShare) {
            throw new IllegalArgumentException("Provide exactly one of splitCount (2..20) or myShareInr (> 0).");
        }

        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new ExpenseNotFoundException(id));
        enforceOwnership(expense, requesterUserId, id);

        if (hasSplitCount) {
            int splitCount = request.splitCount();
            if (splitCount < 2 || splitCount > 20) {
                throw new IllegalArgumentException("splitCount must be between 2 and 20.");
            }
            BigDecimal currentAmount = expense.getAmountInr();
            if (currentAmount == null || currentAmount.compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("Cannot split an expense without a positive amountInr.");
            }
            BigDecimal splitAmount = currentAmount.divide(
                    BigDecimal.valueOf(splitCount),
                    2,
                    RoundingMode.HALF_UP
            );
            expense.setAmountInr(splitAmount);

            String currentMerchant = expense.getMerchant();
            String baseMerchant = (currentMerchant != null && !currentMerchant.isBlank())
                    ? currentMerchant.trim()
                    : UNKNOWN_MERCHANT;
            if (!baseMerchant.contains("(Split 1/")) {
                expense.setMerchant(baseMerchant + " (Split 1/" + splitCount + ")");
            }
        } else {
            BigDecimal myShare = request.myShareInr();
            if (myShare.compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("myShareInr must be greater than 0.");
            }
            expense.setAmountInr(myShare.setScale(2, RoundingMode.HALF_UP));
        }

        Expense saved = expenseRepository.save(expense);
        BudgetSummaryResponse budgetSummary = buildBudgetSummary(saved.getUserId());
        StreakSummaryResponse streakSummary = buildStreakSummary(saved.getUserId(), budgetSummary);
        return new SplitExpenseResponse(ExpenseResponse.from(saved), budgetSummary, streakSummary);
    }

    public ConfirmExpenseResponse confirmExpense(Long id, ConfirmExpenseRequest request) {
        return confirmExpense(id, request, null);
    }

    public ConfirmExpenseResponse confirmExpense(Long id, ConfirmExpenseRequest request, String requesterUserId) {
        if (request == null || request.amountInr() == null
                || request.amountInr().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("amountInr must be greater than 0.");
        }

        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new ExpenseNotFoundException(id));
        enforceOwnership(expense, requesterUserId, id);

        if (request.merchant() != null && !request.merchant().isBlank()) {
            String sanitized = sanitizeMerchant(request.merchant());
            if (sanitized != null) {
                expense.setMerchant(sanitized);
            }
        }
        expense.setAmountInr(request.amountInr().setScale(2, RoundingMode.HALF_UP));
        expense.setStatus(ExpenseStatus.CONFIRMED);

        Expense saved = expenseRepository.save(expense);
        BudgetSummaryResponse budgetSummary = buildBudgetSummary(saved.getUserId());
        StreakSummaryResponse streakSummary = buildStreakSummary(saved.getUserId(), budgetSummary);
        return new ConfirmExpenseResponse(ExpenseResponse.from(saved), budgetSummary, streakSummary);
    }

    public ConfirmExpenseResponse createLowConfidenceDemoExpense(String userId) {
        String normalizedUserId = normalizeUserId(userId);
        Expense demo = Expense.builder()
                .userId(normalizedUserId)
                .sourceType(ExpenseSourceType.RECEIPT)
                .merchant("Blurry Chai Tapri Bill")
                .amountInr(new BigDecimal("185.00"))
                .expenseDate(LocalDate.now(IST_ZONE))
                .paymentMode("upi")
                .imageSha256(null)
                .prismConfidence(0.48)
                .languageCode(DEFAULT_ROAST_LANGUAGE)
                .status(ExpenseStatus.PENDING_CONFIRMATION)
                .build();

        Expense saved = expenseRepository.save(demo);
        BudgetSummaryResponse budgetSummary = buildBudgetSummary(normalizedUserId);
        StreakSummaryResponse streakSummary = buildStreakSummary(normalizedUserId, budgetSummary);
        return new ConfirmExpenseResponse(ExpenseResponse.from(saved), budgetSummary, streakSummary);
    }

    public void deleteReceiptByUserAndSha256(String userId, byte[] fileBytes) {
        String normalizedUserId = normalizeUserId(userId);
        String sha256 = sha256Hex(fileBytes);
        expenseRepository.deleteByUserIdAndImageSha256(normalizedUserId, sha256);
    }

    public void ensureDuplicateSeedExists(String userId, byte[] fileBytes) {
        String normalizedUserId = normalizeUserId(userId);
        String sha256 = sha256Hex(fileBytes);
        if (expenseRepository.findByImageSha256(sha256).isPresent()) {
            return;
        }
        Expense seed = Expense.builder()
                .userId(normalizedUserId)
                .sourceType(ExpenseSourceType.RECEIPT)
                .merchant("Demo Duplicate Receipt")
                .amountInr(new BigDecimal("199.00"))
                .expenseDate(LocalDate.now(IST_ZONE))
                .paymentMode("upi")
                .imageSha256(sha256)
                .languageCode(DEFAULT_ROAST_LANGUAGE)
                .status(ExpenseStatus.CONFIRMED)
                .build();
        try {
            expenseRepository.save(seed);
        } catch (DataIntegrityViolationException ignored) {
            // Another concurrent request inserted the same SHA-256 seed first.
        }
    }

    public DemoResetResponse resetDemoUser(String userId) {
        String normalizedUserId = normalizeUserId(userId);
        expenseRepository.deleteByUserId(normalizedUserId);
        BudgetSummaryResponse budgetSummary = updateBudget(normalizedUserId, BudgetSeeder.DEFAULT_DAILY_LIMIT_INR);
        StreakSummaryResponse streakSummary = buildStreakSummary(normalizedUserId, budgetSummary);
        return new DemoResetResponse("reset", budgetSummary, streakSummary);
    }

    public BudgetSummaryResponse updateBudget(String userId, BigDecimal dailyLimitInr) {
        if (dailyLimitInr == null || dailyLimitInr.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("dailyLimitInr must be non-negative.");
        }

        String normalizedUserId = normalizeUserId(userId);
        BigDecimal scaledLimit = dailyLimitInr.setScale(2, RoundingMode.HALF_UP);

        Budget budget = budgetRepository.findByUserId(normalizedUserId)
                .map(existing -> {
                    existing.setDailyLimitInr(scaledLimit);
                    return existing;
                })
                .orElseGet(() -> new Budget(normalizedUserId, scaledLimit));
        budgetRepository.save(budget);

        return buildBudgetSummary(normalizedUserId);
    }

    public Expense saveAssistantVoiceExpense(
            String userId,
            String transcript,
            String merchant,
            BigDecimal amountInr,
            String splitNote,
            String languageCode
    ) {
        String label = blankToNull(merchant);
        String cleanSplit = blankToNull(splitNote);
        if (cleanSplit != null) {
            if (label == null) {
                label = "Expense (" + cleanSplit + ")";
            } else if (!label.toLowerCase(Locale.ROOT).contains("split")) {
                label = label + " (" + cleanSplit + ")";
            }
        }
        Expense expense = Expense.builder()
                .userId(userId)
                .sourceType(ExpenseSourceType.VOICE)
                .transcript(blankToNull(transcript))
                .merchant(label)
                .amountInr(scaleAmount(amountInr))
                .expenseDate(LocalDate.now(IST_ZONE))
                .paymentMode("unknown")
                .imageSha256(null)
                .languageCode(languageCode)
                .status(amountInr != null && amountInr.compareTo(BigDecimal.ZERO) > 0
                        ? ExpenseStatus.CONFIRMED
                        : ExpenseStatus.PENDING_CONFIRMATION)
                .build();
        return expenseRepository.save(expense);
    }

    public Expense attachAssistantReply(Expense expense, String replyText, String languageCode) {
        expense.setRoastText(blankToNull(replyText));
        expense.setLanguageCode(languageCode);
        return expenseRepository.save(expense);
    }

    private EnforcementOutcome applyEnforcement(
            Expense saved,
            BudgetSummaryResponse budgetSummary,
            String languageCode,
            String persona
    ) {
        BigDecimal amount = saved.getAmountInr();
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            return new EnforcementOutcome(
                    saved,
                    null,
                    "Skipped enforcement: expense amount is missing or non-positive."
            );
        }

        String merchantForRoast = saved.getMerchant() != null ? saved.getMerchant() : UNKNOWN_MERCHANT;
        EvaluateRoastRequest request = new EvaluateRoastRequest(
                merchantForRoast,
                amount,
                budgetSummary.dailyLimitInr(),
                budgetSummary.spentTodayInr(),
                languageCode,
                normalizePersona(persona)
        );

        try {
            EvaluateRoastResponse response = aiClientService.evaluateAndRoast(request);
            saved.setCategory(blankToNull(response.category()));
            saved.setPrismConfidence(response.prismConfidence());
            saved.setRegretScore(response.regretScore());
            saved.setRoastText(blankToNull(response.roastText()));
            saved.setLanguageCode(languageCode);
            Expense updated = expenseRepository.save(saved);
            return new EnforcementOutcome(updated, EnforcementSummary.from(response), null);
        } catch (RuntimeException ex) {
            // Keep the saved expense intact even if enforcement/TTS fails or times out.
            log.warn("Enforcement failed for expenseId={}: {}", saved.getId(), ex.getMessage());
            return new EnforcementOutcome(
                    saved,
                    null,
                    "Expense saved, but AI enforcement is temporarily unavailable."
            );
        }
    }

    public BudgetSummaryResponse buildBudgetSummary(String userId) {
        LocalDate todayIst = LocalDate.now(IST_ZONE);
        Instant startOfDay = todayIst.atStartOfDay(IST_ZONE).toInstant();
        Instant endOfDay = todayIst.plusDays(1).atStartOfDay(IST_ZONE).toInstant();

        BigDecimal dailyLimit = budgetRepository.findByUserId(userId)
                .map(Budget::getDailyLimitInr)
                .orElse(BudgetSeeder.DEFAULT_DAILY_LIMIT_INR)
                .setScale(2, RoundingMode.HALF_UP);

        // Sums all expenses logged today in IST (regardless of printed historical receipt date).
        BigDecimal rawSpent = expenseRepository.sumAmountByUserIdAndCreatedAtBetween(
                userId, startOfDay, endOfDay
        );
        BigDecimal spentToday = (rawSpent != null ? rawSpent : BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal remaining = dailyLimit.subtract(spentToday).setScale(2, RoundingMode.HALF_UP);

        return new BudgetSummaryResponse(userId, dailyLimit, spentToday, remaining, todayIst);
    }

    public StreakSummaryResponse buildStreakSummary(String userId, BudgetSummaryResponse budgetSummary) {
        BigDecimal dailyLimit = budgetSummary.dailyLimitInr();
        BigDecimal spentToday = budgetSummary.spentTodayInr();
        LocalDate todayIst = budgetSummary.asOfDate();

        boolean underBudgetToday = spentToday.compareTo(dailyLimit) <= 0;
        BigDecimal savedTodayInr = dailyLimit.subtract(spentToday)
                .max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);

        List<ExpenseRepository.DailySpendProjection> rows = expenseRepository.sumDailySpendByUserIdInIst(userId);
        if (rows.isEmpty()) {
            return new StreakSummaryResponse(underBudgetToday, savedTodayInr, 0, BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        }

        Map<LocalDate, BigDecimal> spendByDate = new LinkedHashMap<>();
        LocalDate earliestDate = todayIst;
        BigDecimal totalSaved = BigDecimal.ZERO;

        for (ExpenseRepository.DailySpendProjection row : rows) {
            LocalDate date = row.getIstDate();
            BigDecimal daySpend = (row.getTotalSpent() != null ? row.getTotalSpent() : BigDecimal.ZERO)
                    .setScale(2, RoundingMode.HALF_UP);
            spendByDate.put(date, daySpend);
            if (date.isBefore(earliestDate)) {
                earliestDate = date;
            }
            totalSaved = totalSaved.add(dailyLimit.subtract(daySpend).max(BigDecimal.ZERO));
        }

        int streakDays = 0;
        LocalDate cursor = underBudgetToday ? todayIst : todayIst.minusDays(1);
        while (!cursor.isBefore(earliestDate)) {
            BigDecimal daySpend = spendByDate.getOrDefault(cursor, BigDecimal.ZERO);
            if (daySpend.compareTo(dailyLimit) > 0) {
                break;
            }
            streakDays++;
            cursor = cursor.minusDays(1);
        }

        return new StreakSummaryResponse(
                underBudgetToday,
                savedTodayInr,
                streakDays,
                totalSaved.setScale(2, RoundingMode.HALF_UP)
        );
    }

    public HeatmapResponse buildHeatmap(String userId, int requestedDays) {
        String normalizedUserId = normalizeUserId(userId);
        int days = Math.max(1, Math.min(365, requestedDays));
        LocalDate todayIst = LocalDate.now(IST_ZONE);
        LocalDate startDate = todayIst.minusDays(days - 1L);
        Instant since = startDate.atStartOfDay(IST_ZONE).toInstant();

        BigDecimal dailyCap = budgetRepository.findByUserId(normalizedUserId)
                .map(Budget::getDailyLimitInr)
                .orElse(BudgetSeeder.DEFAULT_DAILY_LIMIT_INR)
                .setScale(2, RoundingMode.HALF_UP);

        List<ExpenseRepository.DailyHeatmapProjection> projections =
                expenseRepository.summarizeDailyActivityInIst(normalizedUserId, since);
        Map<LocalDate, ExpenseRepository.DailyHeatmapProjection> byDate = new LinkedHashMap<>();
        for (ExpenseRepository.DailyHeatmapProjection row : projections) {
            if (row.getIstDate() != null) {
                byDate.put(row.getIstDate(), row);
            }
        }

        List<HeatmapDayResponse> entries = new ArrayList<>(days);
        int activeDays = 0;
        int underCapDays = 0;
        BigDecimal totalSaved = BigDecimal.ZERO;

        for (int i = 0; i < days; i++) {
            LocalDate date = startDate.plusDays(i);
            ExpenseRepository.DailyHeatmapProjection row = byDate.get(date);
            BigDecimal spent = (row != null && row.getTotalSpent() != null
                    ? row.getTotalSpent()
                    : BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            long expenseCount = row != null ? row.getExpenseCount() : 0L;
            long impulseCount = row != null ? row.getImpulseCount() : 0L;
            BigDecimal saved = expenseCount > 0
                    ? dailyCap.subtract(spent).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            int level = computeHeatmapLevel(spent, dailyCap, expenseCount);

            if (expenseCount > 0) {
                activeDays++;
                if (spent.compareTo(dailyCap) <= 0) {
                    underCapDays++;
                }
                totalSaved = totalSaved.add(saved);
            }

            entries.add(new HeatmapDayResponse(
                    date, spent, dailyCap, saved, expenseCount, impulseCount, level
            ));
        }

        return new HeatmapResponse(
                normalizedUserId,
                days,
                dailyCap,
                activeDays,
                underCapDays,
                totalSaved.setScale(2, RoundingMode.HALF_UP),
                entries
        );
    }

    /**
     * Pure GitHub-style savings discipline bucketing:
     * 0: no entries logged that day
     * 1: logged entries, over daily cap (spentInr > capInr)
     * 2: stayed within cap (0 <= savedInr < capInr * 0.25)
     * 3: strong discipline (capInr * 0.25 <= savedInr < capInr * 0.60)
     * 4: peak savings day (savedInr >= capInr * 0.60)
     */
    public static int computeHeatmapLevel(BigDecimal spentInr, BigDecimal capInr, long expenseCount) {
        if (expenseCount <= 0) {
            return 0;
        }
        BigDecimal spent = spentInr != null ? spentInr : BigDecimal.ZERO;
        BigDecimal cap = capInr != null ? capInr : BigDecimal.ZERO;
        if (spent.compareTo(cap) > 0) {
            return 1;
        }
        if (cap.compareTo(BigDecimal.ZERO) <= 0) {
            return 2;
        }
        BigDecimal saved = cap.subtract(spent).max(BigDecimal.ZERO);
        BigDecimal tier3Threshold = cap.multiply(HEATMAP_LEVEL_3_RATIO);
        BigDecimal tier4Threshold = cap.multiply(HEATMAP_LEVEL_4_RATIO);
        if (saved.compareTo(tier4Threshold) >= 0) {
            return 4;
        }
        if (saved.compareTo(tier3Threshold) >= 0) {
            return 3;
        }
        return 2;
    }

    private void enforceOwnership(Expense expense, String requesterUserId, Long id) {
        if (requesterUserId == null || requesterUserId.isBlank()) {
            return;
        }
        String normalizedRequester = normalizeUserId(requesterUserId);
        if (!normalizedRequester.equals(expense.getUserId())) {
            throw new ExpenseNotFoundException(id);
        }
    }

    public String normalizeUserId(String userId) {
        if (userId == null || userId.isBlank()) {
            return BudgetSeeder.DEMO_USER_ID;
        }
        String trimmed = userId.trim();
        if (!USER_ID_PATTERN.matcher(trimmed).matches()) {
            throw new IllegalArgumentException(
                    "Invalid userId. Allowed: optional 'google:' or 'local:' prefix followed by 1-80 alphanumeric, underscore, or hyphen characters."
            );
        }
        return trimmed;
    }

    public String normalizePersona(String persona) {
        if (persona == null || persona.isBlank()) {
            return DEFAULT_PERSONA;
        }
        String normalized = persona.trim().toLowerCase(Locale.ROOT).replace('-', '_').replace(' ', '_');
        return SUPPORTED_PERSONAS.contains(normalized) ? normalized : DEFAULT_PERSONA;
    }

    public String normalizeLanguageCode(String languageCode, String defaultCode, String paramName) {
        if (languageCode == null || languageCode.isBlank()) {
            return defaultCode;
        }
        String key = languageCode.trim().replace('_', '-').toLowerCase(Locale.ROOT);
        String canonical = SUPPORTED_LANGUAGES.get(key);
        if (canonical == null) {
            throw new IllegalArgumentException(
                    "Unsupported " + paramName + ". Use one of: hi-IN, ta-IN, te-IN, kn-IN, ml-IN, mr-IN, bn-IN, gu-IN, pa-IN, od-IN, en-IN."
            );
        }
        return canonical;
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

    private String sanitizeMerchant(String raw) {
        String cleaned = CONTROL_CHARS_PATTERN.matcher(raw).replaceAll("")
                .replace("<", "")
                .replace(">", "")
                .trim();
        if (cleaned.isEmpty()) {
            return null;
        }
        return cleaned.length() > 255 ? cleaned.substring(0, 255).trim() : cleaned;
    }

    private String defaultPaymentMode(String paymentMode) {
        return (paymentMode == null || paymentMode.isBlank()) ? "unknown" : paymentMode.trim().toLowerCase();
    }

    private record EnforcementOutcome(
            Expense expense,
            EnforcementSummary enforcement,
            String warning
    ) {
    }
}
