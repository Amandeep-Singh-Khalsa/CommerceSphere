package com.ecommerce.user;

/**
 * Application roles. Authorities are exposed to Spring Security as
 * {@code ROLE_CUSTOMER} / {@code ROLE_ADMIN}.
 */
public enum Role {
    CUSTOMER,
    ADMIN
}
