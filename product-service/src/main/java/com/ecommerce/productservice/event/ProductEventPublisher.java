package com.ecommerce.productservice.event;

import com.ecommerce.common.event.KafkaTopics;
import com.ecommerce.common.event.ProductEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

/**
 * Publishes catalog change events so downstream read models (e.g. the
 * search-service Elasticsearch index) stay eventually consistent with the
 * product database. Keyed by product id to preserve per-product ordering.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ProductEventPublisher {

    private final KafkaTemplate<String, ProductEvent> kafkaTemplate;

    public void publish(ProductEvent event) {
        kafkaTemplate.send(KafkaTopics.PRODUCT_EVENTS, String.valueOf(event.productId()), event);
        log.info("Published {} event for product {} to topic {}",
                event.type(), event.productId(), KafkaTopics.PRODUCT_EVENTS);
    }
}
