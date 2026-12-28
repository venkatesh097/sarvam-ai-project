package com.sarvamenforcer.controller;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Slf4j
@RestController
public class SarvamWidgetProxyController {

    private static final String PROXY_PREFIX = "/api/sarvam";
    private static final String UPSTREAM_HOST = "apps.sarvam.ai";
    private static final String UPSTREAM_BASE = "https://apps.sarvam.ai/api/app-runtime/";
    private static final int MAX_BODY_BYTES = 1024 * 1024; // 1 MB
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(30);

    private static final String UNCONFIGURED_BODY =
            "{\"error\":\"voice_agent_unconfigured\",\"message\":\"Live voice agent is not configured on this server.\"}";
    private static final String BAD_PATH_BODY =
            "{\"error\":\"bad_request\",\"message\":\"Invalid proxy path.\"}";
    private static final String PAYLOAD_TOO_LARGE_BODY =
            "{\"error\":\"payload_too_large\",\"message\":\"Request body exceeds 1 MB limit.\"}";
    private static final String UPSTREAM_ERROR_BODY =
            "{\"error\":\"upstream_error\",\"message\":\"Failed to reach live voice agent service.\"}";

    private final String apiKey;
    private final HttpClient httpClient;

    public SarvamWidgetProxyController(
            @Value("${sarvam.voice-agent.api-key:}") String apiKey
    ) {
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    @RequestMapping(
            path = "/api/sarvam/**",
            method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.OPTIONS}
    )
    public ResponseEntity<byte[]> proxy(HttpServletRequest request) {
        if (apiKey.isEmpty()) {
            return jsonError(HttpStatus.SERVICE_UNAVAILABLE, UNCONFIGURED_BODY);
        }

        String contextPath = request.getContextPath() != null ? request.getContextPath() : "";
        String fullPath = request.getRequestURI().substring(contextPath.length());
        String subpath = extractSafeSubpath(fullPath);
        if (subpath == null) {
            return jsonError(HttpStatus.BAD_REQUEST, BAD_PATH_BODY);
        }

        String query = request.getQueryString();
        String targetUrl = UPSTREAM_BASE + subpath + (query != null && !query.isBlank() ? "?" + query : "");
        URI targetUri;
        try {
            targetUri = URI.create(targetUrl);
        } catch (IllegalArgumentException ex) {
            return jsonError(HttpStatus.BAD_REQUEST, BAD_PATH_BODY);
        }
        if (!"https".equalsIgnoreCase(targetUri.getScheme())
                || !UPSTREAM_HOST.equalsIgnoreCase(targetUri.getHost())) {
            return jsonError(HttpStatus.BAD_REQUEST, BAD_PATH_BODY);
        }

        String method = request.getMethod().toUpperCase();
        byte[] bodyBytes = new byte[0];
        if ("POST".equals(method) || "PUT".equals(method)) {
            if (request.getContentLengthLong() > MAX_BODY_BYTES) {
                return jsonError(HttpStatus.CONTENT_TOO_LARGE, PAYLOAD_TOO_LARGE_BODY);
            }
            try {
                bodyBytes = request.getInputStream().readNBytes(MAX_BODY_BYTES + 1);
            } catch (IOException ex) {
                return jsonError(HttpStatus.BAD_REQUEST, BAD_PATH_BODY);
            }
            if (bodyBytes.length > MAX_BODY_BYTES) {
                return jsonError(HttpStatus.CONTENT_TOO_LARGE, PAYLOAD_TOO_LARGE_BODY);
            }
        }

        HttpRequest.BodyPublisher publisher = bodyBytes.length > 0
                ? HttpRequest.BodyPublishers.ofByteArray(bodyBytes)
                : HttpRequest.BodyPublishers.noBody();

        HttpRequest.Builder upstreamBuilder = HttpRequest.newBuilder(targetUri)
                .timeout(REQUEST_TIMEOUT)
                .method(method, publisher)
                .header("X-API-Key", apiKey);

        String contentType = request.getHeader(HttpHeaders.CONTENT_TYPE);
        if (contentType != null && !contentType.isBlank()) {
            upstreamBuilder.header(HttpHeaders.CONTENT_TYPE, contentType);
        }
        String accept = request.getHeader(HttpHeaders.ACCEPT);
        if (accept != null && !accept.isBlank()) {
            upstreamBuilder.header(HttpHeaders.ACCEPT, accept);
        }

        try {
            HttpResponse<byte[]> upstreamResponse = httpClient.send(
                    upstreamBuilder.build(),
                    HttpResponse.BodyHandlers.ofByteArray()
            );

            HttpHeaders responseHeaders = new HttpHeaders();
            upstreamResponse.headers().firstValue(HttpHeaders.CONTENT_TYPE)
                    .ifPresent(ct -> responseHeaders.set(HttpHeaders.CONTENT_TYPE, ct));

            byte[] responseBody = upstreamResponse.body() != null ? upstreamResponse.body() : new byte[0];
            return ResponseEntity.status(upstreamResponse.statusCode())
                    .headers(responseHeaders)
                    .body(responseBody);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.warn("Sarvam widget proxy interrupted for path={}", subpath);
            return jsonError(HttpStatus.BAD_GATEWAY, UPSTREAM_ERROR_BODY);
        } catch (IOException ex) {
            log.warn("Sarvam widget proxy error for path={}: {}", subpath, ex.getClass().getSimpleName());
            return jsonError(HttpStatus.BAD_GATEWAY, UPSTREAM_ERROR_BODY);
        }
    }

    private String extractSafeSubpath(String fullPath) {
        String raw;
        if (fullPath.equals(PROXY_PREFIX) || fullPath.equals(PROXY_PREFIX + "/")) {
            raw = "";
        } else if (fullPath.startsWith(PROXY_PREFIX + "/")) {
            raw = fullPath.substring(PROXY_PREFIX.length() + 1);
        } else {
            return null;
        }

        if (raw.contains("\\") || raw.contains("\r") || raw.contains("\n") || raw.contains("@")) {
            return null;
        }

        String decoded;
        try {
            decoded = URLDecoder.decode(raw, StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            return null;
        }
        if (decoded.contains("..") || decoded.contains("\\") || decoded.contains("\r") || decoded.contains("\n")) {
            return null;
        }
        return raw;
    }

    private ResponseEntity<byte[]> jsonError(HttpStatus status, String json) {
        return ResponseEntity.status(status)
                .contentType(MediaType.APPLICATION_JSON)
                .body(json.getBytes(StandardCharsets.UTF_8));
    }
}
