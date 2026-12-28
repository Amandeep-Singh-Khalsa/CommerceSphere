package com.ecommerce.inventoryservice.config;

import com.ecommerce.inventoryservice.inventory.Inventory;
import com.ecommerce.inventoryservice.inventory.InventoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Seeds initial stock for the demo catalog (product ids 1..7, matching the
 * product-service seeder). Idempotent.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {

    private final InventoryRepository inventoryRepository;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Override
    public void run(ApplicationArguments args) {
        if (!seedEnabled || inventoryRepository.count() > 0) {
            return;
        }
        Map<Long, Integer> stock = new LinkedHashMap<>();
        stock.put(1L, 25);
        stock.put(2L, 30);
        stock.put(3L, 20);
        stock.put(4L, 15);
        stock.put(5L, 10);
        stock.put(6L, 40);
        stock.put(7L, 50);

        stock.forEach((productId, qty) -> inventoryRepository.save(
                Inventory.builder().productId(productId).quantity(qty).build()));
        log.info("[SEED] Initialised stock for {} products", stock.size());
    }
}
