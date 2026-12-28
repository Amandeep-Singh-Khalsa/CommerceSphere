package com.ecommerce.searchservice.search.dto;

import java.math.BigDecimal;

public record ProductSearchResult(
        Long id,
        String name,
        String description,
        String category,
        String brand,
        BigDecimal price
) {
}
