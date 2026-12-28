package com.ecommerce.inventoryservice.inventory.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Amount to increment / decrement stock by (used by service-to-service calls).
 */
public record StockChangeRequest(

        @NotNull(message = "amount is required")
        @Min(value = 1, message = "amount must be at least 1")
        Integer amount
) {
}
