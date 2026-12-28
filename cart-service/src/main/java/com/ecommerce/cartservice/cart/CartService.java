package com.ecommerce.cartservice.cart;

import com.ecommerce.cartservice.cart.dto.CartItemResponse;
import com.ecommerce.cartservice.cart.dto.CartLine;
import com.ecommerce.cartservice.cart.dto.CartResponse;
import com.ecommerce.cartservice.client.ProductClient;
import com.ecommerce.cartservice.client.ProductDto;
import com.ecommerce.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class CartService {

    private final CartRepository cartRepository;
    private final ProductClient productClient;

    @Transactional
    public CartResponse addItem(Long userId, Long productId, int quantity) {
        // Validate the product exists (via product-service).
        requireProduct(productId);
        Cart cart = getOrCreateCart(userId);

        CartItem existing = findItem(cart, productId);
        if (existing != null) {
            existing.setQuantity(existing.getQuantity() + quantity);
        } else {
            cart.addItem(CartItem.builder().productId(productId).quantity(quantity).build());
        }
        return toResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse updateItem(Long userId, Long productId, int quantity) {
        Cart cart = getOrCreateCart(userId);
        CartItem item = findItem(cart, productId);
        if (item == null) {
            throw new ResourceNotFoundException("Product not in cart: " + productId);
        }
        if (quantity == 0) {
            cart.removeItem(item);
        } else {
            item.setQuantity(quantity);
        }
        return toResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse removeItem(Long userId, Long productId) {
        Cart cart = getOrCreateCart(userId);
        CartItem item = findItem(cart, productId);
        if (item != null) {
            cart.removeItem(item);
            cartRepository.save(cart);
        }
        return toResponse(cart);
    }

    @Transactional
    public void clear(Long userId) {
        cartRepository.findByUserId(userId).ifPresent(cart -> {
            cart.getItems().clear();
            cartRepository.save(cart);
        });
    }

    @Transactional(readOnly = true)
    public CartResponse getCart(Long userId) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseGet(() -> Cart.builder().userId(userId).build());
        return toResponse(cart);
    }

    @Transactional(readOnly = true)
    public List<CartLine> getLines(Long userId) {
        return cartRepository.findByUserId(userId)
                .map(cart -> cart.getItems().stream()
                        .map(i -> new CartLine(i.getProductId(), i.getQuantity()))
                        .toList())
                .orElseGet(List::of);
    }

    private Cart getOrCreateCart(Long userId) {
        return cartRepository.findByUserId(userId)
                .orElseGet(() -> cartRepository.save(Cart.builder().userId(userId).build()));
    }

    private CartItem findItem(Cart cart, Long productId) {
        return cart.getItems().stream()
                .filter(i -> i.getProductId().equals(productId))
                .findFirst()
                .orElse(null);
    }

    private ProductDto requireProduct(Long productId) {
        try {
            return productClient.getProduct(productId);
        } catch (Exception ex) {
            throw ResourceNotFoundException.of("Product", productId);
        }
    }

    private CartResponse toResponse(Cart cart) {
        List<CartItem> items = cart.getItems();
        if (items.isEmpty()) {
            return new CartResponse(List.of(), 0, BigDecimal.ZERO);
        }

        List<CartItemResponse> itemResponses = items.stream()
                .map(i -> {
                    ProductDto p = safeProduct(i.getProductId());
                    if (p == null) {
                        return new CartItemResponse(i.getProductId(), "(unavailable)", BigDecimal.ZERO,
                                i.getQuantity(), BigDecimal.ZERO, 0);
                    }
                    BigDecimal lineTotal = p.price().multiply(BigDecimal.valueOf(i.getQuantity()));
                    return new CartItemResponse(p.id(), p.name(), p.price(), i.getQuantity(),
                            lineTotal, p.availableStock());
                })
                .toList();

        BigDecimal subtotal = itemResponses.stream()
                .map(CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int totalItems = itemResponses.stream().mapToInt(CartItemResponse::quantity).sum();

        return new CartResponse(itemResponses, totalItems, subtotal);
    }

    private ProductDto safeProduct(Long productId) {
        try {
            return productClient.getProduct(productId);
        } catch (Exception ex) {
            log.warn("product-service unavailable for product {}: {}", productId, ex.getMessage());
            return null;
        }
    }
}
