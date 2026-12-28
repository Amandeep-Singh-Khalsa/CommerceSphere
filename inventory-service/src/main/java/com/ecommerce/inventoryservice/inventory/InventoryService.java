package com.ecommerce.inventoryservice.inventory;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.inventoryservice.config.RedisCacheConfig;
import com.ecommerce.inventoryservice.inventory.dto.StockResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryRepository inventoryRepository;

    @Transactional
    @CacheEvict(cacheNames = RedisCacheConfig.STOCK, key = "#productId")
    public StockResponse initStock(Long productId, int quantity) {
        Inventory inventory = inventoryRepository.findByProductId(productId)
                .orElseGet(() -> Inventory.builder().productId(productId).quantity(0).build());
        // Only set on first initialisation; keep existing stock otherwise.
        if (inventory.getId() == null) {
            inventory.setQuantity(Math.max(0, quantity));
            inventory = inventoryRepository.save(inventory);
        }
        return toResponse(inventory);
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = RedisCacheConfig.STOCK, key = "#productId")
    public StockResponse getStock(Long productId) {
        return toResponse(requireInventory(productId));
    }

    @Transactional
    @CacheEvict(cacheNames = RedisCacheConfig.STOCK, key = "#productId")
    public StockResponse setStock(Long productId, int quantity) {
        Inventory inventory = inventoryRepository.findByProductId(productId)
                .orElseGet(() -> Inventory.builder().productId(productId).quantity(0).build());
        inventory.setQuantity(Math.max(0, quantity));
        return toResponse(inventoryRepository.save(inventory));
    }

    @Transactional
    @CacheEvict(cacheNames = RedisCacheConfig.STOCK, key = "#productId")
    public StockResponse decrement(Long productId, int amount) {
        Inventory inventory = requireInventory(productId);
        if (inventory.getQuantity() < amount) {
            throw new BusinessException(
                    "Insufficient stock for product " + productId
                            + " (requested " + amount + ", available " + inventory.getQuantity() + ")");
        }
        inventory.setQuantity(inventory.getQuantity() - amount);
        return toResponse(inventoryRepository.save(inventory));
    }

    @Transactional
    @CacheEvict(cacheNames = RedisCacheConfig.STOCK, key = "#productId")
    public StockResponse increment(Long productId, int amount) {
        Inventory inventory = requireInventory(productId);
        inventory.setQuantity(inventory.getQuantity() + amount);
        return toResponse(inventoryRepository.save(inventory));
    }

    @Transactional
    @CacheEvict(cacheNames = RedisCacheConfig.STOCK, key = "#productId")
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
