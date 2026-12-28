package com.sarvamenforcer.dto;

import jakarta.validation.constraints.NotBlank;

public record GoogleAuthRequest(
        @NotBlank(message = "credential must not be blank.")
        String credential
) {
}
