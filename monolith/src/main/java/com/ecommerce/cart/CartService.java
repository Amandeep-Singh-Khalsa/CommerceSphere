package com.ecommerce.cart;

import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.cart.dto.CartItemResponse;
import com.ecommerce.cart.dto.CartResponse;
import com.ecommerce.inventory.InventoryService;
import com.ecommerce.product.Product;
import com.ecommerce.product.ProductRepository;
import com.ecommerce.user.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CartService {

    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;
    private final CurrentUserService currentUserService;

    @Transactional
    public CartResponse addItem(Long productId, int quantity) {
        Product product = requireProduct(productId);
        Cart cart = getOrCreateCart();

        CartItem existing = findItem(cart, productId);
        if (existing != null) {
            existing.setQuantity(existing.getQuantity() + quantity);
        } else {
            cart.addItem(CartItem.builder().productId(product.getId()).quantity(quantity).build());
        }
        return toResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse updateItem(Long productId, int quantity) {
        Cart cart = getOrCreateCart();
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
    public CartResponse removeItem(Long productId) {
        Cart cart = getOrCreateCart();
        CartItem item = findItem(cart, productId);
        if (item != null) {
            cart.removeItem(item);
            cartRepository.save(cart);
        }
        return toResponse(cart);
    }

    @Transactional
    public void clear() {
        cartRepository.findByUserId(currentUserService.requireCurrentUserId()).ifPresent(cart -> {
            cart.getItems().clear();
            cartRepository.save(cart);
        });
    }

    @Transactional(readOnly = true)
    public CartResponse getCart() {
        Cart cart = cartRepository.findByUserId(currentUserService.requireCurrentUserId())
                .orElseGet(() -> Cart.builder().userId(currentUserService.requireCurrentUserId()).build());
        return toResponse(cart);
    }

    private Cart getOrCreateCart() {
        Long userId = currentUserService.requireCurrentUserId();
        return cartRepository.findByUserId(userId)
                .orElseGet(() -> cartRepository.save(Cart.builder().userId(userId).build()));
    }

    private CartItem findItem(Cart cart, Long productId) {
        return cart.getItems().stream()
                .filter(i -> i.getProductId().equals(productId))
                .findFirst()
                .orElse(null);
    }

    private Product requireProduct(Long productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> ResourceNotFoundException.of("Product", productId));
    }

    private CartResponse toResponse(Cart cart) {
        List<CartItem> items = cart.getItems();
        if (items.isEmpty()) {
            return new CartResponse(List.of(), 0, BigDecimal.ZERO);
        }

        List<Long> productIds = items.stream().map(CartItem::getProductId).toList();
        Map<Long, Product> products = productRepository.findAllById(productIds).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        List<CartItemResponse> itemResponses = items.stream()
                .filter(i -> products.containsKey(i.getProductId()))
                .map(i -> {
                    Product p = products.get(i.getProductId());
                    BigDecimal lineTotal = p.getPrice().multiply(BigDecimal.valueOf(i.getQuantity()));
                    return new CartItemResponse(
                            p.getId(), p.getName(), p.getPrice(), i.getQuantity(), lineTotal,
                            inventoryService.getQuantity(p.getId()));
                })
                .toList();

        BigDecimal subtotal = itemResponses.stream()
                .map(CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int totalItems = itemResponses.stream().mapToInt(CartItemResponse::quantity).sum();

        return new CartResponse(itemResponses, totalItems, subtotal);
    }
}
