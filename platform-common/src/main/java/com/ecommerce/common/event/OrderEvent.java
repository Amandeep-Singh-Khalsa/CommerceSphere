package com.ecommerce.common.event;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Domain event published to Kafka by order-service and consumed by interested
 * services (e.g. notification-service). Lives in platform-common so producer and
 * consumer share the exact same type and package for JSON (de)serialization.
 */
public record OrderEvent(
        OrderEventType type,
        Long orderId,
        Long userId,
        String email,
        BigDecimal totalAmount,
        Instant occurredAt
) {
    public static OrderEvent placed(Long orderId, Long userId, String email, BigDecimal totalAmount) {
        return new OrderEvent(OrderEventType.PLACED, orderId, userId, email, totalAmount, Instant.now());
    }

    public static OrderEvent cancelled(Long orderId, Long userId, String email, BigDecimal totalAmount) {
        return new OrderEvent(OrderEventType.CANCELLED, orderId, userId, email, totalAmount, Instant.now());
    }
}
