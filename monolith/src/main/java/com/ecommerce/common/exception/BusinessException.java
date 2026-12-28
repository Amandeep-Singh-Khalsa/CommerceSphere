package com.ecommerce.common.exception;

/**
 * Thrown when a business rule is violated (e.g. out-of-stock, empty cart).
 * Mapped to HTTP 409 Conflict.
 */
public class BusinessException extends RuntimeException {

    public BusinessException(String message) {
        super(message);
    }
}
