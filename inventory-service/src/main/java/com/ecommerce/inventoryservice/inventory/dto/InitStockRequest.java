package com.ecommerce.inventoryservice.inventory.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Initialise stock for a newly created product (called by product-service).
 */
public record InitStockRequest(

        @NotNull(message = "productId is required")
        Long productId,

        @NotNull(message = "quantity is required")
        @PositiveOrZero(message = "quantity must be zero or positive")
        Integer quantity
) {
}
