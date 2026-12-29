package com.sarvamenforcer.dto;

public record RegisterRequest(
        String displayName,
        String email,
        String password,
        String confirmPassword
) {
}
