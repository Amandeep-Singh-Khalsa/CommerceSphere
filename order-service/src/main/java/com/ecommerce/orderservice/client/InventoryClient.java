package com.ecommerce.orderservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "inventory-service")
public interface InventoryClient {

    @PostMapping("/internal/inventory/{productId}/decrement")
    void decrement(@PathVariable("productId") Long productId, @RequestBody StockChangeRequest request);

    @PostMapping("/internal/inventory/{productId}/increment")
    void increment(@PathVariable("productId") Long productId, @RequestBody StockChangeRequest request);
}
