package com.ecommerce.searchservice.client;

import com.ecommerce.common.dto.PageResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

/**
 * Reads the full catalog from product-service at startup to backfill the search
 * index (events only cover changes made after search-service is running).
 */
@FeignClient(name = "product-service")
public interface ProductCatalogClient {

    @GetMapping("/api/products")
    PageResponse<CatalogItem> list(@RequestParam("page") int page, @RequestParam("size") int size);
}
