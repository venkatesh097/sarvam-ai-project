package com.sarvamenforcer.dto;

public record AuthStatusResponse(
        boolean authEnabled,
        boolean googleAuthEnabled,
        boolean localAuthEnabled,
        boolean authenticated,
        String clientId,
        AuthUserResponse user
) {
}
