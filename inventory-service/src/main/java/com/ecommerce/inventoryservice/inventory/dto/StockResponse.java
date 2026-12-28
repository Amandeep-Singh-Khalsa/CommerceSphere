package com.ecommerce.inventoryservice.inventory.dto;

public record StockResponse(
        Long productId,
        int quantity,
        boolean inStock
) {
}
