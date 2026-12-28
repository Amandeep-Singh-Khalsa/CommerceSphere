package com.ecommerce.order;

import com.ecommerce.cart.Cart;
import com.ecommerce.cart.CartItem;
import com.ecommerce.cart.CartRepository;
import com.ecommerce.common.dto.PageResponse;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.inventory.InventoryService;
import com.ecommerce.notification.NotificationService;
import com.ecommerce.order.dto.OrderResponse;
import com.ecommerce.product.Product;
import com.ecommerce.product.ProductRepository;
import com.ecommerce.user.CurrentUserService;
import com.ecommerce.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * Handles checkout. The whole {@link #checkout()} method runs in a single
 * transaction: if any product is out of stock, all stock decrements and the
 * order insert are rolled back atomically.
 */
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;
    private final NotificationService notificationService;
    private final CurrentUserService currentUserService;

    @Transactional
    public OrderResponse checkout() {
        User user = currentUserService.requireCurrentUser();
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(() -> new BusinessException("Cart is empty"));

        if (cart.getItems().isEmpty()) {
            throw new BusinessException("Cart is empty");
        }

        Order order = Order.builder()
                .userId(user.getId())
                .status(OrderStatus.PLACED)
                .totalAmount(BigDecimal.ZERO)
                .build();

        BigDecimal total = BigDecimal.ZERO;
        for (CartItem cartItem : cart.getItems()) {
            Product product = productRepository.findById(cartItem.getProductId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Product", cartItem.getProductId()));

            // Reserve stock — throws BusinessException (409) if insufficient, rolling back the order.
            inventoryService.decrement(product.getId(), cartItem.getQuantity());

            BigDecimal lineTotal = product.getPrice().multiply(BigDecimal.valueOf(cartItem.getQuantity()));
            order.addItem(OrderItem.builder()
                    .productId(product.getId())
                    .productName(product.getName())
                    .unitPrice(product.getPrice())
                    .quantity(cartItem.getQuantity())
                    .lineTotal(lineTotal)
                    .build());
            total = total.add(lineTotal);
        }

        order.setTotalAmount(total);
        Order saved = orderRepository.save(order);

        // Empty the cart now that the order is committed within this transaction.
        cart.getItems().clear();
        cartRepository.save(cart);

        // In Phase 4 this becomes an "order.placed" Kafka event.
        notificationService.notifyOrderPlaced(user.getEmail(), saved.getId());

        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> listMyOrders(Pageable pageable) {
        Long userId = currentUserService.requireCurrentUserId();
        return PageResponse.from(
                orderRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable),
                OrderResponse::from);
    }

    @Transactional(readOnly = true)
    public OrderResponse getMyOrder(Long orderId) {
        Long userId = currentUserService.requireCurrentUserId();
        Order order = orderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> ResourceNotFoundException.of("Order", orderId));
        return OrderResponse.from(order);
    }

    @Transactional
    public OrderResponse cancel(Long orderId) {
        User user = currentUserService.requireCurrentUser();
        Order order = orderRepository.findByIdAndUserId(orderId, user.getId())
                .orElseThrow(() -> ResourceNotFoundException.of("Order", orderId));

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("Order is already cancelled");
        }

        // Restock every line item.
        order.getItems().forEach(i -> inventoryService.increment(i.getProductId(), i.getQuantity()));
        order.setStatus(OrderStatus.CANCELLED);
        Order saved = orderRepository.save(order);

        notificationService.notifyOrderCancelled(user.getEmail(), saved.getId());
        return OrderResponse.from(saved);
    }
}
