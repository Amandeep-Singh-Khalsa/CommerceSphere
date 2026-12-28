package com.ecommerce.common.event;

/** Kafka topic names shared across services. */
public final class KafkaTopics {

    /** Order lifecycle events (placed, cancelled). Keyed by order id. */
    public static final String ORDER_EVENTS = "order-events";

    /** Product catalog change events (upsert, delete). Keyed by product id. */
    public static final String PRODUCT_EVENTS = "product-events";

    private KafkaTopics() {
    }
}
