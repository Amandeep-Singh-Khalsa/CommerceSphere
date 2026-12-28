package com.ecommerce.gateway.config;

import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Explicit routing table. Each public API prefix is load-balanced (lb://) to a
 * service registered in Eureka.
 */
@Configuration
public class RouteConfig {

    @Bean
    public RouteLocator routes(RouteLocatorBuilder builder) {
        return builder.routes()
                .route("user-auth", r -> r.path("/api/auth/**").uri("lb://user-service"))
                .route("user", r -> r.path("/api/users/**").uri("lb://user-service"))
                .route("product", r -> r.path("/api/products/**").uri("lb://product-service"))
                .route("inventory", r -> r.path("/api/inventory/**").uri("lb://inventory-service"))
                .route("cart", r -> r.path("/api/cart/**").uri("lb://cart-service"))
                .route("order", r -> r.path("/api/orders/**").uri("lb://order-service"))
                .route("search", r -> r.path("/api/search/**").uri("lb://search-service"))
                .build();
    }
}
