package com.ecommerce.orderservice.event;

import com.ecommerce.common.event.KafkaTopics;
import com.ecommerce.common.event.OrderEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

/**
 * Publishes order lifecycle events to Kafka. Replaces the previous synchronous
 * Feign call to notification-service, decoupling checkout from downstream
 * consumers. The order id is used as the partition key so all events for one
 * order preserve ordering.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OrderEventPublisher {

    private final KafkaTemplate<String, OrderEvent> kafkaTemplate;

    public void publish(OrderEvent event) {
        kafkaTemplate.send(KafkaTopics.ORDER_EVENTS, String.valueOf(event.orderId()), event);
        log.info("Published {} event for order {} to topic {}",
                event.type(), event.orderId(), KafkaTopics.ORDER_EVENTS);
    }
}
