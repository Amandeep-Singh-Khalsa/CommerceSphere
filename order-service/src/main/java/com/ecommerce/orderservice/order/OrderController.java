package com.ecommerce.orderservice.order;

import com.ecommerce.common.dto.PageResponse;
import com.ecommerce.common.web.GatewayHeaders;
import com.ecommerce.orderservice.order.dto.OrderResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Tag(name = "Orders", description = "Checkout and order history (identity from gateway headers)")
public class OrderController {

    private final OrderService orderService;

    @PostMapping("/checkout")
    @Operation(summary = "Place an order from the current cart (decrements stock, clears cart)")
    public ResponseEntity<OrderResponse> checkout(
            @RequestHeader(GatewayHeaders.USER_ID) Long userId,
            @RequestHeader(name = GatewayHeaders.USER_EMAIL, required = false) String email) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.checkout(userId, email));
    }

    @GetMapping
    @Operation(summary = "List the current user's orders (most recent first)")
    public ResponseEntity<PageResponse<OrderResponse>> myOrders(
            @RequestHeader(GatewayHeaders.USER_ID) Long userId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(orderService.listMyOrders(userId, pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get one of the current user's orders by id")
    public ResponseEntity<OrderResponse> getOrder(
            @RequestHeader(GatewayHeaders.USER_ID) Long userId,
            @PathVariable Long id) {
        return ResponseEntity.ok(orderService.getMyOrder(userId, id));
    }

    @PostMapping("/{id}/cancel")
    @Operation(summary = "Cancel an order and restock its items")
    public ResponseEntity<OrderResponse> cancel(
            @RequestHeader(GatewayHeaders.USER_ID) Long userId,
            @RequestHeader(name = GatewayHeaders.USER_EMAIL, required = false) String email,
            @PathVariable Long id) {
        return ResponseEntity.ok(orderService.cancel(userId, email, id));
    }
}
