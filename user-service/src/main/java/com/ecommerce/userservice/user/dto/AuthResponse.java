package com.ecommerce.userservice.user.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInMs,
        String email,
        String name,
        String role
) {
    public static AuthResponse of(String token, long expiresInMs, String email, String name, String role) {
        return new AuthResponse(token, "Bearer", expiresInMs, email, name, role);
    }
}
