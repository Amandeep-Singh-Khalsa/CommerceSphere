# search-service — Tutor Guide

## In one line
Powers the **product search bar**. Fast, fuzzy, filterable — backed by Elasticsearch.

## What it is
A Spring Boot service on port **8087** that talks to **Elasticsearch** (not PostgreSQL). It has its own copy of the product data, kept in sync with product-service via Kafka events.

## Why it exists
PostgreSQL is great for exact lookups (`WHERE id = 5`), but it's slow and clunky at things like:
- "Find products with 'macbok' in the name" — note the typo. Elasticsearch handles fuzzy matches.
- "Show me all Apple laptops between ₹1,00,000 and ₹2,50,000, sorted by relevance."
- "Autocomplete this word as the user types."

So we give the search job to a specialised tool — Elasticsearch — and let this service manage it.

## What it actually does

### `GET /api/search/products` — the public search endpoint
Anyone (no login needed) can hit it. Supports:
- `q` — free-text query, fuzzy matched (typos are OK)
- `category`, `brand` — exact-match filters
- `minPrice`, `maxPrice` — price range filter

Returns a list of matching products.

### Keeping the index in sync
This service does **not** copy the product data on demand. Instead:

1. **On startup**, if the Elasticsearch index is empty, it *backfills* by calling product-service and loading everything at once.
2. **After that**, it stays in sync by consuming the Kafka topic **`product-events`**:
   - product created → index a new document
   - product updated → replace the document
   - product deleted → remove the document

This is called the **CQRS pattern** (Command Query Responsibility Segregation): the "write side" is product-service + PostgreSQL, and the "read side" is search-service + Elasticsearch. They talk through events.

## Depends on
- **Elasticsearch** — where the search index lives.
- **Kafka** — to receive `product-events`.
- **product-service** — only for the initial backfill on cold start.

## Who depends on it
- **api-gateway** — routes `GET /api/search/**` here.
- Any client using the search bar.

Nothing depends on this service for correctness. If search is down, the rest of the shop is completely fine — you just can't search.

## Key ideas to remember

### Eventual consistency
When an admin updates a product's price in product-service, the search index does **not** update instantly. It updates within milliseconds (Kafka is fast), but there is a tiny window where the search results might be stale. That is acceptable for search.

### Stock is NOT indexed
The `ProductSearchResult` schema deliberately does not include stock. Stock changes constantly, and it would be wasteful to update Elasticsearch every time. If you want live stock, look up the product in product-service after clicking a search result.

### It's a "read model"
This service is the shop's *view* of products for searching. product-service is the *system of record*. If they ever disagree, product-service wins.

## Common gotcha
- Search only works if **both** the `kafka` and `search` Docker Compose profiles are running. If you only start `search`, the index will backfill once and then never see updates.
- On a completely fresh index with product-service also empty, search will legitimately return nothing. Load some products first, then re-check.
