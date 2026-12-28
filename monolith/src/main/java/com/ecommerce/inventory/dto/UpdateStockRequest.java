package com.ecommerce.inventory.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record UpdateStockRequest(

        @NotNull(message = "quantity is required")
        @PositiveOrZero(message = "quantity must be zero or positive")
        Integer quantity
) {
}
