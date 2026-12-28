package com.ecommerce.searchservice.client;

import java.math.BigDecimal;

/** Subset of product-service's ProductResponse needed to build a search document. */
public record CatalogItem(
        Long id,
        String name,
        String description,
        String category,
        String brand,
        BigDecimal price
) {
}
