package com.ecommerce.productservice.product;

import com.ecommerce.common.dto.PageResponse;
import com.ecommerce.common.event.ProductEvent;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.productservice.client.InitStockRequest;
import com.ecommerce.productservice.client.InventoryClient;
import com.ecommerce.productservice.event.ProductEventPublisher;
import com.ecommerce.productservice.product.dto.ProductRequest;
import com.ecommerce.productservice.product.dto.ProductResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductCacheService productCacheService;
    private final ProductEventPublisher productEventPublisher;
    private final InventoryClient inventoryClient;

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

        // OpenFeign call: product-service -> inventory-service.
        inventoryClient.initStock(new InitStockRequest(product.getId(), request.initialStock()));

        publishUpsert(product);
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
        productCacheService.evict(id);
        publishUpsert(product);
        return ProductResponse.from(product, currentStock(product.getId()));
    }

    @Transactional
    public void delete(Long id) {
        Product product = requireProduct(id);
        productRepository.delete(product);
        productCacheService.evict(id);
        productEventPublisher.publish(ProductEvent.delete(id));
    }

    @Transactional(readOnly = true)
    public ProductResponse getById(Long id) {
        // Catalog data comes from the Redis cache; stock is always fetched live.
        return productCacheService.getCatalog(id).withStock(currentStock(id));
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
        return PageResponse.from(page, p -> ProductResponse.from(p, currentStock(p.getId())));
    }

    /**
     * Fetches live stock from inventory-service. Degrades gracefully to 0 if the
     * inventory-service is unavailable so the catalog stays browsable.
     */
    private int currentStock(Long productId) {
        try {
            return inventoryClient.getStock(productId).quantity();
        } catch (Exception ex) {
            log.warn("inventory-service unavailable for product {}: {}", productId, ex.getMessage());
            return 0;
        }
    }

    private Product requireProduct(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Product", id));
    }

    private void publishUpsert(Product product) {
        productEventPublisher.publish(ProductEvent.upsert(
                product.getId(), product.getName(), product.getDescription(),
                product.getCategory(), product.getBrand(), product.getPrice()));
    }
}
