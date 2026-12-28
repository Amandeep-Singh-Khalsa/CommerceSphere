# order-service — Tutor Guide

## In one line
The **checkout and order history** service. This is where a cart turns into a real order.

## What it is
A Spring Boot service on port **8084** with `orders` and `order_items` tables in PostgreSQL. It is the most important business service in the system.

## Why it exists
Checkout is the single most critical action in an e-commerce site. It touches multiple services (cart, inventory, product), and it must either **all succeed or all fail together**. This service owns that transaction and gets it right.

## What it actually does

### `POST /api/orders/checkout` — the load-bearing flow
This is one big database transaction. In order:

1. **Read the cart** — calls cart-service (`GET /internal/cart/{userId}`) to get the list of items.
2. **Refuse if the cart is empty** — returns `400 Bad Request`.
3. **For each cart item:**
   - Call product-service to get the current name and price.
   - **Snapshot** the product name and unit price into an `order_items` row. From now on, the order remembers *this* price forever, even if the catalog changes tomorrow.
   - Call inventory-service (`POST /internal/inventory/{productId}/decrement`) to reserve the stock. If stock is insufficient, the whole transaction is rolled back and any already-decremented items are compensated (restocked).
4. **Save the order** with status `PLACED`.
5. **Clear the cart** — calls cart-service (`DELETE /internal/cart/{userId}`).
6. **After the transaction commits**, publishes an `ORDER_PLACED` event to the Kafka topic `order-events`. notification-service will send the customer a confirmation.

### Other endpoints
- `GET /api/orders` — the current user's order history (newest first, paginated).
- `GET /api/orders/{id}` — details of one order.
- `POST /api/orders/{id}/cancel` — cancels an order and calls inventory-service to **increment** (restock) each item. Publishes an `ORDER_CANCELLED` event.

## Depends on
- **PostgreSQL** — to store orders.
- **cart-service** — to read and then clear the cart.
- **product-service** — to snapshot product name and price at purchase time.
- **inventory-service** — to decrement stock at checkout and increment it on cancel.
- **Kafka** — to publish `order-events`.

## Who depends on it
- **notification-service** — listens to `order-events` and sends the customer a confirmation or cancellation notice.
- **api-gateway** — routes all `/api/orders/**` traffic here.

## Key ideas to remember

### Price snapshotting
When you buy a MacBook for ₹1,99,000 today and the shop drops the price to ₹1,79,000 next week, your order still says ₹1,99,000. That's because `order_items` stores the `unitPrice` at the moment of purchase. Cart lines don't do this; orders do.

### Fail-fast on inventory
Reading a product with a dead inventory service is OK (we just show stock=0). But **checking out** with a dead inventory service is NOT OK — we would sell items we don't have. So checkout deliberately does not fall back; if inventory is down, checkout fails and the customer is asked to try again.

### Event after commit
The Kafka event is published *after* the DB transaction commits. If we published inside the transaction and the DB then failed to commit, we'd have a "ghost order" — an email sent for an order that doesn't exist.

## Common gotchas
- Cart empty → 400.
- Any single item out of stock → 409, and stock already decremented for earlier items is put back. The order is not saved.
- The `X-User-Id` header must be present (injected by the gateway). Hitting the service directly won't work.
