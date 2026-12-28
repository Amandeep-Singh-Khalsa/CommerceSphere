package com.ecommerce.productservice.product;

import com.ecommerce.common.dto.PageResponse;
import com.ecommerce.common.web.GatewayHeaders;
import com.ecommerce.common.web.Roles;
import com.ecommerce.productservice.product.dto.ProductRequest;
import com.ecommerce.productservice.product.dto.ProductResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
@Tag(name = "Products", description = "Catalog browsing (public) and management (admin)")
public class ProductController {

    private final ProductService productService;

    @GetMapping
    @Operation(summary = "List / filter / search products (public, paginated)")
    public ResponseEntity<PageResponse<ProductResponse>> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(productService.list(category, brand, search, pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a single product by id (public)")
    public ResponseEntity<ProductResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Create a product (admin)")
    public ResponseEntity<ProductResponse> create(
            @RequestHeader(name = GatewayHeaders.USER_ROLE, required = false) String role,
            @Valid @RequestBody ProductRequest request) {
        Roles.requireAdmin(role);
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.create(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a product (admin)")
    public ResponseEntity<ProductResponse> update(
            @PathVariable Long id,
            @RequestHeader(name = GatewayHeaders.USER_ROLE, required = false) String role,
            @Valid @RequestBody ProductRequest request) {
        Roles.requireAdmin(role);
        return ResponseEntity.ok(productService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a product (admin)")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            @RequestHeader(name = GatewayHeaders.USER_ROLE, required = false) String role) {
        Roles.requireAdmin(role);
        productService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
