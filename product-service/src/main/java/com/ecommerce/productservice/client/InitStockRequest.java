package com.ecommerce.productservice.client;

public record InitStockRequest(
        Long productId,
        Integer quantity
) {
}
