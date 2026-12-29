package com.sarvamenforcer.dto;

public record LoginRequest(
        String email,
        String password
) {
}
