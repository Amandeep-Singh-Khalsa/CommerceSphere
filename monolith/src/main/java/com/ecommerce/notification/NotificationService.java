package com.ecommerce.notification;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Skeleton notification service. For Phase 1 it simply logs the message that
 * would be emailed/SMS'd. In Phase 4 this becomes a Kafka consumer reacting to
 * {@code order.placed} / {@code user.registered} events.
 */
@Slf4j
@Service
public class NotificationService {

    public void notifyOrderPlaced(String email, Long orderId) {
        log.info("[NOTIFICATION] Order #{} confirmed — email sent to {}", orderId, email);
    }

    public void notifyOrderCancelled(String email, Long orderId) {
        log.info("[NOTIFICATION] Order #{} cancelled — email sent to {}", orderId, email);
    }
}
