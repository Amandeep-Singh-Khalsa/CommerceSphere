package com.ecommerce.cartservice.cart;

import com.ecommerce.cartservice.cart.dto.CartLine;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Internal (service-to-service) cart access for order-service. Under
 * {@code /internal/**}, which the gateway does not route.
 */
@RestController
@RequestMapping("/internal/cart")
@RequiredArgsConstructor
@Tag(name = "Cart (internal)", description = "Service-to-service cart access for checkout")
public class CartInternalController {

    private final CartService cartService;

    @GetMapping("/{userId}")
    @Operation(summary = "Get a user's cart lines")
    public ResponseEntity<List<CartLine>> getLines(@PathVariable Long userId) {
        return ResponseEntity.ok(cartService.getLines(userId));
    }

    @DeleteMapping("/{userId}")
    @Operation(summary = "Clear a user's cart after a successful checkout")
    public ResponseEntity<Void> clear(@PathVariable Long userId) {
        cartService.clear(userId);
        return ResponseEntity.noContent().build();
    }
}
