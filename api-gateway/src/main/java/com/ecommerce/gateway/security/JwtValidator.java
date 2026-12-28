package com.ecommerce.gateway.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;

/**
 * Verifies the signature/expiry of an incoming JWT and exposes the identity
 * claims the gateway injects downstream.
 */
@Component
public class JwtValidator {

    private final SecretKey key;
    private final String issuer;

    public JwtValidator(JwtProperties properties) {
        this.key = Keys.hmacShaKeyFor(properties.getSecret().getBytes(StandardCharsets.UTF_8));
        this.issuer = properties.getIssuer();
    }

    public AuthenticatedUser validate(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .requireIssuer(issuer)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        String userId = String.valueOf(claims.get("uid"));
        String email = claims.getSubject();
        String role = String.valueOf(claims.get("role"));
        return new AuthenticatedUser(userId, email, role);
    }

    public record AuthenticatedUser(String userId, String email, String role) {
    }
}
