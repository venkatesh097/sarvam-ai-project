package com.sarvamenforcer.controller;

import com.sarvamenforcer.dto.AuthStatusResponse;
import com.sarvamenforcer.dto.GoogleAuthRequest;
import com.sarvamenforcer.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @GetMapping("/me")
    public AuthStatusResponse me(HttpServletRequest request) {
        return authService.getStatus(request);
    }

    @PostMapping("/google")
    public ResponseEntity<?> signInWithGoogle(
            @Valid @RequestBody GoogleAuthRequest body,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        if (!authService.isAuthEnabled()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                    "error", "auth_disabled",
                    "message", "Google Sign-In is not configured on this server."
            ));
        }

        Optional<AuthStatusResponse> signedIn = authService.signInWithGoogle(
                body.credential(),
                request,
                response
        );
        if (signedIn.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "error", "invalid_credential",
                    "message", "Invalid or expired Google ID token."
            ));
        }
        return ResponseEntity.ok(signedIn.get());
    }

    @PostMapping("/logout")
    public AuthStatusResponse logout(HttpServletRequest request, HttpServletResponse response) {
        return authService.logout(request, response);
    }
}
