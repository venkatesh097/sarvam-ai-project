package com.sarvamenforcer;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.sarvamenforcer.controller.AuthController;
import com.sarvamenforcer.dto.AuthStatusResponse;
import com.sarvamenforcer.dto.GoogleAuthRequest;
import com.sarvamenforcer.repository.AppUserRepository;
import com.sarvamenforcer.service.AuthService;
import com.sarvamenforcer.service.ExpenseService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.math.BigDecimal;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class HeatmapAndAuthTests {

    @Test
    void heatmapLevelBucketingCoversEveryThreshold() {
        BigDecimal cap = new BigDecimal("500.00");

        // 0: no entries logged that day
        assertEquals(0, ExpenseService.computeHeatmapLevel(BigDecimal.ZERO, cap, 0));

        // 1: logged entries, strictly over daily cap
        assertEquals(1, ExpenseService.computeHeatmapLevel(new BigDecimal("500.01"), cap, 1));
        assertEquals(1, ExpenseService.computeHeatmapLevel(new BigDecimal("950.00"), cap, 3));

        // 2: stayed within cap (0 <= saved < 25% of cap = 125)
        assertEquals(2, ExpenseService.computeHeatmapLevel(new BigDecimal("500.00"), cap, 2));
        assertEquals(2, ExpenseService.computeHeatmapLevel(new BigDecimal("375.01"), cap, 1));

        // 3: strong discipline (125 <= saved < 300)
        assertEquals(3, ExpenseService.computeHeatmapLevel(new BigDecimal("375.00"), cap, 1));
        assertEquals(3, ExpenseService.computeHeatmapLevel(new BigDecimal("200.01"), cap, 1));

        // 4: peak savings day (saved >= 60% of cap = 300)
        assertEquals(4, ExpenseService.computeHeatmapLevel(new BigDecimal("200.00"), cap, 1));
        assertEquals(4, ExpenseService.computeHeatmapLevel(BigDecimal.ZERO, cap, 1));

        // Zero-cap edge case
        assertEquals(1, ExpenseService.computeHeatmapLevel(new BigDecimal("10.00"), BigDecimal.ZERO, 1));
        assertEquals(2, ExpenseService.computeHeatmapLevel(BigDecimal.ZERO, BigDecimal.ZERO, 1));
    }

    @Test
    void normalizeUserIdAllowsGooglePrefixAndRejectsBadChars() {
        ExpenseService service = new ExpenseService(null, null, null);
        assertEquals("demo-user", service.normalizeUserId(null));
        assertEquals("demo-user", service.normalizeUserId("   "));
        assertEquals("google:109876543210123456789", service.normalizeUserId("google:109876543210123456789"));
        assertThrows(IllegalArgumentException.class, () -> service.normalizeUserId("google:bad/id"));
        assertThrows(IllegalArgumentException.class, () -> service.normalizeUserId("user; DROP TABLE"));
    }

    @Test
    void authDisabledReturnsFlagAndNeverAllowsGuestToSpoofGoogleUser() {
        AppUserRepository repo = mock(AppUserRepository.class);
        AuthService authService = new AuthService("", "", repo, null);
        AuthController controller = new AuthController(authService);

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/auth/me");
        AuthStatusResponse status = controller.me(req);
        assertFalse(status.authEnabled());
        assertFalse(status.authenticated());
        assertNull(status.clientId());
        assertNull(status.user());

        // Guest attempting to pass a google:* userId must be forced back to demo-user.
        assertEquals("demo-user", authService.resolveUserId(req, "google:1234567890"));

        ResponseEntity<?> signInRes = controller.signInWithGoogle(
                new GoogleAuthRequest("fake.jwt.token"),
                new MockHttpServletRequest("POST", "/api/auth/google"),
                new MockHttpServletResponse()
        );
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, signInRes.getStatusCode());
    }

    @Test
    void invalidGoogleTokenReturns401AndSessionCookiePreventsUserOverride() throws Exception {
        AppUserRepository repo = mock(AppUserRepository.class);
        GoogleIdTokenVerifier verifier = mock(GoogleIdTokenVerifier.class);
        when(verifier.verify(anyString())).thenReturn(null);

        AuthService authService = new AuthService(
                "test-client-id.apps.googleusercontent.com",
                "super-secret-signing-key-at-least-16-bytes",
                repo,
                verifier
        );
        AuthController controller = new AuthController(authService);

        ResponseEntity<?> badTokenRes = controller.signInWithGoogle(
                new GoogleAuthRequest("invalid.google.token"),
                new MockHttpServletRequest("POST", "/api/auth/google"),
                new MockHttpServletResponse()
        );
        assertEquals(HttpStatus.UNAUTHORIZED, badTokenRes.getStatusCode());

        // Verify signed session cookie resolves strictly to authenticated user and blocks override.
        String validCookie = invokeCreateSession(authService, "google:424242", Instant.now().plusSeconds(3600));
        MockHttpServletRequest authedReq = new MockHttpServletRequest("GET", "/api/expenses");
        authedReq.setCookies(new Cookie(AuthService.SESSION_COOKIE_NAME, validCookie));
        assertEquals("google:424242", authService.resolveUserId(authedReq, "demo-user"));
        assertEquals("google:424242", authService.resolveUserId(authedReq, "google:999999"));

        // Tampered cookie falls back strictly to demo-user.
        MockHttpServletRequest tamperedReq = new MockHttpServletRequest("GET", "/api/expenses");
        tamperedReq.setCookies(new Cookie(AuthService.SESSION_COOKIE_NAME, validCookie + "x"));
        assertEquals("demo-user", authService.resolveUserId(tamperedReq, "google:424242"));

        // Expired cookie falls back strictly to demo-user.
        String expiredCookie = invokeCreateSession(authService, "google:424242", Instant.now().minusSeconds(60));
        MockHttpServletRequest expiredReq = new MockHttpServletRequest("GET", "/api/expenses");
        expiredReq.setCookies(new Cookie(AuthService.SESSION_COOKIE_NAME, expiredCookie));
        assertEquals("demo-user", authService.resolveUserId(expiredReq, "google:424242"));
    }

    private String invokeCreateSession(AuthService service, String userId, Instant exp) throws Exception {
        var method = AuthService.class.getDeclaredMethod("createSessionToken", String.class, Instant.class);
        method.setAccessible(true);
        return (String) method.invoke(service, userId, exp);
    }
}
