package com.ecommerce.productservice.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

/**
 * Resilience4j fallback for the inventory-service Feign client. When the circuit
 * is open (or the call fails), reads degrade to "no stock" so the catalog stays
 * browsable, while stock initialization deliberately fails loudly.
 */
@Slf4j
@Component
public class InventoryClientFallbackFactory implements FallbackFactory<InventoryClient> {

    @Override
    public InventoryClient create(Throwable cause) {
        return new InventoryClient() {
            @Override
            public StockResponse getStock(Long productId) {
                log.warn("inventory-service unavailable for getStock({}): {}", productId, cause.toString());
                return new StockResponse(productId, 0, false);
            }

            @Override
            public StockResponse initStock(InitStockRequest request) {
                // Creating a product must not silently succeed without real stock initialization.
                throw new IllegalStateException("inventory-service unavailable; cannot initialize stock", cause);
            }
        };
    }
}
