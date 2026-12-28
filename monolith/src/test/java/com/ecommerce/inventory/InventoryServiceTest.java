package com.ecommerce.inventory;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private InventoryRepository inventoryRepository;

    @InjectMocks
    private InventoryService inventoryService;

    private Inventory inventory(long productId, int qty) {
        return Inventory.builder().id(1L).productId(productId).quantity(qty).build();
    }

    @Test
    void decrementReducesStock() {
        Inventory inv = inventory(10L, 5);
        when(inventoryRepository.findByProductId(10L)).thenReturn(Optional.of(inv));

        inventoryService.decrement(10L, 3);

        assertThat(inv.getQuantity()).isEqualTo(2);
    }

    @Test
    void decrementFailsWhenInsufficientStock() {
        when(inventoryRepository.findByProductId(10L)).thenReturn(Optional.of(inventory(10L, 2)));

        assertThatThrownBy(() -> inventoryService.decrement(10L, 5))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Insufficient stock");
    }

    @Test
    void decrementFailsWhenNoInventoryRow() {
        when(inventoryRepository.findByProductId(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.decrement(99L, 1))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void incrementRaisesStock() {
        Inventory inv = inventory(10L, 5);
        when(inventoryRepository.findByProductId(10L)).thenReturn(Optional.of(inv));

        inventoryService.increment(10L, 4);

        assertThat(inv.getQuantity()).isEqualTo(9);
    }

    @Test
    void getQuantityDefaultsToZeroWhenAbsent() {
        when(inventoryRepository.findByProductId(7L)).thenReturn(Optional.empty());

        assertThat(inventoryService.getQuantity(7L)).isZero();
    }

    @Test
    void setStockCreatesRowWhenAbsent() {
        when(inventoryRepository.findByProductId(7L)).thenReturn(Optional.empty());
        when(inventoryRepository.save(any(Inventory.class))).thenAnswer(i -> i.getArgument(0));

        var response = inventoryService.setStock(7L, 12);

        assertThat(response.quantity()).isEqualTo(12);
        assertThat(response.inStock()).isTrue();
    }
}
