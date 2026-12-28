package com.ecommerce.common.web;

/**
 * Names of the identity headers the API gateway injects downstream after it has
 * validated the JWT. Business services trust these headers (internal network).
 */
public final class GatewayHeaders {

    public static final String USER_ID = "X-User-Id";
    public static final String USER_EMAIL = "X-User-Email";
    public static final String USER_ROLE = "X-User-Role";

    private GatewayHeaders() {
    }
}
