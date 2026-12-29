package com.sarvamenforcer.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.config.RateLimitAndSecurityHeadersFilter;
import com.sarvamenforcer.dto.AuthStatusResponse;
import com.sarvamenforcer.dto.AuthUserResponse;
import com.sarvamenforcer.dto.LoginRequest;
import com.sarvamenforcer.dto.RegisterRequest;
import com.sarvamenforcer.entity.AppUser;
import com.sarvamenforcer.entity.Budget;
import com.sarvamenforcer.repository.AppUserRepository;
import com.sarvamenforcer.repository.BudgetRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

@Slf4j
@Service
public class AuthService {

    public static final String SESSION_COOKIE_NAME = "sarvam_session";
    public static final String PROVIDER_GOOGLE = "google";
    public static final String PROVIDER_LOCAL = "local";

    private static final Duration SESSION_TTL = Duration.ofDays(7);
    private static final String HMAC_ALG = "HmacSHA256";
    private static final String GOOGLE_USER_PREFIX = "google:";
    private static final String LOCAL_USER_PREFIX = "local:";
    private static final int MAX_EMAIL_LENGTH = 254;
    private static final int MAX_DISPLAY_NAME_LENGTH = 80;
    private static final Pattern USER_ID_SUFFIX_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]{1,80}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
    );
    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();

    public record AuthResult(
            HttpStatus status,
            AuthStatusResponse authStatus,
            String errorCode,
            String errorMessage
    ) {
        public boolean isSuccess() {
            return authStatus != null;
        }

        public static AuthResult ok(HttpStatus status, AuthStatusResponse authStatus) {
            return new AuthResult(status, authStatus, null, null);
        }

        public static AuthResult error(HttpStatus status, String errorCode, String errorMessage) {
            return new AuthResult(status, null, errorCode, errorMessage);
        }
    }

    private final String googleClientId;
    private final byte[] signingKey;
    private final AppUserRepository appUserRepository;
    private final BudgetRepository budgetRepository;
    private final PasswordHasher passwordHasher;
    private final GoogleIdTokenVerifier tokenVerifier;

    @Autowired
    public AuthService(
            @Value("${app.auth.google-client-id:}") String googleClientId,
            @Value("${app.auth.session-signing-secret:}") String signingSecret,
            AppUserRepository appUserRepository,
            BudgetRepository budgetRepository,
            PasswordHasher passwordHasher
    ) {
        this(googleClientId, signingSecret, appUserRepository, budgetRepository, passwordHasher, null);
    }

    public AuthService(
            String googleClientId,
            String signingSecret,
            AppUserRepository appUserRepository,
            GoogleIdTokenVerifier tokenVerifier
    ) {
        this(googleClientId, signingSecret, appUserRepository, null, new PasswordHasher(), tokenVerifier);
    }

    public AuthService(
            String googleClientId,
            String signingSecret,
            AppUserRepository appUserRepository,
            BudgetRepository budgetRepository,
            PasswordHasher passwordHasher,
            GoogleIdTokenVerifier tokenVerifier
    ) {
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
        this.appUserRepository = appUserRepository;
        this.budgetRepository = budgetRepository;
        this.passwordHasher = passwordHasher != null ? passwordHasher : new PasswordHasher();
        this.signingKey = initSigningKey(signingSecret);

        if (tokenVerifier != null) {
            this.tokenVerifier = tokenVerifier;
        } else if (!this.googleClientId.isEmpty()) {
            this.tokenVerifier = new GoogleIdTokenVerifier.Builder(
                    new NetHttpTransport(),
                    GsonFactory.getDefaultInstance()
            )
                    .setAudience(Collections.singletonList(this.googleClientId))
                    .setIssuers(List.of("https://accounts.google.com", "accounts.google.com"))
                    .build();
        } else {
            this.tokenVerifier = null;
        }
    }

    private byte[] initSigningKey(String signingSecret) {
        if (signingSecret != null && signingSecret.trim().length() >= 16) {
            return signingSecret.trim().getBytes(StandardCharsets.UTF_8);
        }
        byte[] generated = new byte[32];
        new SecureRandom().nextBytes(generated);
        log.warn("Generated ephemeral SESSION_SIGNING_SECRET at startup; configure SESSION_SIGNING_SECRET (16+ chars) in production so sessions persist across restarts.");
        return generated;
    }

    public boolean isAuthEnabled() {
        return !googleClientId.isEmpty() && tokenVerifier != null;
    }

    public boolean isGoogleAuthEnabled() {
        return isAuthEnabled();
    }

    public String getGoogleClientId() {
        return isGoogleAuthEnabled() ? googleClientId : null;
    }

    /**
     * Resolves the effective ledger userId for any request:
     * - Authenticated session cookie (google: or local:) always wins (cannot override via query/body param).
     * - Unauthenticated guests are strictly scoped to demo-user (never access signed-in users).
     */
    public String resolveUserId(HttpServletRequest request, String requestedUserId) {
        Optional<String> authenticated = getAuthenticatedUserId(request);
        if (authenticated.isPresent()) {
            return authenticated.get();
        }
        return BudgetSeeder.DEMO_USER_ID;
    }

    public Optional<String> getAuthenticatedUserId(HttpServletRequest request) {
        if (request == null) {
            return Optional.empty();
        }
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return Optional.empty();
        }
        for (Cookie cookie : cookies) {
            if (SESSION_COOKIE_NAME.equals(cookie.getName())) {
                return verifySessionToken(cookie.getValue());
            }
        }
        return Optional.empty();
    }

    public AuthStatusResponse getStatus(HttpServletRequest request) {
        boolean googleEnabled = isGoogleAuthEnabled();
        String clientId = getGoogleClientId();
        Optional<String> uidOpt = getAuthenticatedUserId(request);
        if (uidOpt.isEmpty()) {
            return new AuthStatusResponse(googleEnabled, googleEnabled, true, false, clientId, null);
        }
        String uid = uidOpt.get();
        String inferredProvider = uid.startsWith(LOCAL_USER_PREFIX) ? PROVIDER_LOCAL : PROVIDER_GOOGLE;
        AuthUserResponse user = appUserRepository.findById(uid)
                .map(u -> new AuthUserResponse(
                        u.getUserId(),
                        u.getEmail(),
                        u.getDisplayName(),
                        u.getPictureUrl(),
                        normalizeProvider(u.getAuthProvider(), inferredProvider)
                ))
                .orElse(new AuthUserResponse(uid, null, null, null, inferredProvider));
        return new AuthStatusResponse(googleEnabled, googleEnabled, true, true, clientId, user);
    }

    public AuthResult registerLocal(
            RegisterRequest body,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        if (body == null) {
            return AuthResult.error(HttpStatus.BAD_REQUEST, "invalid_request", "Registration payload is required.");
        }

        String email = normalizeEmail(body.email());
        if (email == null || !isValidEmail(email)) {
            return AuthResult.error(HttpStatus.BAD_REQUEST, "invalid_email", "Please enter a valid email address.");
        }

        // Never trim passwords (spaces can be intentional).
        String password = body.password();
        if (!passwordHasher.isAcceptablePassword(password)) {
            return AuthResult.error(
                    HttpStatus.BAD_REQUEST,
                    "invalid_password",
                    "Password must be between 8 and 128 characters and cannot be blank."
            );
        }

        if (body.confirmPassword() == null || !password.equals(body.confirmPassword())) {
            return AuthResult.error(
                    HttpStatus.BAD_REQUEST,
                    "password_mismatch",
                    "Password and confirmation password do not match."
            );
        }

        String displayName = sanitizeDisplayName(body.displayName(), email);

        if (appUserRepository.findByEmailIgnoreCase(email).isPresent()) {
            return AuthResult.error(
                    HttpStatus.CONFLICT,
                    "email_exists",
                    "An account with this email already exists. Please sign in (or use Continue with Google)."
            );
        }

        String userId = LOCAL_USER_PREFIX + UUID.randomUUID();
        String passwordHash = passwordHasher.hash(password);
        Instant now = Instant.now();

        AppUser user = AppUser.builder()
                .userId(userId)
                .email(email)
                .displayName(displayName)
                .pictureUrl(null)
                .passwordHash(passwordHash)
                .authProvider(PROVIDER_LOCAL)
                .createdAt(now)
                .lastLoginAt(now)
                .build();

        try {
            appUserRepository.save(user);
        } catch (DataIntegrityViolationException ex) {
            return AuthResult.error(
                    HttpStatus.CONFLICT,
                    "email_exists",
                    "An account with this email already exists. Please sign in (or use Continue with Google)."
            );
        }

        ensureDefaultBudget(userId);
        issueSessionCookie(userId, now, request, response);

        boolean googleEnabled = isGoogleAuthEnabled();
        AuthUserResponse userDto = new AuthUserResponse(
                user.getUserId(),
                user.getEmail(),
                user.getDisplayName(),
                null,
                PROVIDER_LOCAL
        );
        return AuthResult.ok(
                HttpStatus.CREATED,
                new AuthStatusResponse(googleEnabled, googleEnabled, true, true, getGoogleClientId(), userDto)
        );
    }

    public AuthResult loginLocal(
            LoginRequest body,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        if (body == null) {
            return AuthResult.error(HttpStatus.BAD_REQUEST, "invalid_request", "Login payload is required.");
        }

        String email = normalizeEmail(body.email());
        String password = body.password();
        if (email == null || password == null || password.isEmpty()) {
            return AuthResult.error(HttpStatus.BAD_REQUEST, "missing_credentials", "Please enter both email and password.");
        }

        Optional<AppUser> userOpt = appUserRepository.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) {
            return AuthResult.error(HttpStatus.UNAUTHORIZED, "invalid_credentials", "Invalid email or password.");
        }

        AppUser user = userOpt.get();
        String storedHash = user.getPasswordHash();
        if (storedHash == null || storedHash.isBlank() || !passwordHasher.verify(password, storedHash)) {
            return AuthResult.error(HttpStatus.UNAUTHORIZED, "invalid_credentials", "Invalid email or password.");
        }

        Instant now = Instant.now();
        user.setLastLoginAt(now);
        appUserRepository.save(user);

        ensureDefaultBudget(user.getUserId());
        issueSessionCookie(user.getUserId(), now, request, response);

        boolean googleEnabled = isGoogleAuthEnabled();
        AuthUserResponse userDto = new AuthUserResponse(
                user.getUserId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getPictureUrl(),
                normalizeProvider(user.getAuthProvider(), PROVIDER_LOCAL)
        );
        return AuthResult.ok(
                HttpStatus.OK,
                new AuthStatusResponse(googleEnabled, googleEnabled, true, true, getGoogleClientId(), userDto)
        );
    }

    public Optional<AuthStatusResponse> signInWithGoogle(
            String credential,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        if (!isGoogleAuthEnabled()) {
            throw new IllegalStateException("Google Sign-In is disabled.");
        }
        if (credential == null || credential.isBlank()) {
            return Optional.empty();
        }

        GoogleIdToken idToken;
        try {
            idToken = tokenVerifier.verify(credential.trim());
        } catch (GeneralSecurityException | IOException | IllegalArgumentException ex) {
            log.warn("Rejected Google ID token verification: {}", ex.getClass().getSimpleName());
            return Optional.empty();
        }

        if (idToken == null || idToken.getPayload() == null) {
            return Optional.empty();
        }

        GoogleIdToken.Payload payload = idToken.getPayload();
        String subject = payload.getSubject();
        if (subject == null || !USER_ID_SUFFIX_PATTERN.matcher(subject).matches()) {
            return Optional.empty();
        }

        String userId = GOOGLE_USER_PREFIX + subject;
        String email = normalizeEmail(sanitizeClaim(payload.getEmail(), MAX_EMAIL_LENGTH));
        String displayName = resolveDisplayName(payload, email);
        Object rawPicture = payload.get("picture");
        String pictureUrl = (rawPicture instanceof String p && p.startsWith("https://"))
                ? sanitizeClaim(p, 512)
                : null;

        Instant now = Instant.now();
        AppUser user = appUserRepository.findById(userId)
                .map(existing -> {
                    existing.setEmail(email);
                    existing.setDisplayName(displayName);
                    existing.setPictureUrl(pictureUrl);
                    if (existing.getAuthProvider() == null || existing.getAuthProvider().isBlank()) {
                        existing.setAuthProvider(PROVIDER_GOOGLE);
                    }
                    existing.setLastLoginAt(now);
                    return existing;
                })
                .orElseGet(() -> AppUser.builder()
                        .userId(userId)
                        .email(email)
                        .displayName(displayName)
                        .pictureUrl(pictureUrl)
                        .authProvider(PROVIDER_GOOGLE)
                        .createdAt(now)
                        .lastLoginAt(now)
                        .build());
        appUserRepository.save(user);

        ensureDefaultBudget(userId);
        issueSessionCookie(userId, now, request, response);

        boolean googleEnabled = isGoogleAuthEnabled();
        AuthUserResponse userDto = new AuthUserResponse(
                user.getUserId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getPictureUrl(),
                PROVIDER_GOOGLE
        );
        return Optional.of(new AuthStatusResponse(googleEnabled, googleEnabled, true, true, googleClientId, userDto));
    }

    public AuthStatusResponse logout(HttpServletRequest request, HttpServletResponse response) {
        writeSessionCookie(response, "", Duration.ZERO, RateLimitAndSecurityHeadersFilter.isHttpsRequest(request));
        boolean googleEnabled = isGoogleAuthEnabled();
        return new AuthStatusResponse(googleEnabled, googleEnabled, true, false, getGoogleClientId(), null);
    }

    String createSessionToken(String userId, Instant expiresAt) {
        String payload = userId + "|" + expiresAt.getEpochSecond();
        String encodedPayload = B64_ENC.encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        byte[] sig = hmacSha256(encodedPayload.getBytes(StandardCharsets.UTF_8));
        return encodedPayload + "." + B64_ENC.encodeToString(sig);
    }

    Optional<String> verifySessionToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        int dot = token.indexOf('.');
        if (dot <= 0 || dot >= token.length() - 1 || token.indexOf('.', dot + 1) >= 0) {
            return Optional.empty();
        }
        String encodedPayload = token.substring(0, dot);
        String encodedSig = token.substring(dot + 1);

        byte[] providedSig;
        try {
            providedSig = B64_DEC.decode(encodedSig);
        } catch (IllegalArgumentException ex) {
            return Optional.empty();
        }

        byte[] expectedSig = hmacSha256(encodedPayload.getBytes(StandardCharsets.UTF_8));
        if (!MessageDigest.isEqual(providedSig, expectedSig)) {
            return Optional.empty();
        }

        String decodedPayload;
        try {
            decodedPayload = new String(B64_DEC.decode(encodedPayload), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            return Optional.empty();
        }

        int sep = decodedPayload.indexOf('|');
        if (sep <= 0 || sep >= decodedPayload.length() - 1) {
            return Optional.empty();
        }

        String uid = decodedPayload.substring(0, sep);
        String expStr = decodedPayload.substring(sep + 1);
        long expEpoch;
        try {
            expEpoch = Long.parseLong(expStr);
        } catch (NumberFormatException ex) {
            return Optional.empty();
        }

        if (expEpoch <= Instant.now().getEpochSecond()) {
            return Optional.empty();
        }

        String suffix = null;
        if (uid.startsWith(GOOGLE_USER_PREFIX)) {
            suffix = uid.substring(GOOGLE_USER_PREFIX.length());
        } else if (uid.startsWith(LOCAL_USER_PREFIX)) {
            suffix = uid.substring(LOCAL_USER_PREFIX.length());
        }
        if (suffix == null || !USER_ID_SUFFIX_PATTERN.matcher(suffix).matches()) {
            return Optional.empty();
        }
        return Optional.of(uid);
    }

    private void ensureDefaultBudget(String userId) {
        if (budgetRepository == null) {
            return;
        }
        if (budgetRepository.findByUserId(userId).isEmpty()) {
            budgetRepository.save(new Budget(userId, BudgetSeeder.DEFAULT_DAILY_LIMIT_INR));
        }
    }

    private void issueSessionCookie(
            String userId,
            Instant now,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        String token = createSessionToken(userId, now.plus(SESSION_TTL));
        writeSessionCookie(response, token, SESSION_TTL, RateLimitAndSecurityHeadersFilter.isHttpsRequest(request));
    }

    private byte[] hmacSha256(byte[] data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALG);
            mac.init(new SecretKeySpec(signingKey, HMAC_ALG));
            return mac.doFinal(data);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("HMAC-SHA256 unavailable.", ex);
        }
    }

    private void writeSessionCookie(
            HttpServletResponse response,
            String value,
            Duration maxAge,
            boolean secure
    ) {
        ResponseCookie cookie = ResponseCookie.from(SESSION_COOKIE_NAME, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/")
                .maxAge(maxAge)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private String normalizeEmail(String raw) {
        String cleaned = sanitizeClaim(raw, MAX_EMAIL_LENGTH);
        return cleaned != null ? cleaned.toLowerCase(Locale.ROOT) : null;
    }

    private boolean isValidEmail(String normalizedEmail) {
        return normalizedEmail != null
                && normalizedEmail.length() <= MAX_EMAIL_LENGTH
                && EMAIL_PATTERN.matcher(normalizedEmail).matches();
    }

    private String sanitizeDisplayName(String rawDisplayName, String email) {
        String cleaned = sanitizeClaim(rawDisplayName, MAX_DISPLAY_NAME_LENGTH);
        if (cleaned != null) {
            return cleaned;
        }
        int at = email.indexOf('@');
        String localPart = at > 0 ? email.substring(0, at) : email;
        String[] segments = localPart.split("[._-]+");
        String first = (segments.length > 0 && !segments[0].isBlank()) ? segments[0] : localPart;
        String sanitizedFirst = sanitizeClaim(first, MAX_DISPLAY_NAME_LENGTH);
        if (sanitizedFirst == null) {
            return "User";
        }
        return Character.toUpperCase(sanitizedFirst.charAt(0)) + sanitizedFirst.substring(1);
    }

    private String normalizeProvider(String stored, String fallback) {
        if (PROVIDER_LOCAL.equalsIgnoreCase(stored)) {
            return PROVIDER_LOCAL;
        }
        if (PROVIDER_GOOGLE.equalsIgnoreCase(stored)) {
            return PROVIDER_GOOGLE;
        }
        return fallback;
    }

    private String resolveDisplayName(GoogleIdToken.Payload payload, String fallbackEmail) {
        Object rawName = payload.get("name");
        String fullName = rawName instanceof String s ? sanitizeClaim(s, 255) : null;
        if (fullName != null) {
            return fullName;
        }
        Object rawGiven = payload.get("given_name");
        Object rawFamily = payload.get("family_name");
        String given = rawGiven instanceof String g ? sanitizeClaim(g, 120) : null;
        String family = rawFamily instanceof String f ? sanitizeClaim(f, 120) : null;
        if (given != null && family != null) {
            return sanitizeClaim(given + " " + family, 255);
        }
        if (given != null) {
            return given;
        }
        if (family != null) {
            return family;
        }
        return fallbackEmail;
    }

    private String sanitizeClaim(String raw, int maxLen) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String cleaned = raw.replaceAll("[\\x00-\\x1F\\x7F]", "").trim();
        if (cleaned.isEmpty()) {
            return null;
        }
        return cleaned.length() > maxLen ? cleaned.substring(0, maxLen) : cleaned;
    }
}
