# cart-service — Tutor Guide

## In one line
Your **shopping cart**. Keeps track of what a logged-in user has added but not yet paid for.

## What it is
A Spring Boot service on port **8083** with `carts` and `cart_items` tables in PostgreSQL. One cart per user.

## Why it exists
A cart is not an order yet — the user is still browsing. We need somewhere to remember "Jane has 2 MacBooks and 1 mouse in her cart" while she keeps shopping, without touching the order or inventory tables.

## What it actually does

### Customer-facing endpoints (identity comes from `X-User-Id` header)
- `GET /api/cart` — show the current user's cart with product names, prices, quantities, and a subtotal.
- `POST /api/cart/items` — add a product to the cart. If it's already there, the quantity is incremented.
- `PUT /api/cart/items/{productId}` — set the exact quantity for an item. Sending `quantity: 0` removes the item.
- `DELETE /api/cart/items/{productId}` — remove a specific item.
- `DELETE /api/cart` — empty the whole cart.

### Internal endpoints (only order-service calls these — NOT routed by the gateway)
- `GET /internal/cart/{userId}` — order-service uses this at checkout to read all the cart lines.
- `DELETE /internal/cart/{userId}` — order-service uses this after a successful checkout to clear the cart.

## Depends on
- **PostgreSQL** — to store carts.
- **product-service** — via Feign. When you add an item, cart-service calls product-service to confirm the product exists and to grab its name and price for display.
- **inventory-service** — via Feign. To show `availableStock` alongside each cart item so the user knows if their quantity is still valid.

## Who depends on it
- **order-service** — at checkout, it calls the `/internal/cart/{userId}` endpoints to read and then clear the cart.
- **api-gateway** — routes all `/api/cart/**` traffic here.

## Key ideas to remember
- A cart line does **not** copy the product's price at add-time. It just stores `productId` and `quantity`. The price shown in `GET /api/cart` is fetched live from product-service.
- This is different from **order-service**, which *does* snapshot the price at purchase time. Cart = live price, Order = frozen price.
- The `/internal/**` endpoints are deliberately not exposed through the gateway. They exist only for service-to-service calls and rely on network isolation for security.

## Common gotcha
- The cart shows a subtotal based on **current** prices. If a product's price changes while the item is sitting in someone's cart, the cart total will change too. That is intentional — nothing is locked in until checkout.
