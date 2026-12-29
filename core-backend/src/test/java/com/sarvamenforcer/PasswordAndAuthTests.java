package com.sarvamenforcer;

import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.config.RateLimitAndSecurityHeadersFilter;
import com.sarvamenforcer.controller.AuthController;
import com.sarvamenforcer.dto.AuthStatusResponse;
import com.sarvamenforcer.dto.LoginRequest;
import com.sarvamenforcer.dto.RegisterRequest;
import com.sarvamenforcer.entity.AppUser;
import com.sarvamenforcer.entity.Budget;
import com.sarvamenforcer.repository.AppUserRepository;
import com.sarvamenforcer.repository.BudgetRepository;
import com.sarvamenforcer.service.AuthService;
import com.sarvamenforcer.service.ExpenseService;
import com.sarvamenforcer.service.PasswordHasher;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PasswordAndAuthTests {

    @Test
    void passwordHasherRoundTripUniqueSaltsAndBounds() {
        PasswordHasher hasher = new PasswordHasher();

        String h1 = hasher.hash("CorrectHorse9!");
        String h2 = hasher.hash("CorrectHorse9!");
        assertTrue(h1.startsWith("pbkdf2-sha256$210000$"));
        assertNotEquals(h1, h2, "Each hash must use a unique random salt");
        assertTrue(hasher.verify("CorrectHorse9!", h1));
        assertTrue(hasher.verify("CorrectHorse9!", h2));
        assertFalse(hasher.verify("WrongPassword!", h1));
        assertFalse(hasher.verify("CorrectHorse9! ", h1), "Trailing spaces must not be trimmed");
        assertFalse(hasher.verify("CorrectHorse9!", "malformed-hash"));
        assertFalse(hasher.verify("CorrectHorse9!", "pbkdf2-sha256$99999999$AAAA$BBBB"));

        // Intentional spaces inside valid length password are preserved.
        String spaced = "  pass word  ";
        String spacedHash = hasher.hash(spaced);
        assertTrue(hasher.verify(spaced, spacedHash));
        assertFalse(hasher.verify(spaced.trim(), spacedHash));

        // Length and whitespace validation bounds
        assertFalse(hasher.isAcceptablePassword(null));
        assertFalse(hasher.isAcceptablePassword(""));
        assertFalse(hasher.isAcceptablePassword("        "));
        assertFalse(hasher.isAcceptablePassword("1234567"));
        assertTrue(hasher.isAcceptablePassword("12345678"));
        assertTrue(hasher.isAcceptablePassword("a".repeat(128)));
        assertFalse(hasher.isAcceptablePassword("a".repeat(129)));
        assertThrows(IllegalArgumentException.class, () -> hasher.hash("short"));
    }

    @Test
    void registerValidatesInputNormalizesEmailCreatesBudgetAndIssuesSessionEvenWithoutGoogle() {
        Map<String, AppUser> storeById = new ConcurrentHashMap<>();
        AppUserRepository userRepo = mockUserRepo(storeById);
        BudgetRepository budgetRepo = mock(BudgetRepository.class);
        when(budgetRepo.findByUserId(anyString())).thenReturn(Optional.empty());
        when(budgetRepo.save(any(Budget.class))).thenAnswer(inv -> inv.getArgument(0));

        // Google GIS disabled (empty clientId) — local email/password must still work!
        AuthService authService = new AuthService(
                "",
                "super-secret-signing-key-at-least-16-bytes",
                userRepo,
                budgetRepo,
                new PasswordHasher(),
                null
        );
        AuthController controller = new AuthController(authService);

        // Invalid email -> 400
        assertEquals(
                HttpStatus.BAD_REQUEST,
                controller.register(
                        new RegisterRequest("Asha", "not-an-email", "StrongPass1!", "StrongPass1!"),
                        new MockHttpServletRequest("POST", "/api/auth/register"),
                        new MockHttpServletResponse()
                ).getStatusCode()
        );

        // Too short password -> 400
        assertEquals(
                HttpStatus.BAD_REQUEST,
                controller.register(
                        new RegisterRequest("Asha", "asha@gmail.com", "short", "short"),
                        new MockHttpServletRequest("POST", "/api/auth/register"),
                        new MockHttpServletResponse()
                ).getStatusCode()
        );

        // Too long password -> 400
        String tooLong = "x".repeat(129);
        assertEquals(
                HttpStatus.BAD_REQUEST,
                controller.register(
                        new RegisterRequest("Asha", "asha@gmail.com", tooLong, tooLong),
                        new MockHttpServletRequest("POST", "/api/auth/register"),
                        new MockHttpServletResponse()
                ).getStatusCode()
        );

        // Mismatched confirmPassword -> 400
        ResponseEntity<?> mismatchRes = controller.register(
                new RegisterRequest("Asha", "asha@gmail.com", "StrongPass1!", "Different1!"),
                new MockHttpServletRequest("POST", "/api/auth/register"),
                new MockHttpServletResponse()
        );
        assertEquals(HttpStatus.BAD_REQUEST, mismatchRes.getStatusCode());
        assertEquals("password_mismatch", ((Map<?, ?>) mismatchRes.getBody()).get("error"));

        // Valid registration with uppercase email and blank name -> 201 Created
        MockHttpServletResponse regRes = new MockHttpServletResponse();
        ResponseEntity<?> okRes = controller.register(
                new RegisterRequest("   ", "  Venkatesh.K@Gmail.COM ", "StrongPass1!", "StrongPass1!"),
                new MockHttpServletRequest("POST", "/api/auth/register"),
                regRes
        );
        assertEquals(HttpStatus.CREATED, okRes.getStatusCode());

        AuthStatusResponse status = (AuthStatusResponse) okRes.getBody();
        assertNotNull(status);
        assertFalse(status.googleAuthEnabled());
        assertTrue(status.localAuthEnabled());
        assertTrue(status.authenticated());
        assertTrue(status.user().userId().startsWith("local:"));
        assertEquals("venkatesh.k@gmail.com", status.user().email());
        assertEquals("Venkatesh", status.user().displayName());
        assertEquals("local", status.user().provider());

        // Verify default ₹500.00 budget was created
        ArgumentCaptor<Budget> budgetCaptor = ArgumentCaptor.forClass(Budget.class);
        verify(budgetRepo).save(budgetCaptor.capture());
        assertEquals(status.user().userId(), budgetCaptor.getValue().getUserId());
        assertEquals(BudgetSeeder.DEFAULT_DAILY_LIMIT_INR, budgetCaptor.getValue().getDailyLimitInr());

        // Verify HttpOnly SameSite=Lax session cookie resolves even though Google auth is disabled
        String setCookie = regRes.getHeader(HttpHeaders.SET_COOKIE);
        assertNotNull(setCookie);
        assertTrue(setCookie.contains("HttpOnly"));
        assertTrue(setCookie.contains("SameSite=Lax"));
        String cookieVal = extractCookieValue(setCookie);

        MockHttpServletRequest meReq = new MockHttpServletRequest("GET", "/api/auth/me");
        meReq.setCookies(new Cookie(AuthService.SESSION_COOKIE_NAME, cookieVal));
        assertEquals(status.user().userId(), authService.resolveUserId(meReq, "demo-user"));
        assertEquals(status.user().userId(), authService.resolveUserId(meReq, "google:999999"));
        assertTrue(controller.me(meReq).authenticated());

        // Verify ExpenseService accepts local:<uuid>
        ExpenseService expenseService = new ExpenseService(null, null, null);
        String localId = "local:" + UUID.randomUUID();
        assertEquals(localId, expenseService.normalizeUserId(localId));
    }

    @Test
    void duplicateEmailReturns409AndProtectsGoogleAccountAndLoginVerifiesCorrectly() {
        Map<String, AppUser> storeById = new ConcurrentHashMap<>();
        AppUserRepository userRepo = mockUserRepo(storeById);
        BudgetRepository budgetRepo = mock(BudgetRepository.class);
        when(budgetRepo.findByUserId(anyString())).thenReturn(Optional.empty());

        PasswordHasher hasher = new PasswordHasher();
        AuthService authService = new AuthService(
                "test-client-id.apps.googleusercontent.com",
                "super-secret-signing-key-at-least-16-bytes",
                userRepo,
                budgetRepo,
                hasher,
                null
        );
        AuthController controller = new AuthController(authService);

        // Pre-seed an existing Google-only account
        AppUser googleUser = AppUser.builder()
                .userId("google:123456789")
                .email("googleuser@gmail.com")
                .displayName("Google Person")
                .authProvider("google")
                .passwordHash(null)
                .createdAt(Instant.now())
                .lastLoginAt(Instant.now())
                .build();
        storeById.put(googleUser.getUserId(), googleUser);

        // Registering with same email (different casing) -> 409 Conflict, never overwrites Google row
        ResponseEntity<?> googleCollision = controller.register(
                new RegisterRequest("Attacker", "GoogleUser@Gmail.com", "StrongPass1!", "StrongPass1!"),
                new MockHttpServletRequest("POST", "/api/auth/register"),
                new MockHttpServletResponse()
        );
        assertEquals(HttpStatus.CONFLICT, googleCollision.getStatusCode());
        assertEquals("email_exists", ((Map<?, ?>) googleCollision.getBody()).get("error"));
        assertEquals("Google Person", storeById.get("google:123456789").getDisplayName());
        assertEquals(null, storeById.get("google:123456789").getPasswordHash());

        // Attempting password login on Google-only account -> generic 401
        ResponseEntity<?> googlePwLogin = controller.login(
                new LoginRequest("googleuser@gmail.com", "StrongPass1!"),
                new MockHttpServletRequest("POST", "/api/auth/login"),
                new MockHttpServletResponse()
        );
        assertEquals(HttpStatus.UNAUTHORIZED, googlePwLogin.getStatusCode());
        assertEquals("invalid_credentials", ((Map<?, ?>) googlePwLogin.getBody()).get("error"));

        // Register a valid local user
        ResponseEntity<?> regLocal = controller.register(
                new RegisterRequest("Meera Nair", "meera@example.com", "MySecret#2026", "MySecret#2026"),
                new MockHttpServletRequest("POST", "/api/auth/register"),
                new MockHttpServletResponse()
        );
        assertEquals(HttpStatus.CREATED, regLocal.getStatusCode());

        // Duplicate local registration -> 409
        ResponseEntity<?> dupLocal = controller.register(
                new RegisterRequest("Meera 2", "MEERA@EXAMPLE.COM", "AnotherPass1!", "AnotherPass1!"),
                new MockHttpServletRequest("POST", "/api/auth/register"),
                new MockHttpServletResponse()
        );
        assertEquals(HttpStatus.CONFLICT, dupLocal.getStatusCode());

        // Wrong password -> 401
        ResponseEntity<?> wrongPw = controller.login(
                new LoginRequest("meera@example.com", "WrongPass#2026"),
                new MockHttpServletRequest("POST", "/api/auth/login"),
                new MockHttpServletResponse()
        );
        assertEquals(HttpStatus.UNAUTHORIZED, wrongPw.getStatusCode());

        // Unknown email -> generic 401
        ResponseEntity<?> unknownEmail = controller.login(
                new LoginRequest("nobody@example.com", "MySecret#2026"),
                new MockHttpServletRequest("POST", "/api/auth/login"),
                new MockHttpServletResponse()
        );
        assertEquals(HttpStatus.UNAUTHORIZED, unknownEmail.getStatusCode());

        // Valid login -> 200 OK with cookie
        MockHttpServletResponse loginRes = new MockHttpServletResponse();
        ResponseEntity<?> okLogin = controller.login(
                new LoginRequest("Meera@Example.com", "MySecret#2026"),
                new MockHttpServletRequest("POST", "/api/auth/login"),
                loginRes
        );
        assertEquals(HttpStatus.OK, okLogin.getStatusCode());
        AuthStatusResponse loginBody = (AuthStatusResponse) okLogin.getBody();
        assertTrue(loginBody.authenticated());
        assertEquals("Meera Nair", loginBody.user().displayName());
        assertEquals("local", loginBody.user().provider());
        assertNotNull(loginRes.getHeader(HttpHeaders.SET_COOKIE));
        verify(budgetRepo, never()).deleteAll();
    }

    @Test
    void localAuthEndpointsAreRateLimitedAtTenRequestsPerMinute() throws Exception {
        RateLimitAndSecurityHeadersFilter filter = new RateLimitAndSecurityHeadersFilter();
        for (int i = 0; i < 10; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/auth/login");
            req.setRemoteAddr("203.0.113.42");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(HttpStatus.OK.value(), res.getStatus());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/auth/register");
        blockedReq.setRemoteAddr("203.0.113.42");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, new MockFilterChain());
        assertEquals(HttpStatus.TOO_MANY_REQUESTS.value(), blockedRes.getStatus());
        assertNotNull(blockedRes.getHeader("Retry-After"));
        assertTrue(blockedRes.getContentAsString().contains("Too many attempts"));
    }

    private AppUserRepository mockUserRepo(Map<String, AppUser> storeById) {
        AppUserRepository repo = mock(AppUserRepository.class);
        when(repo.findById(anyString())).thenAnswer(inv -> Optional.ofNullable(storeById.get(inv.getArgument(0))));
        when(repo.findByEmailIgnoreCase(anyString())).thenAnswer(inv -> {
            String target = ((String) inv.getArgument(0)).toLowerCase();
            return storeById.values().stream()
                    .filter(u -> u.getEmail() != null && u.getEmail().equalsIgnoreCase(target))
                    .findFirst();
        });
        when(repo.existsByEmailIgnoreCase(anyString())).thenAnswer(inv -> {
            String target = ((String) inv.getArgument(0)).toLowerCase();
            return storeById.values().stream()
                    .anyMatch(u -> u.getEmail() != null && u.getEmail().equalsIgnoreCase(target));
        });
        when(repo.save(any(AppUser.class))).thenAnswer(inv -> {
            AppUser u = inv.getArgument(0);
            storeById.put(u.getUserId(), u);
            return u;
        });
        return repo;
    }

    private String extractCookieValue(String setCookieHeader) {
        String pair = setCookieHeader.split(";", 2)[0];
        int eq = pair.indexOf('=');
        return pair.substring(eq + 1);
    }
}
