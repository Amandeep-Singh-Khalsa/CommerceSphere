package com.ecommerce.common.web;

import com.ecommerce.common.exception.AccessForbiddenException;

/**
 * Small helper for role checks based on the {@code X-User-Role} gateway header.
 */
public final class Roles {

    public static final String ADMIN = "ADMIN";
    public static final String CUSTOMER = "CUSTOMER";

    private Roles() {
    }

    public static void requireAdmin(String role) {
        if (!ADMIN.equals(role)) {
            throw new AccessForbiddenException("This action requires the ADMIN role");
        }
    }
}
