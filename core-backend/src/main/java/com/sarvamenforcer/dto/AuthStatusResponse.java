package com.sarvamenforcer.dto;

public record AuthStatusResponse(
        boolean authEnabled,
        boolean authenticated,
        String clientId,
        AuthUserResponse user
) {
}
