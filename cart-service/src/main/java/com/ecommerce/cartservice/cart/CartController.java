package com.ecommerce.cartservice.cart;

import com.ecommerce.cartservice.cart.dto.AddToCartRequest;
import com.ecommerce.cartservice.cart.dto.CartResponse;
import com.ecommerce.cartservice.cart.dto.UpdateCartItemRequest;
import com.ecommerce.common.web.GatewayHeaders;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
@Tag(name = "Cart", description = "Per-user shopping cart (identity from gateway header)")
public class CartController {

    private final CartService cartService;

    @GetMapping
    @Operation(summary = "Get the current user's cart")
    public ResponseEntity<CartResponse> getCart(@RequestHeader(GatewayHeaders.USER_ID) Long userId) {
        return ResponseEntity.ok(cartService.getCart(userId));
    }

    @PostMapping("/items")
    @Operation(summary = "Add a product to the cart (increments if already present)")
    public ResponseEntity<CartResponse> addItem(@RequestHeader(GatewayHeaders.USER_ID) Long userId,
                                                @Valid @RequestBody AddToCartRequest request) {
        return ResponseEntity.ok(cartService.addItem(userId, request.productId(), request.quantity()));
    }

    @PutMapping("/items/{productId}")
    @Operation(summary = "Set the quantity of a cart item (0 removes it)")
    public ResponseEntity<CartResponse> updateItem(@RequestHeader(GatewayHeaders.USER_ID) Long userId,
                                                   @PathVariable Long productId,
                                                   @Valid @RequestBody UpdateCartItemRequest request) {
        return ResponseEntity.ok(cartService.updateItem(userId, productId, request.quantity()));
    }

    @DeleteMapping("/items/{productId}")
    @Operation(summary = "Remove a product from the cart")
    public ResponseEntity<CartResponse> removeItem(@RequestHeader(GatewayHeaders.USER_ID) Long userId,
                                                   @PathVariable Long productId) {
        return ResponseEntity.ok(cartService.removeItem(userId, productId));
    }

    @DeleteMapping
    @Operation(summary = "Empty the cart")
    public ResponseEntity<Void> clear(@RequestHeader(GatewayHeaders.USER_ID) Long userId) {
        cartService.clear(userId);
        return ResponseEntity.noContent().build();
    }
}
