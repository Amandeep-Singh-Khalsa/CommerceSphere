package com.ecommerce.inventory.dto;

public record StockResponse(
        Long productId,
        int quantity,
        boolean inStock
) {
}
