package com.ecommerce.order;

import com.ecommerce.cart.Cart;
import com.ecommerce.cart.CartItem;
import com.ecommerce.cart.CartRepository;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.inventory.InventoryService;
import com.ecommerce.notification.NotificationService;
import com.ecommerce.order.dto.OrderResponse;
import com.ecommerce.product.Product;
import com.ecommerce.product.ProductRepository;
import com.ecommerce.user.CurrentUserService;
import com.ecommerce.user.Role;
import com.ecommerce.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock private OrderRepository orderRepository;
    @Mock private CartRepository cartRepository;
    @Mock private ProductRepository productRepository;
    @Mock private InventoryService inventoryService;
    @Mock private NotificationService notificationService;
    @Mock private CurrentUserService currentUserService;

    @InjectMocks private OrderService orderService;

    private User user;

    @BeforeEach
    void setUp() {
        user = User.builder().id(1L).email("customer@example.com").name("Cust").role(Role.CUSTOMER).build();
    }

    private Product product(long id, String price) {
        return Product.builder().id(id).name("P" + id).brand("B").category("C")
                .price(new BigDecimal(price)).build();
    }

    @Test
    void checkoutCreatesOrderAndClearsCart() {
        Cart cart = Cart.builder().id(5L).userId(1L).build();
        cart.addItem(CartItem.builder().productId(10L).quantity(2).build());
        cart.addItem(CartItem.builder().productId(20L).quantity(1).build());

        when(currentUserService.requireCurrentUser()).thenReturn(user);
        when(cartRepository.findByUserId(1L)).thenReturn(Optional.of(cart));
        when(productRepository.findById(10L)).thenReturn(Optional.of(product(10L, "100.00")));
        when(productRepository.findById(20L)).thenReturn(Optional.of(product(20L, "50.00")));
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> {
            Order o = i.getArgument(0);
            o.setId(77L);
            return o;
        });

        OrderResponse response = orderService.checkout();

        // 2 * 100 + 1 * 50 = 250
        assertThat(response.totalAmount()).isEqualByComparingTo("250.00");
        assertThat(response.status()).isEqualTo(OrderStatus.PLACED);
        assertThat(response.items()).hasSize(2);
        assertThat(cart.getItems()).isEmpty();

        verify(inventoryService).decrement(10L, 2);
        verify(inventoryService).decrement(20L, 1);
        verify(notificationService).notifyOrderPlaced(eq("customer@example.com"), eq(77L));
    }

    @Test
    void checkoutFailsWhenCartMissing() {
        when(currentUserService.requireCurrentUser()).thenReturn(user);
        when(cartRepository.findByUserId(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> orderService.checkout())
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Cart is empty");

        verify(inventoryService, never()).decrement(anyLong(), anyInt());
        verify(orderRepository, never()).save(any());
    }

    @Test
    void checkoutFailsWhenCartEmpty() {
        Cart cart = Cart.builder().id(5L).userId(1L).build();
        when(currentUserService.requireCurrentUser()).thenReturn(user);
        when(cartRepository.findByUserId(1L)).thenReturn(Optional.of(cart));

        assertThatThrownBy(() -> orderService.checkout())
                .isInstanceOf(BusinessException.class);

        verify(orderRepository, never()).save(any());
    }
}
