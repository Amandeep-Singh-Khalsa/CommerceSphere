package com.ecommerce.inventory;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.inventory.dto.StockResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages product stock levels. Used by the order flow to reserve/decrement
 * stock and by admins to replenish it.
 */
@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryRepository inventoryRepository;

    @Transactional
    public void initStock(Long productId, int quantity) {
        if (inventoryRepository.existsByProductId(productId)) {
            return;
        }
        inventoryRepository.save(Inventory.builder()
                .productId(productId)
                .quantity(Math.max(0, quantity))
                .build());
    }

    @Transactional(readOnly = true)
    public StockResponse getStock(Long productId) {
        Inventory inventory = requireInventory(productId);
        return toResponse(inventory);
    }

    @Transactional(readOnly = true)
    public int getQuantity(Long productId) {
        return inventoryRepository.findByProductId(productId)
                .map(Inventory::getQuantity)
                .orElse(0);
    }

    @Transactional
    public StockResponse setStock(Long productId, int quantity) {
        Inventory inventory = inventoryRepository.findByProductId(productId)
                .orElseGet(() -> Inventory.builder().productId(productId).quantity(0).build());
        inventory.setQuantity(Math.max(0, quantity));
        return toResponse(inventoryRepository.save(inventory));
    }

    /**
     * Decrements stock for a product, failing if insufficient. Called within the
     * order-placement transaction so a rollback restores stock automatically.
     */
    @Transactional
    public void decrement(Long productId, int amount) {
        Inventory inventory = requireInventory(productId);
        if (inventory.getQuantity() < amount) {
            throw new BusinessException(
                    "Insufficient stock for product " + productId
                            + " (requested " + amount + ", available " + inventory.getQuantity() + ")");
        }
        inventory.setQuantity(inventory.getQuantity() - amount);
        inventoryRepository.save(inventory);
    }

    @Transactional
    public void increment(Long productId, int amount) {
        Inventory inventory = requireInventory(productId);
        inventory.setQuantity(inventory.getQuantity() + amount);
        inventoryRepository.save(inventory);
    }

    @Transactional
    public void deleteByProductId(Long productId) {
        inventoryRepository.findByProductId(productId).ifPresent(inventoryRepository::delete);
    }

    private Inventory requireInventory(Long productId) {
        return inventoryRepository.findByProductId(productId)
                .orElseThrow(() -> new ResourceNotFoundException("No inventory for product id: " + productId));
    }

    private StockResponse toResponse(Inventory inventory) {
        return new StockResponse(inventory.getProductId(), inventory.getQuantity(), inventory.getQuantity() > 0);
    }
}
