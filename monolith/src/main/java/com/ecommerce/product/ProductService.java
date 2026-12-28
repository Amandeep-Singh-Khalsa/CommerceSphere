package com.ecommerce.product;

import com.ecommerce.common.dto.PageResponse;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.inventory.InventoryService;
import com.ecommerce.product.dto.ProductRequest;
import com.ecommerce.product.dto.ProductResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final InventoryService inventoryService;

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Product product = Product.builder()
                .name(request.name())
                .description(request.description())
                .category(request.category())
                .brand(request.brand())
                .price(request.price())
                .build();
        product = productRepository.save(product);
        inventoryService.initStock(product.getId(), request.initialStock());
        return ProductResponse.from(product, request.initialStock());
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = requireProduct(id);
        product.setName(request.name());
        product.setDescription(request.description());
        product.setCategory(request.category());
        product.setBrand(request.brand());
        product.setPrice(request.price());
        product = productRepository.save(product);
        // Keep stock authoritative from inventory; also allow admin to reset it here.
        inventoryService.setStock(product.getId(), request.initialStock());
        return ProductResponse.from(product, request.initialStock());
    }

    @Transactional
    public void delete(Long id) {
        Product product = requireProduct(id);
        inventoryService.deleteByProductId(product.getId());
        productRepository.delete(product);
    }

    @Transactional(readOnly = true)
    public ProductResponse getById(Long id) {
        Product product = requireProduct(id);
        return ProductResponse.from(product, inventoryService.getQuantity(id));
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> list(String category, String brand, String search, Pageable pageable) {
        Page<Product> page;
        if (StringUtils.hasText(search)) {
            page = productRepository.findByNameContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
                    search, search, pageable);
        } else if (StringUtils.hasText(category)) {
            page = productRepository.findByCategoryIgnoreCase(category, pageable);
        } else if (StringUtils.hasText(brand)) {
            page = productRepository.findByBrandIgnoreCase(brand, pageable);
        } else {
            page = productRepository.findAll(pageable);
        }
        return PageResponse.from(page,
                p -> ProductResponse.from(p, inventoryService.getQuantity(p.getId())));
    }

    private Product requireProduct(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Product", id));
    }
}
