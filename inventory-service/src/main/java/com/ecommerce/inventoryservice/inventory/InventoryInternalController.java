package com.ecommerce.inventoryservice.inventory;

import com.ecommerce.inventoryservice.inventory.dto.InitStockRequest;
import com.ecommerce.inventoryservice.inventory.dto.StockChangeRequest;
import com.ecommerce.inventoryservice.inventory.dto.StockResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Service-to-service endpoints under {@code /internal/**}. The API gateway only
 * routes {@code /api/**}, so these are reachable only from inside the cluster
 * (via Eureka + Feign), never directly by external clients.
 */
@RestController
@RequestMapping("/internal/inventory")
@RequiredArgsConstructor
@Tag(name = "Inventory (internal)", description = "Service-to-service stock operations")
public class InventoryInternalController {

    private final InventoryService inventoryService;

    @PostMapping("/init")
    @Operation(summary = "Initialise stock for a new product")
    public ResponseEntity<StockResponse> init(@Valid @RequestBody InitStockRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(inventoryService.initStock(request.productId(), request.quantity()));
    }

    @PostMapping("/{productId}/decrement")
    @Operation(summary = "Decrement stock (checkout)")
    public ResponseEntity<StockResponse> decrement(@PathVariable Long productId,
                                                   @Valid @RequestBody StockChangeRequest request) {
        return ResponseEntity.ok(inventoryService.decrement(productId, request.amount()));
    }

    @PostMapping("/{productId}/increment")
    @Operation(summary = "Increment stock (cancellation / compensation)")
    public ResponseEntity<StockResponse> increment(@PathVariable Long productId,
                                                   @Valid @RequestBody StockChangeRequest request) {
        return ResponseEntity.ok(inventoryService.increment(productId, request.amount()));
    }
}
