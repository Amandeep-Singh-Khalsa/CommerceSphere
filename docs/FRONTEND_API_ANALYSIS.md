# Frontend API Analysis

Source of truth: backend controllers/DTOs plus `docs/openapi.yaml`. All frontend traffic must use the API Gateway at `http://localhost:8080`; it sends `Authorization: Bearer <JWT>` only and never sends `X-User-*` identity headers.

## Common Shapes

- `ErrorResponse`: `{ timestamp, status, error, message, path, fieldErrors }`; gateway 401 omits `fieldErrors`.
- `PageResponse<T>`: `{ content, page, size, totalElements, totalPages, last }`.
- Auth response: `{ accessToken, tokenType, expiresInMs, email, name, role }`.
- CORS: the gateway config allows the local Vite origin `http://localhost:5173` through `config-repo/api-gateway.yml`.

## Authentication

| Endpoint | Method | Auth | Request | Response | Error Responses | Frontend Usage |
|---|---|---|---|---|---|---|
| `/api/auth/register` | POST | Public | `{ email, password, name }` | `201 AuthResponse` | `400`, `409` | Register customer, persist returned JWT. |
| `/api/auth/login` | POST | Public | `{ email, password }` | `200 AuthResponse` | `400`, implementation maps invalid credentials to `409` via `BusinessException` | Login and set auth state. |

## Products

| Endpoint | Method | Auth | Request | Response | Error Responses | Frontend Usage |
|---|---|---|---|---|---|---|
| `/api/products` | GET | Public | Query: `category`, `brand`, `search`, `page`, `size`, `sort` | `PageResponse<ProductResponse>` | `500` | Catalog list with filters and pagination. |
| `/api/products/{id}` | GET | Public | Path `id` | `ProductResponse` | `404` | Product details with live `availableStock` and `inStock`. |
| `/api/products` | POST | ADMIN | `{ name, description, category, brand, price, initialStock }` | `201 ProductResponse` | `400`, `401`, `403`, `409` | Admin product creation. |
| `/api/products/{id}` | PUT | ADMIN | Same as create; `initialStock` is required | `200 ProductResponse` | `400`, `401`, `403`, `404`, `409` | Admin product edit. |
| `/api/products/{id}` | DELETE | ADMIN | Path `id` | `204` | `401`, `403`, `404` | Admin product deletion. |

`ProductResponse`: `{ id, name, description, category, brand, price, availableStock, inStock, createdAt, updatedAt }`.

## Search

| Endpoint | Method | Auth | Request | Response | Error Responses | Frontend Usage |
|---|---|---|---|---|---|---|
| `/api/search/products` | GET | Public | Query: `q`, `category`, `brand`, `minPrice`, `maxPrice` | `ProductSearchResult[]` | `500` | Search page; URL query params mirror backend params. |

Search results do not include stock. Link to product details for live stock.

## Cart

| Endpoint | Method | Auth | Request | Response | Error Responses | Frontend Usage |
|---|---|---|---|---|---|---|
| `/api/cart` | GET | Bearer JWT | None | `CartResponse` | `401` | Cart page and header count. |
| `/api/cart/items` | POST | Bearer JWT | `{ productId, quantity }` | `CartResponse` | `400`, `401`, `404` | Add to cart, then invalidate cart query. |
| `/api/cart/items/{productId}` | PUT | Bearer JWT | `{ quantity }`; `0` removes item | `CartResponse` | `400`, `401` | Quantity stepper. |
| `/api/cart/items/{productId}` | DELETE | Bearer JWT | Path `productId` | `CartResponse` | `401` | Remove one line item. |
| `/api/cart` | DELETE | Bearer JWT | None | `204` | `401` | Clear cart, then invalidate cart query. |

`CartResponse`: `{ items: [{ productId, name, unitPrice, quantity, lineTotal, availableStock }], totalItems, subtotal }`.

## Orders

| Endpoint | Method | Auth | Request | Response | Error Responses | Frontend Usage |
|---|---|---|---|---|---|---|
| `/api/orders/checkout` | POST | Bearer JWT | No body | `201 OrderResponse` | `400/409` empty cart or stock/business failure, `401` | Place order and navigate to confirmation/details. |
| `/api/orders` | GET | Bearer JWT | Query: `page`, `size`, `sort` | `PageResponse<OrderResponse>` | `401` | Order history. |
| `/api/orders/{id}` | GET | Bearer JWT | Path `id` | `OrderResponse` | `401`, `404` | Order details. |
| `/api/orders/{id}/cancel` | POST | Bearer JWT | No body | `OrderResponse` | `409` if already cancelled, `401`, `404` | Cancel any non-`CANCELLED` order; backend enforces final rule. |

`OrderStatus`: `PENDING`, `PLACED`, `CANCELLED`. `OrderResponse`: `{ id, status, totalAmount, items, createdAt }`.

## Inventory

| Endpoint | Method | Auth | Request | Response | Error Responses | Frontend Usage |
|---|---|---|---|---|---|---|
| `/api/inventory/{productId}` | GET | Bearer JWT at gateway | Path `productId` | `{ productId, quantity, inStock }` | `401`, `404` | Admin inventory read. |
| `/api/inventory/{productId}` | PUT | ADMIN | `{ quantity }` | `StockResponse` | `400`, `401`, `403`, `404` | Admin inventory update. |
