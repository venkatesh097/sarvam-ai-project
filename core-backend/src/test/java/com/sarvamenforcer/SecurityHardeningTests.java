package com.sarvamenforcer;

import com.sarvamenforcer.config.RateLimitAndSecurityHeadersFilter;
import com.sarvamenforcer.config.WebCorsConfig;
import com.sarvamenforcer.controller.SarvamWidgetProxyController;
import com.sarvamenforcer.exception.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpInputMessage;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.mock.http.MockHttpInputMessage;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SecurityHardeningTests {

    private static final String EXPECTED_PERMISSIONS_POLICY =
            "microphone=(self), camera=(), geolocation=(), payment=(), usb=()";

    @Test
    void filterSetsSecurityHeadersAndNoStoreOnlyOnApiRoutes() throws Exception {
        RateLimitAndSecurityHeadersFilter filter = new RateLimitAndSecurityHeadersFilter();

        MockHttpServletRequest apiReq = new MockHttpServletRequest("GET", "/api/expenses");
        MockHttpServletResponse apiRes = new MockHttpServletResponse();
        filter.doFilter(apiReq, apiRes, new MockFilterChain());

        assertEquals("nosniff", apiRes.getHeader("X-Content-Type-Options"));
        assertEquals("DENY", apiRes.getHeader("X-Frame-Options"));
        assertEquals("strict-origin-when-cross-origin", apiRes.getHeader("Referrer-Policy"));
        assertEquals("same-origin-allow-popups", apiRes.getHeader("Cross-Origin-Opener-Policy"));
        assertEquals(EXPECTED_PERMISSIONS_POLICY, apiRes.getHeader("Permissions-Policy"));
        assertEquals("no-store", apiRes.getHeader("Cache-Control"));
        assertNull(apiRes.getHeader("Strict-Transport-Security"));

        String csp = apiRes.getHeader("Content-Security-Policy");
        assertNotNull(csp);
        assertTrue(csp.contains("https://fonts.googleapis.com"));
        assertTrue(csp.contains("https://fonts.gstatic.com"));
        assertTrue(csp.contains("https://*.sarvam.ai"));
        assertTrue(csp.contains("wss://*.livekit.cloud"));
        assertTrue(csp.contains("media-src 'self' data: blob:"));
        assertTrue(csp.contains("https://accounts.google.com/gsi/client"));
        assertTrue(csp.contains("https://accounts.google.com/gsi/style"));
        assertTrue(csp.contains("https://accounts.google.com/gsi/"));
        assertTrue(csp.contains("https://*.googleusercontent.com"));

        MockHttpServletRequest staticReq = new MockHttpServletRequest("GET", "/assets/index-test.js");
        MockHttpServletResponse staticRes = new MockHttpServletResponse();
        filter.doFilter(staticReq, staticRes, new MockFilterChain());

        assertEquals("nosniff", staticRes.getHeader("X-Content-Type-Options"));
        assertEquals("DENY", staticRes.getHeader("X-Frame-Options"));
        assertNull(staticRes.getHeader("Cache-Control"));
    }

    @Test
    void filterSetsHstsWhenHttpsOrForwardedProtoHttps() throws Exception {
        RateLimitAndSecurityHeadersFilter filter = new RateLimitAndSecurityHeadersFilter();

        MockHttpServletRequest secureReq = new MockHttpServletRequest("GET", "/");
        secureReq.setSecure(true);
        MockHttpServletResponse secureRes = new MockHttpServletResponse();
        filter.doFilter(secureReq, secureRes, new MockFilterChain());
        assertEquals(
                "max-age=31536000; includeSubDomains",
                secureRes.getHeader("Strict-Transport-Security")
        );

        MockHttpServletRequest proxiedReq = new MockHttpServletRequest("GET", "/");
        proxiedReq.addHeader("X-Forwarded-Proto", "https, http");
        MockHttpServletResponse proxiedRes = new MockHttpServletResponse();
        filter.doFilter(proxiedReq, proxiedRes, new MockFilterChain());
        assertEquals(
                "max-age=31536000; includeSubDomains",
                proxiedRes.getHeader("Strict-Transport-Security")
        );

        MockHttpServletRequest httpReq = new MockHttpServletRequest("GET", "/");
        httpReq.addHeader("X-Forwarded-Proto", "http");
        MockHttpServletResponse httpRes = new MockHttpServletResponse();
        filter.doFilter(httpReq, httpRes, new MockFilterChain());
        assertNull(httpRes.getHeader("Strict-Transport-Security"));
    }

    @Test
    void corsRejectsWildcardOriginsAndFallsBackSafely() {
        WebCorsConfig wildcardOnly = new WebCorsConfig("*, https://*.evil.test");
        List<String> fallback = wildcardOnly.getAllowedOrigins();
        assertTrue(fallback.contains("https://sarvam-financial-enforcer.onrender.com"));
        assertTrue(fallback.contains("http://localhost:8080"));
        assertTrue(fallback.contains("http://localhost:5173"));
        assertTrue(fallback.stream().noneMatch(o -> o.contains("*")));

        WebCorsConfig custom = new WebCorsConfig(" https://app.example.com , * , http://localhost:5173 ");
        assertEquals(List.of("https://app.example.com", "http://localhost:5173"), custom.getAllowedOrigins());
    }

    @Test
    void proxyRejectsTraversalDoubleEncodingOversizedAndNeverLeaksKey() {
        String fakeSecret = "sk_test_super_secret_value_12345";
        SarvamWidgetProxyController controller = new SarvamWidgetProxyController(fakeSecret);

        List<String> badPaths = List.of(
                "/api/sarvam/../secrets",
                "/api/sarvam/%2e%2e/secrets",
                "/api/sarvam/%252e%252e/secrets",
                "/api/sarvam/..;/admin",
                "/api/sarvam/foo%5cbar",
                "/api/sarvam/foo%00bar",
                "/api/sarvam/user@evil.test/x",
                "/api/sarvam/https://evil.test"
        );
        for (String badPath : badPaths) {
            MockHttpServletRequest req = new MockHttpServletRequest("GET", badPath);
            ResponseEntity<byte[]> res = controller.proxy(req);
            assertEquals(HttpStatus.BAD_REQUEST, res.getStatusCode(), "Expected 400 for " + badPath);
            String body = new String(res.getBody(), StandardCharsets.UTF_8);
            assertFalse(body.contains(fakeSecret));
        }

        MockHttpServletRequest hugeReq = new MockHttpServletRequest("POST", "/api/sarvam/sessions");
        hugeReq.setContent(new byte[(1024 * 1024) + 1]);
        ResponseEntity<byte[]> hugeRes = controller.proxy(hugeReq);
        assertEquals(HttpStatus.CONTENT_TOO_LARGE, hugeRes.getStatusCode());
        assertFalse(new String(hugeRes.getBody(), StandardCharsets.UTF_8).contains(fakeSecret));

        SarvamWidgetProxyController unconfigured = new SarvamWidgetProxyController("");
        ResponseEntity<byte[]> unconfRes = unconfigured.proxy(new MockHttpServletRequest("GET", "/api/sarvam/sessions"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, unconfRes.getStatusCode());
    }

    @Test
    void globalExceptionHandlerSanitizesInternalErrorDetails() {
        GlobalExceptionHandler handler = new GlobalExceptionHandler();

        HttpInputMessage inputMsg = new MockHttpInputMessage(new byte[0]);
        HttpMessageNotReadableException unreadable = new HttpMessageNotReadableException(
                "JSON parse error: Cannot deserialize com.sarvamenforcer.dto.SplitExpenseRequest",
                inputMsg
        );
        ResponseEntity<Map<String, Object>> badJsonRes = handler.handleUnreadableBody(unreadable);
        assertEquals(HttpStatus.BAD_REQUEST, badJsonRes.getStatusCode());
        assertEquals("Malformed JSON request body.", badJsonRes.getBody().get("message"));

        MissingServletRequestPartException missingPart = new MissingServletRequestPartException("file");
        ResponseEntity<Map<String, Object>> missingRes = handler.handleMissingPart(missingPart);
        assertEquals(HttpStatus.BAD_REQUEST, missingRes.getStatusCode());
        assertEquals("Required upload part 'file' is missing.", missingRes.getBody().get("message"));

        ResponseEntity<Map<String, Object>> errRes = handler.handleUnexpected(
                new RuntimeException("SELECT * FROM expenses password=secret")
        );
        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, errRes.getStatusCode());
        assertEquals("An unexpected error occurred.", errRes.getBody().get("message"));
        assertFalse(errRes.getBody().toString().contains("SELECT"));
    }
}
