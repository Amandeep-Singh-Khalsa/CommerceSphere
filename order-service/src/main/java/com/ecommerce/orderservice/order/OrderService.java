package com.ecommerce.orderservice.order;

import com.ecommerce.common.dto.PageResponse;
import com.ecommerce.common.event.OrderEvent;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.orderservice.client.CartClient;
import com.ecommerce.orderservice.client.CartLine;
import com.ecommerce.orderservice.client.InventoryClient;
import com.ecommerce.orderservice.client.ProductClient;
import com.ecommerce.orderservice.client.ProductDto;
import com.ecommerce.orderservice.client.StockChangeRequest;
import com.ecommerce.orderservice.event.OrderEventPublisher;
import com.ecommerce.orderservice.order.dto.OrderResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Orchestrates checkout across the cart, product and inventory services. Because
 * the work spans several databases, this uses a naive saga: inventory decrements
 * are compensated (re-incremented) if any step fails before the order is
 * persisted. Order lifecycle notifications are emitted asynchronously via Kafka
 * (see {@link OrderEventPublisher}) rather than a synchronous call.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartClient cartClient;
    private final ProductClient productClient;
    private final InventoryClient inventoryClient;
    private final OrderEventPublisher orderEventPublisher;

    @Transactional
    public OrderResponse checkout(Long userId, String email) {
        List<CartLine> lines = cartClient.getLines(userId);
        if (lines == null || lines.isEmpty()) {
            throw new BusinessException("Cart is empty");
        }

        Order order = Order.builder()
                .userId(userId)
                .status(OrderStatus.PLACED)
                .totalAmount(BigDecimal.ZERO)
                .build();

        List<CartLine> reserved = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        try {
            for (CartLine line : lines) {
                ProductDto product = productClient.getProduct(line.productId());

                // Reserve stock — inventory-service returns 409 (BusinessException) if insufficient.
                inventoryClient.decrement(line.productId(), new StockChangeRequest(line.quantity()));
                reserved.add(line);

                BigDecimal lineTotal = product.price().multiply(BigDecimal.valueOf(line.quantity()));
                order.addItem(OrderItem.builder()
                        .productId(product.id())
                        .productName(product.name())
                        .unitPrice(product.price())
                        .quantity(line.quantity())
                        .lineTotal(lineTotal)
                        .build());
                total = total.add(lineTotal);
            }
        } catch (RuntimeException ex) {
            compensate(reserved);
            log.warn("Checkout failed for user {} — compensated {} reservations: {}",
                    userId, reserved.size(), ex.getMessage());
            throw ex;
        }

        order.setTotalAmount(total);
        Order saved = orderRepository.save(order);

        // Best-effort side effects (not part of the atomic order write).
        safeClearCart(userId);
        orderEventPublisher.publish(
                OrderEvent.placed(saved.getId(), userId, email, saved.getTotalAmount()));

        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> listMyOrders(Long userId, Pageable pageable) {
        return PageResponse.from(
                orderRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable),
                OrderResponse::from);
    }

    @Transactional(readOnly = true)
    public OrderResponse getMyOrder(Long userId, Long orderId) {
        Order order = orderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> ResourceNotFoundException.of("Order", orderId));
        return OrderResponse.from(order);
    }

    @Transactional
    public OrderResponse cancel(Long userId, String email, Long orderId) {
        Order order = orderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> ResourceNotFoundException.of("Order", orderId));

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("Order is already cancelled");
        }

        // Restock every line item.
        order.getItems().forEach(i ->
                inventoryClient.increment(i.getProductId(), new StockChangeRequest(i.getQuantity())));
        order.setStatus(OrderStatus.CANCELLED);
        Order saved = orderRepository.save(order);

        orderEventPublisher.publish(
                OrderEvent.cancelled(saved.getId(), userId, email, saved.getTotalAmount()));
        return OrderResponse.from(saved);
    }

    private void compensate(List<CartLine> reserved) {
        for (CartLine line : reserved) {
            try {
                inventoryClient.increment(line.productId(), new StockChangeRequest(line.quantity()));
            } catch (RuntimeException ex) {
                log.error("Compensation failed for product {} (qty {}): {}",
                        line.productId(), line.quantity(), ex.getMessage());
            }
        }
    }

    private void safeClearCart(Long userId) {
        try {
            cartClient.clear(userId);
        } catch (RuntimeException ex) {
            log.warn("Failed to clear cart for user {}: {}", userId, ex.getMessage());
        }
    }
}
