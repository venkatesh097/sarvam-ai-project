package com.sarvamenforcer.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;
import java.util.List;

@Configuration
public class WebCorsConfig implements WebMvcConfigurer {

    static final List<String> DEFAULT_ALLOWED_ORIGINS = List.of(
            "https://sarvam-financial-enforcer.onrender.com",
            "http://localhost:8080",
            "http://localhost:5173"
    );

    private final List<String> allowedOrigins;

    public WebCorsConfig(
            @Value("${app.allowed-origins:https://sarvam-financial-enforcer.onrender.com,http://localhost:8080,http://localhost:5173}")
            String rawAllowedOrigins
    ) {
        this.allowedOrigins = parseAllowedOrigins(rawAllowedOrigins);
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins.toArray(String[]::new))
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("Content-Type", "Accept", "Authorization", "X-Requested-With")
                .allowCredentials(false)
                .maxAge(3600);
    }

    public List<String> getAllowedOrigins() {
        return allowedOrigins;
    }

    static List<String> parseAllowedOrigins(String raw) {
        if (raw == null || raw.isBlank()) {
            return DEFAULT_ALLOWED_ORIGINS;
        }
        List<String> parsed = Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .filter(origin -> !origin.contains("*"))
                .filter(origin -> origin.startsWith("https://") || origin.startsWith("http://"))
                .distinct()
                .toList();
        return parsed.isEmpty() ? DEFAULT_ALLOWED_ORIGINS : parsed;
    }
}
