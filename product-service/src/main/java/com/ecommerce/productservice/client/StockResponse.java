package com.ecommerce.productservice.client;

public record StockResponse(
        Long productId,
        int quantity,
        boolean inStock
) {
}
