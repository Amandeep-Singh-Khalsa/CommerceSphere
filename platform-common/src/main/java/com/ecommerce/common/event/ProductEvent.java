package com.ecommerce.common.event;

import java.math.BigDecimal;

/**
 * Catalog change event published by product-service and consumed by
 * search-service to maintain its Elasticsearch read model. For DELETE only the
 * {@code productId} is meaningful; the other fields are null.
 */
public record ProductEvent(
        ProductEventType type,
        Long productId,
        String name,
        String description,
        String category,
        String brand,
        BigDecimal price
) {
    public static ProductEvent upsert(Long productId, String name, String description,
                                      String category, String brand, BigDecimal price) {
        return new ProductEvent(ProductEventType.UPSERT, productId, name, description, category, brand, price);
    }

    public static ProductEvent delete(Long productId) {
        return new ProductEvent(ProductEventType.DELETE, productId, null, null, null, null, null);
    }
}
