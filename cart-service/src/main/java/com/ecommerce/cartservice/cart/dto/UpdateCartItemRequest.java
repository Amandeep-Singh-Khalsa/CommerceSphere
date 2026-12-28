package com.ecommerce.cartservice.cart.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UpdateCartItemRequest(

        @NotNull(message = "quantity is required")
        @Min(value = 0, message = "quantity must be zero or positive")
        Integer quantity
) {
}
