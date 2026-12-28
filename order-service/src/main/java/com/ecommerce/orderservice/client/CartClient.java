package com.ecommerce.orderservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "cart-service")
public interface CartClient {

    @GetMapping("/internal/cart/{userId}")
    List<CartLine> getLines(@PathVariable("userId") Long userId);

    @DeleteMapping("/internal/cart/{userId}")
    void clear(@PathVariable("userId") Long userId);
}
