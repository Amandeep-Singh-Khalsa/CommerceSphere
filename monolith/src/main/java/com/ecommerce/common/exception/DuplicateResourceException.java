package com.ecommerce.common.exception;

/**
 * Thrown when creating an entity that would violate a uniqueness constraint
 * (e.g. registering an already-used email). Mapped to HTTP 409 Conflict.
 */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}
