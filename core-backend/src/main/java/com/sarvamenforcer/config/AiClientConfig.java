package com.sarvamenforcer.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.BufferingClientHttpRequestFactory;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;

@Configuration
public class AiClientConfig {

    @Bean
    public RestClient aiRestClient(
            @Value("${ai.service.base-url}") String baseUrl,
            @Value("${ai.service.api-key}") String apiKey,
            @Value("${spring.http.clients.connect-timeout:5s}") Duration connectTimeout,
            @Value("${spring.http.clients.read-timeout:45s}") Duration readTimeout
    ) {
        // Force HTTP/1.1 to avoid cleartext h2c upgrade issues with uvicorn/FastAPI multipart uploads.
        HttpClient httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(connectTimeout)
                .build();

        JdkClientHttpRequestFactory jdkFactory = new JdkClientHttpRequestFactory(httpClient);
        jdkFactory.setReadTimeout(readTimeout);

        // Buffer multipart requests so Content-Length is always sent cleanly.
        return RestClient.builder()
                .baseUrl(baseUrl)
                .defaultHeader("X-Internal-API-Key", apiKey)
                .requestFactory(new BufferingClientHttpRequestFactory(jdkFactory))
                .build();
    }
}
