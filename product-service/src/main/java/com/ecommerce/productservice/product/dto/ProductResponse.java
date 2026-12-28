package com.ecommerce.productservice.product.dto;

import com.ecommerce.productservice.product.Product;

import java.math.BigDecimal;
import java.time.Instant;

public record ProductResponse(
        Long id,
        String name,
        String description,
        String category,
        String brand,
        BigDecimal price,
        int availableStock,
        boolean inStock,
        Instant createdAt,
        Instant updatedAt
) {
    public static ProductResponse from(Product product, int availableStock) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getCategory(),
                product.getBrand(),
                product.getPrice(),
                availableStock,
                availableStock > 0,
                product.getCreatedAt(),
                product.getUpdatedAt());
    }

    /** Returns a copy with live stock applied (catalog fields are cached without stock). */
    public ProductResponse withStock(int availableStock) {
        return new ProductResponse(
                id, name, description, category, brand, price,
                availableStock, availableStock > 0, createdAt, updatedAt);
    }
}
