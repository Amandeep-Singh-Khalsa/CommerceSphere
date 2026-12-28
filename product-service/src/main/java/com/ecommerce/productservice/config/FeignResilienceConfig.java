package com.ecommerce.productservice.config;

import feign.Retryer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.concurrent.TimeUnit;

/**
 * Enables transport-level retries for OpenFeign calls. Feign only retries
 * {@code RetryableException} (connection refused, read timeouts), i.e. requests
 * that were never delivered, so replays are safe. Circuit breaking is layered on
 * top via spring-cloud-starter-circuitbreaker-resilience4j.
 */
@Configuration
public class FeignResilienceConfig {

    @Bean
    public Retryer feignRetryer() {
        return new Retryer.Default(100, TimeUnit.SECONDS.toMillis(1), 3);
    }
}
