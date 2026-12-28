package com.ecommerce.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String SECRET =
            "test-secret-key-test-secret-key-test-secret-key-0123456789abcdef";

    private final JwtService jwtService = new JwtService(SECRET, 3_600_000L, "ecommerce-test");

    @Test
    void generatesTokenAndExtractsSubject() {
        String token = jwtService.generateToken("alice@example.com", "CUSTOMER");

        assertThat(token).isNotBlank();
        assertThat(jwtService.extractUsername(token)).isEqualTo("alice@example.com");
    }

    @Test
    void validatesTokenForMatchingUser() {
        String token = jwtService.generateToken("bob@example.com", "ADMIN");

        assertThat(jwtService.isTokenValid(token, "bob@example.com")).isTrue();
        assertThat(jwtService.isTokenValid(token, "someone-else@example.com")).isFalse();
    }

    @Test
    void rejectsGarbageToken() {
        assertThat(jwtService.isTokenValid("not-a-real-token", "bob@example.com")).isFalse();
    }
}
