package com.ecommerce.notificationservice.event;

import com.ecommerce.common.event.KafkaTopics;
import com.ecommerce.common.event.OrderEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

/**
 * Consumes order lifecycle events from Kafka and "sends" the corresponding
 * customer notification (logged here). Runs asynchronously and independently of
 * order-service — if this service is down, events are retained on the topic and
 * processed once it recovers.
 */
@Slf4j
@Component
public class OrderEventListener {

    @KafkaListener(topics = KafkaTopics.ORDER_EVENTS, groupId = "notification-service")
    public void onOrderEvent(OrderEvent event) {
        switch (event.type()) {
            case PLACED -> log.info("[NOTIFICATION] Order #{} confirmed (total {}) — email sent to {}",
                    event.orderId(), event.totalAmount(), event.email());
            case CANCELLED -> log.info("[NOTIFICATION] Order #{} cancelled — email sent to {}",
                    event.orderId(), event.email());
        }
    }
}
