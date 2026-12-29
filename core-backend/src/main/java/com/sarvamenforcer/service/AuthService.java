package com.sarvamenforcer.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.config.RateLimitAndSecurityHeadersFilter;
import com.sarvamenforcer.dto.AuthStatusResponse;
import com.sarvamenforcer.dto.AuthUserResponse;
import com.sarvamenforcer.entity.AppUser;
import com.sarvamenforcer.repository.AppUserRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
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
import java.util.Optional;
import java.util.regex.Pattern;

@Slf4j
@Service
public class AuthService {

    public static final String SESSION_COOKIE_NAME = "sarvam_session";
    private static final Duration SESSION_TTL = Duration.ofDays(7);
    private static final String HMAC_ALG = "HmacSHA256";
    private static final String GOOGLE_USER_PREFIX = "google:";
    private static final Pattern GOOGLE_SUB_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]{1,80}$");
    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();

    private final String googleClientId;
    private final byte[] signingKey;
    private final AppUserRepository appUserRepository;
    private final GoogleIdTokenVerifier tokenVerifier;

    @Autowired
    public AuthService(
            @Value("${app.auth.google-client-id:}") String googleClientId,
            @Value("${app.auth.session-signing-secret:}") String signingSecret,
            AppUserRepository appUserRepository
    ) {
        this(googleClientId, signingSecret, appUserRepository, null);
    }

    public AuthService(
            String googleClientId,
            String signingSecret,
            AppUserRepository appUserRepository,
            GoogleIdTokenVerifier tokenVerifier
    ) {
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
        this.appUserRepository = appUserRepository;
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
        if (!this.googleClientId.isEmpty()) {
            log.warn("Generated ephemeral SESSION_SIGNING_SECRET at startup; configure SESSION_SIGNING_SECRET in production so sessions persist across restarts.");
        } else {
            log.info("Google Sign-In is disabled (GOOGLE_CLIENT_ID unset); guest demo-user mode active.");
        }
        return generated;
    }

    public boolean isAuthEnabled() {
        return !googleClientId.isEmpty() && tokenVerifier != null;
    }

    public String getGoogleClientId() {
        return isAuthEnabled() ? googleClientId : null;
    }

    /**
     * Resolves the effective ledger userId for any request:
     * - Authenticated session cookie always wins (cannot override via query/body param).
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
        if (request == null || !isAuthEnabled()) {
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
        if (!isAuthEnabled()) {
            return new AuthStatusResponse(false, false, null, null);
        }
        Optional<String> uidOpt = getAuthenticatedUserId(request);
        if (uidOpt.isEmpty()) {
            return new AuthStatusResponse(true, false, googleClientId, null);
        }
        String uid = uidOpt.get();
        AuthUserResponse user = appUserRepository.findById(uid)
                .map(u -> new AuthUserResponse(u.getUserId(), u.getEmail(), u.getDisplayName(), u.getPictureUrl()))
                .orElse(new AuthUserResponse(uid, null, null, null));
        return new AuthStatusResponse(true, true, googleClientId, user);
    }

    public Optional<AuthStatusResponse> signInWithGoogle(
            String credential,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        if (!isAuthEnabled()) {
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
        if (subject == null || !GOOGLE_SUB_PATTERN.matcher(subject).matches()) {
            return Optional.empty();
        }

        String userId = GOOGLE_USER_PREFIX + subject;
        String email = sanitizeClaim(payload.getEmail(), 255);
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
                    existing.setLastLoginAt(now);
                    return existing;
                })
                .orElseGet(() -> AppUser.builder()
                        .userId(userId)
                        .email(email)
                        .displayName(displayName)
                        .pictureUrl(pictureUrl)
                        .createdAt(now)
                        .lastLoginAt(now)
                        .build());
        appUserRepository.save(user);

        String token = createSessionToken(userId, now.plus(SESSION_TTL));
        writeSessionCookie(response, token, SESSION_TTL, RateLimitAndSecurityHeadersFilter.isHttpsRequest(request));

        AuthUserResponse userDto = new AuthUserResponse(
                user.getUserId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getPictureUrl()
        );
        return Optional.of(new AuthStatusResponse(true, true, googleClientId, userDto));
    }

    public AuthStatusResponse logout(HttpServletRequest request, HttpServletResponse response) {
        writeSessionCookie(response, "", Duration.ZERO, RateLimitAndSecurityHeadersFilter.isHttpsRequest(request));
        return new AuthStatusResponse(isAuthEnabled(), false, getGoogleClientId(), null);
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
        if (!uid.startsWith(GOOGLE_USER_PREFIX)
                || !GOOGLE_SUB_PATTERN.matcher(uid.substring(GOOGLE_USER_PREFIX.length())).matches()) {
            return Optional.empty();
        }
        return Optional.of(uid);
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
