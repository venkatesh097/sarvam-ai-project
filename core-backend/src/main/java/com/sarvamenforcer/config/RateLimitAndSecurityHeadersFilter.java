package com.sarvamenforcer.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitAndSecurityHeadersFilter extends OncePerRequestFilter {

    private static final int MAX_REQUESTS_PER_WINDOW = 15;
    private static final int MAX_AUTH_REQUESTS_PER_WINDOW = 10;
    private static final int MAX_WIDGET_READ_REQUESTS_PER_WINDOW = 30;
    private static final long WINDOW_MILLIS = 60_000L;
    private static final int CLEANUP_THRESHOLD = 1024;
    private static final String RATE_LIMIT_BODY =
            "{\"error\":\"rate_limit_exceeded\",\"message\":\"Too many requests. Please retry shortly.\"}";
    private static final String AUTH_RATE_LIMIT_BODY =
            "{\"error\":\"rate_limit_exceeded\",\"message\":\"Too many attempts. Please wait a minute and try again.\"}";
    private static final String PERMISSIONS_POLICY =
            "microphone=(self), camera=(), geolocation=(), payment=(), usb=()";
    private static final String HSTS_VALUE = "max-age=31536000; includeSubDomains";
    private static final String CONTENT_SECURITY_POLICY = String.join("; ",
            "default-src 'self'",
            "script-src 'self' blob: https://accounts.google.com/gsi/client",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style",
            "font-src 'self' https://fonts.gstatic.com data:",
            "img-src 'self' data: blob: https://*.sarvam.ai https://*.googleusercontent.com",
            "media-src 'self' data: blob: https://*.sarvam.ai",
            "connect-src 'self' https://apps.sarvam.ai https://*.sarvam.ai wss://*.sarvam.ai https://*.livekit.cloud wss://*.livekit.cloud https://accounts.google.com/gsi/",
            "frame-src 'self' https://apps.sarvam.ai https://*.sarvam.ai https://accounts.google.com/gsi/",
            "worker-src 'self' blob: data:",
            "manifest-src 'self'"
    );

    private final ConcurrentHashMap<String, Deque<Long>> requestWindows = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "DENY");
        response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
        response.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
        response.setHeader("Permissions-Policy", PERMISSIONS_POLICY);
        response.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);

        if (isHttpsRequest(request)) {
            response.setHeader("Strict-Transport-Security", HSTS_VALUE);
        }

        String contextPath = request.getContextPath() != null ? request.getContextPath() : "";
        String path = request.getRequestURI().substring(contextPath.length());
        if (path.equals("/api") || path.startsWith("/api/")) {
            response.setHeader("Cache-Control", "no-store");
        } else if (path.equals("/sw.js")) {
            response.setHeader("Cache-Control", "no-cache");
        }

        String method = request.getMethod();
        boolean isSarvamProxy = path.equals("/api/sarvam") || path.startsWith("/api/sarvam/");
        boolean isLocalAuthMutation = "POST".equalsIgnoreCase(method)
                && (path.equals("/api/auth/register") || path.equals("/api/auth/login"));
        boolean isStandardMutatingApi = "POST".equalsIgnoreCase(method)
                && !isLocalAuthMutation
                && (path.startsWith("/api/expenses/")
                || path.startsWith("/api/demo/")
                || path.startsWith("/api/assistant/")
                || path.startsWith("/api/audit/")
                || path.startsWith("/api/auth/"));

        long retryAfterSeconds = 0L;
        String responseBody = RATE_LIMIT_BODY;
        if (isLocalAuthMutation) {
            retryAfterSeconds = checkRateLimit("auth:" + request.getRemoteAddr(), MAX_AUTH_REQUESTS_PER_WINDOW);
            responseBody = AUTH_RATE_LIMIT_BODY;
        } else if (isStandardMutatingApi || (isSarvamProxy && ("POST".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method)))) {
            retryAfterSeconds = checkRateLimit(request.getRemoteAddr(), MAX_REQUESTS_PER_WINDOW);
        } else if (isSarvamProxy && "GET".equalsIgnoreCase(method)) {
            retryAfterSeconds = checkRateLimit("sarvam-read:" + request.getRemoteAddr(), MAX_WIDGET_READ_REQUESTS_PER_WINDOW);
        }

        if (retryAfterSeconds > 0) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(responseBody);
            return;
        }

        filterChain.doFilter(request, response);
    }

    public static boolean isHttpsRequest(HttpServletRequest request) {
        if (request.isSecure()) {
            return true;
        }
        String forwardedProto = request.getHeader("X-Forwarded-Proto");
        if (forwardedProto == null || forwardedProto.isBlank()) {
            return false;
        }
        int commaIdx = forwardedProto.indexOf(',');
        String firstProto = (commaIdx >= 0 ? forwardedProto.substring(0, commaIdx) : forwardedProto).trim();
        return "https".equalsIgnoreCase(firstProto);
    }

    private long checkRateLimit(String bucketKey, int maxRequests) {
        String key = (bucketKey != null && !bucketKey.isBlank()) ? bucketKey : "unknown";
        long now = System.currentTimeMillis();
        long cutoff = now - WINDOW_MILLIS;

        if (requestWindows.size() > CLEANUP_THRESHOLD) {
            pruneStaleBuckets(cutoff);
        }

        Deque<Long> timestamps = requestWindows.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxRequests) {
                long oldest = timestamps.peekFirst();
                long remainingMillis = Math.max(1L, (oldest + WINDOW_MILLIS) - now);
                return (remainingMillis + 999L) / 1000L;
            }
            timestamps.addLast(now);
            return 0L;
        }
    }

    private void pruneStaleBuckets(long cutoff) {
        requestWindows.forEach((ip, deque) -> {
            synchronized (deque) {
                while (!deque.isEmpty() && deque.peekFirst() <= cutoff) {
                    deque.pollFirst();
                }
                if (deque.isEmpty()) {
                    requestWindows.remove(ip, deque);
                }
            }
        });
    }
}
