package com.ecommerce.inventory;

import com.ecommerce.inventory.dto.StockResponse;
import com.ecommerce.inventory.dto.UpdateStockRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
@Tag(name = "Inventory", description = "Stock levels (admin only for writes)")
public class InventoryController {

    private final InventoryService inventoryService;

    @GetMapping("/{productId}")
    @Operation(summary = "Get current stock for a product")
    public ResponseEntity<StockResponse> getStock(@PathVariable Long productId) {
        return ResponseEntity.ok(inventoryService.getStock(productId));
    }

    @PutMapping("/{productId}")
    @Operation(summary = "Set the absolute stock quantity for a product (admin)")
    public ResponseEntity<StockResponse> setStock(@PathVariable Long productId,
                                                  @Valid @RequestBody UpdateStockRequest request) {
        return ResponseEntity.ok(inventoryService.setStock(productId, request.quantity()));
    }
}
