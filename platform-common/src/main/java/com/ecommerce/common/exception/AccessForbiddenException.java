package com.ecommerce.common.exception;

/**
 * Thrown when the caller's role (from the {@code X-User-Role} gateway header) is
 * insufficient for the requested action. Mapped to HTTP 403.
 */
public class AccessForbiddenException extends RuntimeException {

    public AccessForbiddenException(String message) {
        super(message);
    }
}
