package com.sarvamenforcer.service;

import com.sarvamenforcer.dto.ParseReceiptResponse;
import com.sarvamenforcer.exception.AiServiceException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.InvalidMediaTypeException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiClientService {

    private static final String DEFAULT_LANGUAGE = "en-IN";
    private static final String DEFAULT_FILENAME = "receipt.jpg";

    private final RestClient aiRestClient;

    public ParseReceiptResponse parseReceipt(
            byte[] fileBytes,
            String originalFilename,
            String contentType,
            String language
    ) {
        String safeFilename = (originalFilename != null && !originalFilename.isBlank())
                ? originalFilename
                : DEFAULT_FILENAME;
        String safeLanguage = (language != null && !language.isBlank())
                ? language.trim()
                : DEFAULT_LANGUAGE;

        ByteArrayResource fileResource = new ByteArrayResource(fileBytes) {
            @Override
            public String getFilename() {
                return safeFilename;
            }
        };

        HttpHeaders fileHeaders = new HttpHeaders();
        fileHeaders.setContentType(resolveMediaType(contentType));

        // Use LinkedMultiValueMap + HttpEntity instead of MultipartBodyBuilder (avoids reactive-streams dependency).
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new HttpEntity<>(fileResource, fileHeaders));
        body.add("language", safeLanguage);

        try {
            ParseReceiptResponse response = aiRestClient.post()
                    .uri("/ai/parse-receipt")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(ParseReceiptResponse.class);

            if (response == null) {
                throw new AiServiceException(
                        HttpStatus.BAD_GATEWAY,
                        "AI service returned an empty response."
                );
            }
            return response;
        } catch (RestClientResponseException ex) {
            log.warn("AI service returned status {} for /ai/parse-receipt: {}",
                    ex.getStatusCode(), ex.getResponseBodyAsString());
            throw new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "AI service error (HTTP " + ex.getStatusCode().value() + "): " + ex.getResponseBodyAsString(),
                    ex
            );
        } catch (ResourceAccessException ex) {
            log.warn("Failed to reach AI service for /ai/parse-receipt: {}", ex.getMessage());
            throw new AiServiceException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "AI service timed out or is unreachable: " + ex.getMessage(),
                    ex
            );
        }
    }

    private MediaType resolveMediaType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
        try {
            return MediaType.parseMediaType(contentType);
        } catch (InvalidMediaTypeException ex) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
    }
}
