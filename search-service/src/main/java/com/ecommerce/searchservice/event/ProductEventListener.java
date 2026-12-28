package com.ecommerce.searchservice.event;

import com.ecommerce.common.event.KafkaTopics;
import com.ecommerce.common.event.ProductEvent;
import com.ecommerce.searchservice.search.ProductDocument;
import com.ecommerce.searchservice.search.SearchService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

/**
 * Keeps the Elasticsearch product index eventually consistent with the product
 * catalog by consuming change events published by product-service.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ProductEventListener {

    private final SearchService searchService;

    @KafkaListener(topics = KafkaTopics.PRODUCT_EVENTS, groupId = "search-service")
    public void onProductEvent(ProductEvent event) {
        switch (event.type()) {
            case UPSERT -> {
                searchService.index(ProductDocument.builder()
                        .id(String.valueOf(event.productId()))
                        .name(event.name())
                        .description(event.description())
                        .category(event.category())
                        .brand(event.brand())
                        .price(event.price())
                        .build());
                log.info("Indexed product {} into search", event.productId());
            }
            case DELETE -> {
                searchService.delete(String.valueOf(event.productId()));
                log.info("Removed product {} from search", event.productId());
            }
        }
    }
}
