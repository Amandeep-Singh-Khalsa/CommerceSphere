package com.ecommerce.searchservice.config;

import com.ecommerce.common.dto.PageResponse;
import com.ecommerce.searchservice.client.CatalogItem;
import com.ecommerce.searchservice.client.ProductCatalogClient;
import com.ecommerce.searchservice.search.ProductDocument;
import com.ecommerce.searchservice.search.SearchService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * On startup, pulls every product from product-service and indexes it, so the
 * search index reflects data that existed before this service came online.
 * Best-effort: if product-service is unavailable, ongoing Kafka events will
 * still populate the index.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CatalogBackfillRunner implements ApplicationRunner {

    private static final int PAGE_SIZE = 100;
    private static final int MAX_ATTEMPTS = 10;
    private static final long RETRY_DELAY_MS = 3000;

    private final ProductCatalogClient catalogClient;
    private final SearchService searchService;

    @Override
    public void run(ApplicationArguments args) {
        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            try {
                backfill();
                return;
            } catch (Exception ex) {
                // product-service may not be discoverable via Eureka yet at startup.
                log.warn("Catalog backfill attempt {}/{} failed ({}); retrying...",
                        attempt, MAX_ATTEMPTS, ex.getMessage());
                sleepQuietly();
            }
        }
        log.warn("Catalog backfill gave up after {} attempts; index will be populated by product events.",
                MAX_ATTEMPTS);
    }

    private void backfill() {
        int page = 0;
        int total = 0;
        PageResponse<CatalogItem> response;
        do {
            response = catalogClient.list(page, PAGE_SIZE);
            for (CatalogItem item : response.content()) {
                searchService.index(ProductDocument.builder()
                        .id(String.valueOf(item.id()))
                        .name(item.name())
                        .description(item.description())
                        .category(item.category())
                        .brand(item.brand())
                        .price(item.price())
                        .build());
                total++;
            }
            page++;
        } while (!response.last());
        log.info("Backfilled {} products into the search index", total);
    }

    private void sleepQuietly() {
        try {
            Thread.sleep(RETRY_DELAY_MS);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }
}
