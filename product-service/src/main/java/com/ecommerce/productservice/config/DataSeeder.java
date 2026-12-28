package com.ecommerce.productservice.config;

import com.ecommerce.productservice.product.Product;
import com.ecommerce.productservice.product.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * Seeds the demo catalog. Product ids (IDENTITY, 1..7) line up with the stock
 * seeded independently by inventory-service. Idempotent.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {

    private final ProductRepository productRepository;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Override
    public void run(ApplicationArguments args) {
        if (!seedEnabled || productRepository.count() > 0) {
            return;
        }
        record Seed(String name, String description, String category, String brand, String price) {}
        List<Seed> seeds = List.of(
                new Seed("iPhone 15", "6.1-inch display, A16 Bionic", "Phones", "Apple", "999.00"),
                new Seed("Galaxy S24", "Snapdragon 8 Gen 3, AMOLED", "Phones", "Samsung", "899.00"),
                new Seed("Pixel 8", "Google Tensor G3, clean Android", "Phones", "Google", "699.00"),
                new Seed("MacBook Air M3", "13-inch, 8GB RAM, 256GB SSD", "Laptops", "Apple", "1099.00"),
                new Seed("ThinkPad X1", "14-inch business ultrabook", "Laptops", "Lenovo", "1499.00"),
                new Seed("Sony WH-1000XM5", "Noise-cancelling headphones", "Audio", "Sony", "349.00"),
                new Seed("AirPods Pro 2", "Active noise cancellation", "Audio", "Apple", "249.00"));

        for (Seed s : seeds) {
            productRepository.save(Product.builder()
                    .name(s.name())
                    .description(s.description())
                    .category(s.category())
                    .brand(s.brand())
                    .price(new BigDecimal(s.price()))
                    .build());
        }
        log.info("[SEED] Created {} demo products", seeds.size());
    }
}
