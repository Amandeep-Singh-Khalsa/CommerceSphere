package com.ecommerce.productservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

/**
 * OpenFeign client for the inventory-service. Resolved via Eureka (lb) by the
 * service name; calls go service-to-service, bypassing the gateway.
 */
@FeignClient(name = "inventory-service", fallbackFactory = InventoryClientFallbackFactory.class)
public interface InventoryClient {

    @GetMapping("/api/inventory/{productId}")
    StockResponse getStock(@PathVariable("productId") Long productId);

    @PostMapping("/internal/inventory/init")
    StockResponse initStock(@RequestBody InitStockRequest request);
}
