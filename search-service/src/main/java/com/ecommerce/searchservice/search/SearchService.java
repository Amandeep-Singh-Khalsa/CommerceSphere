package com.ecommerce.searchservice.search;

import co.elastic.clients.elasticsearch._types.query_dsl.BoolQuery;
import co.elastic.clients.elasticsearch._types.query_dsl.Query;
import com.ecommerce.searchservice.search.dto.ProductSearchResult;
import lombok.RequiredArgsConstructor;
import org.springframework.data.elasticsearch.client.elc.NativeQuery;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.List;

/**
 * Full-text product search over the Elasticsearch index, plus the indexing
 * operations used by the Kafka consumer and the startup backfill.
 */
@Service
@RequiredArgsConstructor
public class SearchService {

    private final ElasticsearchOperations operations;
    private final ProductSearchRepository repository;

    public List<ProductSearchResult> search(String q, String category, String brand,
                                            BigDecimal minPrice, BigDecimal maxPrice) {
        BoolQuery.Builder bool = new BoolQuery.Builder();
        boolean hasClause = false;

        if (StringUtils.hasText(q)) {
            String text = q;
            // Fuzzy full-text match across name (boosted) and description.
            bool.must(m -> m.multiMatch(mm -> mm
                    .query(text)
                    .fields("name^2", "description")
                    .fuzziness("AUTO")));
            hasClause = true;
        }
        if (StringUtils.hasText(category)) {
            String value = category;
            bool.filter(f -> f.term(t -> t.field("category").value(value)));
            hasClause = true;
        }
        if (StringUtils.hasText(brand)) {
            String value = brand;
            bool.filter(f -> f.term(t -> t.field("brand").value(value)));
            hasClause = true;
        }
        if (minPrice != null || maxPrice != null) {
            bool.filter(f -> f.range(r -> r.number(n -> {
                n.field("price");
                if (minPrice != null) {
                    n.gte(minPrice.doubleValue());
                }
                if (maxPrice != null) {
                    n.lte(maxPrice.doubleValue());
                }
                return n;
            })));
            hasClause = true;
        }

        Query query = hasClause
                ? Query.of(qb -> qb.bool(bool.build()))
                : Query.of(qb -> qb.matchAll(m -> m));

        NativeQuery nativeQuery = NativeQuery.builder().withQuery(query).build();
        SearchHits<ProductDocument> hits = operations.search(nativeQuery, ProductDocument.class);
        return hits.stream().map(hit -> toResult(hit.getContent())).toList();
    }

    public void index(ProductDocument document) {
        repository.save(document);
    }

    public void delete(String id) {
        repository.deleteById(id);
    }

    private ProductSearchResult toResult(ProductDocument doc) {
        return new ProductSearchResult(
                Long.valueOf(doc.getId()), doc.getName(), doc.getDescription(),
                doc.getCategory(), doc.getBrand(), doc.getPrice());
    }
}
