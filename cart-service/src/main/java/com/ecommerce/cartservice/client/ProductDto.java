package com.ecommerce.cartservice.client;

import java.math.BigDecimal;

/**
 * Subset of product-service's ProductResponse needed to enrich the cart.
 * Unknown JSON fields are ignored by Jackson's default configuration.
 */
public record ProductDto(
        Long id,
        String name,
        BigDecimal price,
        int availableStock
) {
}
