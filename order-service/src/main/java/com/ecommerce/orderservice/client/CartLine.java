package com.ecommerce.orderservice.client;

public record CartLine(
        Long productId,
        int quantity
) {
}
