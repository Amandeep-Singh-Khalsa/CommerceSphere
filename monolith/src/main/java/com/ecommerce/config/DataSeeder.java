package com.ecommerce.config;

import com.ecommerce.inventory.InventoryService;
import com.ecommerce.product.Product;
import com.ecommerce.product.ProductRepository;
import com.ecommerce.user.Role;
import com.ecommerce.user.User;
import com.ecommerce.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * Seeds an admin account and a small demo catalog on startup. Idempotent — safe
 * to run on every boot. Disable with {@code app.seed.enabled=false}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Value("${app.seed.admin-email}")
    private String adminEmail;

    @Value("${app.seed.admin-password}")
    private String adminPassword;

    @Override
    public void run(ApplicationArguments args) {
        if (!seedEnabled) {
            return;
        }
        seedAdmin();
        seedCatalog();
    }

    private void seedAdmin() {
        if (userRepository.existsByEmail(adminEmail)) {
            return;
        }
        userRepository.save(User.builder()
                .email(adminEmail)
                .password(passwordEncoder.encode(adminPassword))
                .name("Platform Admin")
                .role(Role.ADMIN)
                .build());
        log.info("[SEED] Created admin user {}", adminEmail);
    }

    private void seedCatalog() {
        if (productRepository.count() > 0) {
            return;
        }
        record Seed(String name, String description, String category, String brand, String price, int stock) {}
        List<Seed> seeds = List.of(
                new Seed("iPhone 15", "6.1-inch display, A16 Bionic", "Phones", "Apple", "999.00", 25),
                new Seed("Galaxy S24", "Snapdragon 8 Gen 3, AMOLED", "Phones", "Samsung", "899.00", 30),
                new Seed("Pixel 8", "Google Tensor G3, clean Android", "Phones", "Google", "699.00", 20),
                new Seed("MacBook Air M3", "13-inch, 8GB RAM, 256GB SSD", "Laptops", "Apple", "1099.00", 15),
                new Seed("ThinkPad X1", "14-inch business ultrabook", "Laptops", "Lenovo", "1499.00", 10),
                new Seed("Sony WH-1000XM5", "Noise-cancelling headphones", "Audio", "Sony", "349.00", 40),
                new Seed("AirPods Pro 2", "Active noise cancellation", "Audio", "Apple", "249.00", 50));

        for (Seed s : seeds) {
            Product product = productRepository.save(Product.builder()
                    .name(s.name())
                    .description(s.description())
                    .category(s.category())
                    .brand(s.brand())
                    .price(new BigDecimal(s.price()))
                    .build());
            inventoryService.initStock(product.getId(), s.stock());
        }
        log.info("[SEED] Created {} demo products", seeds.size());
    }
}
