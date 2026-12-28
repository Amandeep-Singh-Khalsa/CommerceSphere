# product-service — Tutor Guide

## In one line
The **catalog**. It stores products (name, price, brand, category, description) and lets admins manage them.

## What it is
A Spring Boot service on port **8082** with a `products` table in PostgreSQL. It also uses **Redis** as a fast cache and **Kafka** to broadcast changes.

## Why it exists
Imagine an online shop with 50,000 items. The product list is read *thousands* of times more often than it is updated. This service is optimized for that: fast reads (with a Redis cache), controlled writes (ADMIN only), and every change is announced so other services can react.

## What it actually does

### Reading products (public — no login needed)
- `GET /api/products` — list all products with optional filters: `category`, `brand`, `search` (text). Paginated (default 20 per page).
- `GET /api/products/{id}` — one product's full details. Also fetches the *current stock* from inventory-service and includes it as `availableStock`.

### Writing products (ADMIN only)
- `POST /api/products` — create a product. You must also give an `initialStock` value; the service will tell inventory-service to create a stock row.
- `PUT /api/products/{id}` — update a product. `initialStock` is still required in the body.
- `DELETE /api/products/{id}` — delete a product.

### Under the hood, on every write
1. Saves the change to PostgreSQL.
2. **Invalidates the Redis cache** so the next read fetches fresh data.
3. **Publishes an event** to the Kafka topic `product-events` (created/updated/deleted) so the search index stays up to date.

### Under the hood, on every read
1. Checks Redis first (cache-aside pattern). If found, returns instantly.
2. If not in cache, reads from PostgreSQL, stores the result in Redis, and returns it.
3. For single-product reads, calls inventory-service via Feign to get live stock.

## Depends on
- **PostgreSQL** — to store product data.
- **Redis** — for the read cache (`ProductCacheService`).
- **Kafka** — to publish `product-events`.
- **inventory-service** — via Feign, for two things:
  - On read: fetch current stock (if inventory is down, falls back gracefully to `stock=0`).
  - On create: tell inventory to initialise the stock row (if inventory is down, this **fails fast** — we don't want a product with no stock record).

## Who depends on it
- **cart-service** — reads product details (name, price) when items are added to a cart.
- **order-service** — reads product name and price at checkout to snapshot them into the order.
- **search-service** — listens to `product-events` and rebuilds its Elasticsearch index.
- **api-gateway** — routes public `GET` and admin `POST/PUT/DELETE` traffic here.

## Key ideas to remember
- **Cache-aside**: writes invalidate the cache; reads populate it. This keeps Redis and Postgres consistent without complex locks.
- **Asymmetric fallback**: reading a product when inventory is down returns `stock=0` (better than a 500 error). But creating a product when inventory is down **fails** — because we cannot allow a product to exist with no stock information.

## Common gotcha
- `PUT /api/products/{id}` requires `initialStock` in the request body, just like `POST`. If you forget it, you get a validation error.
