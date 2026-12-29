package com.sarvamenforcer.dto;

public record AuthUserResponse(
        String userId,
        String email,
        String displayName,
        String pictureUrl,
        String provider
) {
}
