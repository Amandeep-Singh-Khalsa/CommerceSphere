# inventory-service — Tutor Guide

## In one line
Tracks **how many** of each product are in stock.

## What it is
A Spring Boot service on port **8085** with a `stock` table in PostgreSQL. One row per product: `productId` → `quantity`.

## Why it exists
Stock changes constantly — every purchase reduces it, every cancellation restores it, every restock adds to it. Keeping it in its own service means:
- No "stock" column in the products table getting locked and unlocked all day.
- All stock changes go through one place, so we can enforce rules like "never go below zero."

## What it actually does

### Customer-facing endpoints
- `GET /api/inventory/{productId}` — anyone logged in can check current stock for a product.
- `PUT /api/inventory/{productId}` — ADMIN only. Sets the absolute stock quantity (e.g. "there are now exactly 50 of this item"). Used for manual restocks and corrections.

### Internal endpoints (called by other services — NOT routed by the gateway)
- `POST /internal/inventory/init` — called by **product-service** whenever a new product is created, to set the initial stock row.
- `POST /internal/inventory/{productId}/decrement` — called by **order-service** at checkout to reserve stock. Returns `409 Conflict` if there isn't enough.
- `POST /internal/inventory/{productId}/increment` — called by **order-service** on order cancellation to restock the items.

## Depends on
- **PostgreSQL** — to store stock levels.
- **discovery-server (Eureka)** — so product-service and order-service can find it.

That's it. Inventory has no upstream service dependencies. It is a **leaf service**.

## Who depends on it
- **product-service** — reads live stock on every product-detail lookup; also calls `/init` when creating products.
- **order-service** — decrements stock on checkout; increments on cancellation.
- **cart-service** — reads stock so the user sees whether their cart quantity is still valid.

## Key ideas to remember

### Absolute vs relative updates
- `PUT /api/inventory/{productId}` **sets** the quantity (e.g. "make it 50").
- `POST /internal/inventory/{productId}/decrement` **subtracts** from the quantity (e.g. "take away 2").

Two different verbs for two different jobs.

### Insufficient stock = 409, not 200
If order-service tries to decrement by 5 but only 3 are in stock, this service returns `409 Conflict`. It does not silently succeed with a negative number, and it does not partially fulfill. It is all-or-nothing.

### Why the `/internal/**` endpoints are not gateway-routed
A hacker who could hit `/internal/inventory/1/decrement` from outside could drain the stock of the whole shop. So the gateway simply refuses to route anything starting with `/internal/`. These endpoints are only reachable inside the cluster.

## Common gotcha
- The stock row must exist before you can decrement or increment. That's why product-service calls `/init` when it creates a product. If you insert products manually into the DB, you must also insert stock rows manually.
