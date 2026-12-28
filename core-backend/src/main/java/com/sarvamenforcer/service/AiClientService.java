package com.sarvamenforcer.service;

import com.sarvamenforcer.dto.AiLanguagesResponse;
import com.sarvamenforcer.dto.AssistantRespondRequest;
import com.sarvamenforcer.dto.AssistantRespondResponse;
import com.sarvamenforcer.dto.AssistantTranscribeRouteResponse;
import com.sarvamenforcer.dto.EvaluateRoastRequest;
import com.sarvamenforcer.dto.EvaluateRoastResponse;
import com.sarvamenforcer.dto.LanguageOption;
import com.sarvamenforcer.dto.LanguagesResponse;
import com.sarvamenforcer.dto.ParseReceiptResponse;
import com.sarvamenforcer.dto.ParseVoiceResponse;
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
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiClientService {

    private static final String DEFAULT_LANGUAGE = "en-IN";
    private static final String DEFAULT_RECEIPT_FILENAME = "receipt.jpg";
    private static final String DEFAULT_VOICE_FILENAME = "voice.wav";

    private static final List<LanguageOption> FALLBACK_LANGUAGES = List.of(
            new LanguageOption("hi-IN", "Hindi", "हिन्दी"),
            new LanguageOption("ta-IN", "Tamil", "தமிழ்"),
            new LanguageOption("te-IN", "Telugu", "తెలుగు"),
            new LanguageOption("kn-IN", "Kannada", "ಕನ್ನಡ"),
            new LanguageOption("ml-IN", "Malayalam", "മലയാളം"),
            new LanguageOption("mr-IN", "Marathi", "मराठी"),
            new LanguageOption("bn-IN", "Bengali", "বাংলা"),
            new LanguageOption("gu-IN", "Gujarati", "ગુજરાતી"),
            new LanguageOption("pa-IN", "Punjabi", "ਪੰਜਾਬੀ"),
            new LanguageOption("od-IN", "Odia", "ଓଡ଼ିଆ"),
            new LanguageOption("en-IN", "English", "English")
    );

    private static final Map<String, LanguageOption> FALLBACK_BY_CODE = FALLBACK_LANGUAGES.stream()
            .collect(Collectors.toMap(LanguageOption::code, lang -> lang));

    private final RestClient aiRestClient;

    public LanguagesResponse getLanguages() {
        try {
            AiLanguagesResponse upstream = aiRestClient.get()
                    .uri("/ai/languages")
                    .retrieve()
                    .body(AiLanguagesResponse.class);

            if (upstream == null || upstream.languages() == null || upstream.languages().isEmpty()) {
                log.warn("AI service returned empty language list; serving fallback languages.");
                return new LanguagesResponse(FALLBACK_LANGUAGES);
            }

            List<LanguageOption> mapped = upstream.languages().stream()
                    .map(item -> {
                        LanguageOption fallback = FALLBACK_BY_CODE.get(item.code());
                        String name = (item.displayName() != null && !item.displayName().isBlank())
                                ? item.displayName()
                                : (fallback != null ? fallback.name() : item.code());
                        String nativeName = fallback != null ? fallback.nativeName() : name;
                        return new LanguageOption(item.code(), name, nativeName);
                    })
                    .toList();
            return new LanguagesResponse(mapped);
        } catch (RestClientException ex) {
            log.warn("Failed to fetch languages from AI service ({}); serving fallback languages.", ex.getMessage());
            return new LanguagesResponse(FALLBACK_LANGUAGES);
        }
    }

    public ParseReceiptResponse parseReceipt(
            byte[] fileBytes,
            String originalFilename,
            String contentType,
            String language
    ) {
        String safeLanguage = (language != null && !language.isBlank())
                ? language.trim()
                : DEFAULT_LANGUAGE;

        MultiValueMap<String, Object> body = buildMultipartFileBody(
                fileBytes, originalFilename, DEFAULT_RECEIPT_FILENAME, contentType
        );
        body.add("language", safeLanguage);

        return postMultipart("/ai/parse-receipt", body, ParseReceiptResponse.class);
    }

    public ParseVoiceResponse parseVoice(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded voice file must not be empty.");
        }
        byte[] fileBytes;
        try {
            fileBytes = file.getBytes();
        } catch (IOException ex) {
            throw new IllegalArgumentException("Failed to read uploaded voice file.", ex);
        }

        MultiValueMap<String, Object> body = buildMultipartFileBody(
                fileBytes, file.getOriginalFilename(), DEFAULT_VOICE_FILENAME, file.getContentType()
        );
        return postMultipart("/ai/parse-voice", body, ParseVoiceResponse.class);
    }

    public EvaluateRoastResponse evaluateAndRoast(EvaluateRoastRequest request) {
        try {
            EvaluateRoastResponse response = aiRestClient.post()
                    .uri("/ai/evaluate-and-roast")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(EvaluateRoastResponse.class);

            if (response == null) {
                throw new AiServiceException(
                        HttpStatus.BAD_GATEWAY,
                        "AI service returned an empty response."
                );
            }
            return response;
        } catch (RestClientResponseException ex) {
            throw translateUpstreamError("/ai/evaluate-and-roast", ex);
        } catch (ResourceAccessException ex) {
            log.warn("Failed to reach AI service for /ai/evaluate-and-roast: {}", ex.getMessage());
            throw new AiServiceException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "AI service timed out or is unreachable.",
                    ex
            );
        }
    }

    public AssistantTranscribeRouteResponse transcribeAndRouteAssistant(
            MultipartFile file,
            String textOverride,
            String languageCode,
            boolean autoDetectLanguage
    ) {
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        if (file != null && !file.isEmpty()) {
            byte[] fileBytes;
            try {
                fileBytes = file.getBytes();
            } catch (IOException ex) {
                throw new IllegalArgumentException("Failed to read uploaded audio file.", ex);
            }
            addMultipartFilePart(body, fileBytes, file.getOriginalFilename(), DEFAULT_VOICE_FILENAME, file.getContentType());
        }
        if (textOverride != null && !textOverride.isBlank()) {
            body.add("text_override", textOverride.trim());
        }
        String safeLanguage = (languageCode != null && !languageCode.isBlank())
                ? languageCode.trim()
                : "hi-IN";
        body.add("language_code", safeLanguage);
        body.add("auto_detect_language", Boolean.toString(autoDetectLanguage));

        return postMultipart("/ai/assistant/transcribe-and-route", body, AssistantTranscribeRouteResponse.class);
    }

    public AssistantRespondResponse respondAssistant(AssistantRespondRequest request) {
        try {
            AssistantRespondResponse response = aiRestClient.post()
                    .uri("/ai/assistant/respond")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(AssistantRespondResponse.class);

            if (response == null) {
                throw new AiServiceException(
                        HttpStatus.BAD_GATEWAY,
                        "AI service returned an empty response."
                );
            }
            return response;
        } catch (RestClientResponseException ex) {
            throw translateUpstreamError("/ai/assistant/respond", ex);
        } catch (ResourceAccessException ex) {
            log.warn("Failed to reach AI service for /ai/assistant/respond: {}", ex.getMessage());
            throw new AiServiceException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "AI service timed out or is unreachable.",
                    ex
            );
        }
    }

    private MultiValueMap<String, Object> buildMultipartFileBody(
            byte[] fileBytes,
            String originalFilename,
            String fallbackFilename,
            String contentType
    ) {
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        addMultipartFilePart(body, fileBytes, originalFilename, fallbackFilename, contentType);
        return body;
    }

    private void addMultipartFilePart(
            MultiValueMap<String, Object> body,
            byte[] fileBytes,
            String originalFilename,
            String fallbackFilename,
            String contentType
    ) {
        String safeFilename = (originalFilename != null && !originalFilename.isBlank())
                ? originalFilename
                : fallbackFilename;

        ByteArrayResource fileResource = new ByteArrayResource(fileBytes) {
            @Override
            public String getFilename() {
                return safeFilename;
            }
        };

        HttpHeaders fileHeaders = new HttpHeaders();
        fileHeaders.setContentType(resolveMediaType(contentType));

        // Use LinkedMultiValueMap + HttpEntity instead of MultipartBodyBuilder (avoids reactive-streams dependency).
        body.add("file", new HttpEntity<>(fileResource, fileHeaders));
    }

    private <T> T postMultipart(String uri, MultiValueMap<String, Object> body, Class<T> responseType) {
        try {
            T response = aiRestClient.post()
                    .uri(uri)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(responseType);

            if (response == null) {
                throw new AiServiceException(
                        HttpStatus.BAD_GATEWAY,
                        "AI service returned an empty response."
                );
            }
            return response;
        } catch (RestClientResponseException ex) {
            throw translateUpstreamError(uri, ex);
        } catch (ResourceAccessException ex) {
            log.warn("Failed to reach AI service for {}: {}", uri, ex.getMessage());
            throw new AiServiceException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "AI service timed out or is unreachable.",
                    ex
            );
        }
    }

    private AiServiceException translateUpstreamError(String uri, RestClientResponseException ex) {
        int code = ex.getStatusCode().value();
        log.warn("AI service returned status {} for {}: {}", code, uri, ex.getResponseBodyAsString());
        if (code == HttpStatus.BAD_REQUEST.value()) {
            return new AiServiceException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid file or request parameters.",
                    ex
            );
        }
        if (code == HttpStatus.CONTENT_TOO_LARGE.value()) {
            return new AiServiceException(
                    HttpStatus.CONTENT_TOO_LARGE,
                    "Uploaded file exceeds the AI service size limit.",
                    ex
            );
        }
        return new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI service request failed (HTTP " + code + ").",
                ex
        );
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
