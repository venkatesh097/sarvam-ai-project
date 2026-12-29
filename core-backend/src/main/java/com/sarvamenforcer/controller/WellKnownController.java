package com.sarvamenforcer.controller;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Explicitly serves /.well-known/assetlinks.json with HTTP 200 and
 * Content-Type: application/json for Android Trusted Web Activity verification
 * (avoids static dot-directory quirks or octet-stream content types).
 */
@RestController
public class WellKnownController {

    private static final String ASSET_LINKS_PATH = "static/.well-known/assetlinks.json";

    @GetMapping(value = "/.well-known/assetlinks.json", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> assetLinks() throws IOException {
        ClassPathResource resource = new ClassPathResource(ASSET_LINKS_PATH);
        String body = resource.exists()
                ? resource.getContentAsString(StandardCharsets.UTF_8)
                : "[]\n";
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .body(body);
    }
}
