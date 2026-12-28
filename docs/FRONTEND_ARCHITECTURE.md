# Frontend Architecture

The frontend is a separate Vite application in `ecommerce-ui/`. It models business features, not backend microservices.

## Runtime Flow

React components call TanStack Query hooks. Hooks call feature API modules. API modules call the centralized Axios client. Axios sends requests only to the API Gateway.

```text
React page -> query hook -> api module -> Axios client -> API Gateway
```

## State

- TanStack Query owns server state: products, search results, cart, orders, and inventory.
- Zustand owns client auth state: access token, current user metadata, and role.
- React Hook Form plus Zod handles form validation for login, registration, products, and inventory.

## Routes

Customer routes include `/`, `/products`, `/products/:id`, `/search`, `/cart`, `/checkout`, `/orders`, and `/orders/:id`. Admin routes live under `/admin` and require an `ADMIN` role in the UI.
