package com.ecommerce.inventoryservice.inventory;

import com.ecommerce.common.web.GatewayHeaders;
import com.ecommerce.common.web.Roles;
import com.ecommerce.inventoryservice.inventory.dto.StockResponse;
import com.ecommerce.inventoryservice.inventory.dto.UpdateStockRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
@Tag(name = "Inventory", description = "Stock levels; writes are admin-only")
public class InventoryController {

    private final InventoryService inventoryService;

    @GetMapping("/{productId}")
    @Operation(summary = "Get current stock for a product")
    public ResponseEntity<StockResponse> getStock(@PathVariable Long productId) {
        return ResponseEntity.ok(inventoryService.getStock(productId));
    }

    @PutMapping("/{productId}")
    @Operation(summary = "Set the absolute stock quantity for a product (admin)")
    public ResponseEntity<StockResponse> setStock(
            @PathVariable Long productId,
            @RequestHeader(name = GatewayHeaders.USER_ROLE, required = false) String role,
            @Valid @RequestBody UpdateStockRequest request) {
        Roles.requireAdmin(role);
        return ResponseEntity.ok(inventoryService.setStock(productId, request.quantity()));
    }
}
