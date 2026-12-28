package com.ecommerce.productservice.product;

import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.productservice.config.RedisCacheConfig;
import com.ecommerce.productservice.product.dto.ProductResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

/**
 * Cache-aside access to slow-changing product catalog data. Kept in its own bean
 * so the {@code @Cacheable}/{@code @CacheEvict} proxy is honoured (self-invocation
 * from {@link ProductService} would bypass the cache).
 *
 * <p>Only catalog fields are cached; live stock is fetched separately on each read
 * so inventory changes are never served stale from this cache.
 */
@Service
@RequiredArgsConstructor
public class ProductCacheService {

    private final ProductRepository productRepository;

    @Cacheable(cacheNames = RedisCacheConfig.PRODUCTS, key = "#id")
    public ProductResponse getCatalog(Long id) {
        return productRepository.findById(id)
                .map(product -> ProductResponse.from(product, 0))
                .orElseThrow(() -> ResourceNotFoundException.of("Product", id));
    }

    @CacheEvict(cacheNames = RedisCacheConfig.PRODUCTS, key = "#id")
    public void evict(Long id) {
        // Body intentionally empty — annotation performs the eviction.
    }
}
