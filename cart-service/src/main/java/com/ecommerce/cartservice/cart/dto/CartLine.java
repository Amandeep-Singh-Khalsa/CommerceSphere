package com.ecommerce.cartservice.cart.dto;

/**
 * Minimal cart line returned to order-service on checkout (internal).
 */
public record CartLine(
        Long productId,
        int quantity
) {
}
