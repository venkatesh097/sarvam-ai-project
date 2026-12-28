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
    private static final long WINDOW_MILLIS = 60_000L;
    private static final int CLEANUP_THRESHOLD = 1024;
    private static final String RATE_LIMIT_BODY =
            "{\"error\":\"rate_limit_exceeded\",\"message\":\"Too many requests. Please retry shortly.\"}";

    private final ConcurrentHashMap<String, Deque<Long>> requestWindows = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "DENY");
        response.setHeader("Referrer-Policy", "no-referrer");

        String path = request.getRequestURI().substring(request.getContextPath().length());
        if ("POST".equalsIgnoreCase(request.getMethod())
                && (path.startsWith("/api/expenses/")
                || path.startsWith("/api/demo/")
                || path.startsWith("/api/assistant/")
                || path.startsWith("/api/audit/"))) {
            long retryAfterSeconds = checkRateLimit(request.getRemoteAddr());
            if (retryAfterSeconds > 0) {
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write(RATE_LIMIT_BODY);
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private long checkRateLimit(String clientIp) {
        String key = (clientIp != null && !clientIp.isBlank()) ? clientIp : "unknown";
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
            if (timestamps.size() >= MAX_REQUESTS_PER_WINDOW) {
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
