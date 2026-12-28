# E‑Commerce Platform — Application Guide

A hands‑on guide to running and using the e‑commerce microservices platform: how to
start the stack, authenticate, and exercise every API through the gateway, plus the
observability and resilience features.

---

## 1. What the platform does

A small but complete online store, built as Spring Boot microservices:

- Register / log in and receive a JWT.
- Browse, search, and (as admin) manage a product catalog.
- Add items to a per‑user cart.
- Check out to create an order (stock is decremented, cart cleared, a notification is sent).
- Full‑text product search backed by Elasticsearch.
- Metrics (Prometheus/Grafana), distributed tracing (Zipkin), and circuit‑breaker
  resilience on inter‑service calls.

All client traffic goes through the **API Gateway on `http://localhost:8080`**. You
normally never call the individual services directly.

---

## 2. Architecture at a glance

```mermaid
flowchart LR
    Client -->|JWT| GW[API Gateway :8080]
    GW --> USER[user-service :8081]
    GW --> PROD[product-service :8082]
    GW --> CART[cart-service :8083]
    GW --> ORDER[order-service :8084]
    GW --> SEARCH[search-service :8087]

    PROD -->|Feign| INV[inventory-service :8085]
    CART -->|Feign| PROD
    ORDER -->|Feign| CART
    ORDER -->|Feign| PROD
    ORDER -->|Feign| INV

    PROD -.Kafka product-events.-> SEARCH
    ORDER -.Kafka order-events.-> NOTIF[notification-service :8086]

    subgraph Platform
      CFG[config-server :8888]
      EUREKA[discovery-server :8761]
    end
```

### Service ports

| Service | Port | Purpose |
|---|---|---|
| api-gateway | 8080 | Single entry point, JWT validation, routing |
| user-service | 8081 | Registration, login, JWT issuing |
| product-service | 8082 | Product catalog (+ publishes product events) |
| cart-service | 8083 | Per‑user shopping cart |
| order-service | 8084 | Checkout, order history (+ publishes order events) |
| inventory-service | 8085 | Stock levels |
| notification-service | 8086 | Consumes order events, sends notifications |
| search-service | 8087 | Elasticsearch product search |
| config-server | 8888 | Centralized configuration |
| discovery-server | 8761 | Eureka service registry |

### Infrastructure (Docker)

| Component | Port | Compose profile |
|---|---|---|
| PostgreSQL | 5432 | (default) |
| Redis | 6379 | `redis` |
| Kafka | 9092 | `kafka` |
| Elasticsearch | 9200 | `search` |
| Zipkin | 9411 | `observability` |
| Prometheus | 9090 | `observability` |
| Grafana | 3000 | `observability` |

---

## 3. Prerequisites

- **Java 21** (Temurin). The default `java` on this machine may be a newer version, so
  always export the correct home before Maven builds:

  ```bash
  export JAVA_HOME=/usr/lib/jvm/temurin-21-jdk-amd64
  ```

- **Docker** (for PostgreSQL, Redis, Kafka, Elasticsearch, and the observability stack).
- The Maven wrapper `./mvnw` (no global Maven needed).

---

## 4. Starting the platform

### 4.1 Start infrastructure

From the project root (`/home/user/e-commerce`):

```bash
# Core + async + search + observability
docker compose -f docker-compose.infra.yml \
  --profile redis --profile kafka --profile search --profile observability up -d
```

Bring up only what you need by dropping profiles (e.g. omit `observability` if you don't
want metrics/tracing).

### 4.2 Build

```bash
export JAVA_HOME=/usr/lib/jvm/temurin-21-jdk-amd64
./mvnw -q -DskipTests package
```

### 4.3 Run the services

The helper script starts every service in dependency order and waits for each to become
healthy:

```bash
./scripts/run-local.sh
```

Logs and PIDs are written to `/tmp/ecom-logs/<service>.{log,pid}`.

To stop everything:

```bash
./scripts/stop-local.sh
```

> **Note:** After a service restarts, the gateway’s load‑balanced route may take
> ~15–30s to refresh via Eureka. Early calls through `:8080` can fail until it does.

### 4.4 Verify health

```bash
for p in 8888 8761 8080 8081 8082 8083 8084 8085 8086 8087; do
  echo "port $p -> $(curl -s -o /dev/null -w '%{http_code}' http://localhost:$p/actuator/health)"
done
```

---

## 5. Configuration model

- **config-server** (`:8888`) serves shared `application.yml` plus a per‑service
  `<service>.yml` from the `config-repo/` folder.
- Business services import their config with
  `spring.config.import: configserver:http://localhost:8888`.
- `config-server` and `discovery-server` use their own local config and do **not**
  consume the shared `application.yml`.

---

## 6. Authentication

Everything except the public endpoints requires a **Bearer JWT**.

**Public (no token):**
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/products`, `GET /api/products/{id}`
- `GET /api/search/products`
- `/actuator/**`

The gateway validates the JWT and injects identity headers (`X-User-Id`,
`X-User-Email`, `X-User-Role`) into downstream requests — services trust those headers,
so you must go through the gateway.

### 6.1 Seeded admin account

| Email | Password | Role |
|---|---|---|
| `admin@ecommerce.local` | `Admin@12345` | ADMIN |

Seven demo products (ids 1–7) are seeded on first start.

### 6.2 Register a customer

```bash
curl -s -X POST http://localhost:8080/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"jane@example.com","password":"Passw0rd!","name":"Jane Doe"}'
```

### 6.3 Log in and capture the token

The token is returned in the `accessToken` field (not `token`):

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"jane@example.com","password":"Passw0rd!"}' \
  | python3 -c "import sys,json;print(json.load(sys.stdin)['accessToken'])")

echo "$TOKEN"
```

Use it on every protected call:

```bash
-H "Authorization: Bearer $TOKEN"
```

---

## 7. API reference (through the gateway)

Base URL: `http://localhost:8080`

### 7.1 Products  `/api/products`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/products` | public | List / filter / search (paginated) |
| GET | `/api/products/{id}` | public | Single product (includes live stock) |
| POST | `/api/products` | admin | Create a product |
| PUT | `/api/products/{id}` | admin | Update a product |
| DELETE | `/api/products/{id}` | admin | Delete a product |

List with optional filters `category`, `brand`, `search`, and paging `page`/`size`:

```bash
curl -s "http://localhost:8080/api/products?category=Laptops&page=0&size=20"
curl -s "http://localhost:8080/api/products/1"
```

Create (admin token required). **`initialStock` is mandatory on create and update:**

```bash
ADMIN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@ecommerce.local","password":"Admin@12345"}' \
  | python3 -c "import sys,json;print(json.load(sys.stdin)['accessToken'])")

curl -s -X POST http://localhost:8080/api/products \
  -H "Authorization: Bearer $ADMIN" \
  -H 'Content-Type: application/json' \
  -d '{
        "name":"Pixel 9 Pro",
        "description":"Google flagship phone",
        "category":"Phones",
        "brand":"Google",
        "price":999.00,
        "initialStock":25
      }'
```

### 7.2 Search  `/api/search/products`

Full‑text + faceted search backed by Elasticsearch (public). Optional params:
`q`, `category`, `brand`, `minPrice`, `maxPrice`.

```bash
curl -s "http://localhost:8080/api/search/products?q=macbook"
curl -s "http://localhost:8080/api/search/products?q=iphon"          # fuzzy → iPhone
curl -s "http://localhost:8080/api/search/products?category=Laptops&brand=Apple&maxPrice=1500"
```

The index stays in sync automatically: creating/updating/deleting a product publishes a
Kafka `product-events` message that the search‑service consumes.

### 7.3 Cart  `/api/cart`  (auth required)

| Method | Path | Description |
|---|---|---|
| GET | `/api/cart` | Get the current user’s cart |
| POST | `/api/cart/items` | Add a product (increments if present) |
| PUT | `/api/cart/items/{productId}` | Set item quantity (0 removes) |
| DELETE | `/api/cart/items/{productId}` | Remove a product |
| DELETE | `/api/cart` | Empty the cart |

```bash
# Add 2 units of product 1
curl -s -X POST http://localhost:8080/api/cart/items \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"productId":1,"quantity":2}'

# Set quantity of product 1 to 3
curl -s -X PUT http://localhost:8080/api/cart/items/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"quantity":3}'

# View the cart
curl -s http://localhost:8080/api/cart -H "Authorization: Bearer $TOKEN"
```

### 7.4 Orders  `/api/orders`  (auth required)

| Method | Path | Description |
|---|---|---|
| POST | `/api/orders/checkout` | Create an order from the cart |
| GET | `/api/orders` | List your orders (newest first) |
| GET | `/api/orders/{id}` | Get one of your orders |
| POST | `/api/orders/{id}/cancel` | Cancel an order and restock |

```bash
# Checkout (no body) — decrements stock, clears cart, emits an order event
curl -s -X POST http://localhost:8080/api/orders/checkout \
  -H "Authorization: Bearer $TOKEN"

# Order history
curl -s http://localhost:8080/api/orders -H "Authorization: Bearer $TOKEN"

# Cancel order 5
curl -s -X POST http://localhost:8080/api/orders/5/cancel \
  -H "Authorization: Bearer $TOKEN"
```

### 7.5 Inventory  `/api/inventory`  (auth required)

| Method | Path | Description |
|---|---|---|
| GET | `/api/inventory/{productId}` | Current stock for a product |
| PUT | `/api/inventory/{productId}` | Adjust stock |

```bash
curl -s http://localhost:8080/api/inventory/1 -H "Authorization: Bearer $TOKEN"
```

---

## 8. A full walkthrough

```bash
BASE=http://localhost:8080

# 1. Register + login
curl -s -X POST $BASE/api/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"jane@example.com","password":"Passw0rd!","name":"Jane"}' >/dev/null

TOKEN=$(curl -s -X POST $BASE/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"jane@example.com","password":"Passw0rd!"}' \
  | python3 -c "import sys,json;print(json.load(sys.stdin)['accessToken'])")

# 2. Browse & search
curl -s "$BASE/api/products?size=5"
curl -s "$BASE/api/search/products?q=macbook"

# 3. Add to cart
curl -s -X POST $BASE/api/cart/items -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"productId":1,"quantity":1}'

# 4. Checkout
curl -s -X POST $BASE/api/orders/checkout -H "Authorization: Bearer $TOKEN"

# 5. See the order
curl -s $BASE/api/orders -H "Authorization: Bearer $TOKEN"
```

---

## 9. Observability

Start with the `observability` profile (section 4.1), then:

| Tool | URL | Notes |
|---|---|---|
| **Prometheus** | http://localhost:9090 | Scrapes all 8 app services at `/actuator/prometheus` |
| **Grafana** | http://localhost:3000 | Login `admin` / `admin`; “E‑Commerce Overview” dashboard pre‑provisioned |
| **Zipkin** | http://localhost:9411 | Distributed traces across gateway → services → Feign |

Useful checks:

```bash
# Raw metrics for a service
curl -s http://localhost:8082/actuator/prometheus | head

# Prometheus target health
curl -s 'http://localhost:9090/api/v1/targets?state=active'

# Services that have reported traces
curl -s http://localhost:9411/api/v2/services
```

Every request is traced (100% sampling) and trace/span ids are added to service logs so
you can correlate a log line with a Zipkin trace.

---

## 10. Resilience

Inter‑service Feign calls are wrapped with **Resilience4j** circuit breakers, retries,
and a time limiter:

- **Retries** — transient transport failures are retried up to 3 times.
- **Circuit breaker** — opens after sustained failures to stop hammering a downed
  dependency; state is exported as `resilience4j_circuitbreaker_*` metrics.
- **Graceful degradation** — if inventory‑service is down, product reads still succeed
  and simply report stock as `0` / `inStock: false` instead of failing. (Stock
  *initialization* during product creation deliberately still fails, so products are
  never created without real stock.)

Try it:

```bash
# Stop inventory-service
kill $(cat /tmp/ecom-logs/inventory-service.pid)

# Product read still returns 200 with inStock=false
curl -s http://localhost:8080/api/products/1

# Restart it
export JAVA_HOME=/usr/lib/jvm/temurin-21-jdk-amd64
JAVA_TOOL_OPTIONS=-Xmx384m nohup java -jar \
  inventory-service/target/inventory-service-0.0.1-SNAPSHOT.jar \
  > /tmp/ecom-logs/inventory-service.log 2>&1 &
echo $! > /tmp/ecom-logs/inventory-service.pid
```

---

## 11. API documentation (OpenAPI / Swagger)

Each service publishes Swagger UI and an OpenAPI document, e.g.:

- Product service: http://localhost:8082/swagger-ui.html
- Order service: http://localhost:8084/swagger-ui.html
- OpenAPI JSON: `http://localhost:<port>/v3/api-docs`

---

## 12. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| `502` / route errors right after a restart | Gateway route not refreshed yet — wait ~15–30s. |
| `401 Unauthorized` on a protected call | Missing/expired token, or you called a service directly instead of via `:8080`. |
| `400` on product `PUT` | `initialStock` is required on update as well as create. |
| Search returns nothing new | Ensure Kafka (`kafka` profile) and Elasticsearch (`search` profile) are up. |
| Metrics/traces missing | Start the `observability` profile; services must be rebuilt after dependency changes. |
| Boot fails with driver/port errors | Confirm the matching Docker profile is running and Java 21 is on `JAVA_HOME`. |

---

## 13. Quick reference

```bash
# Infra up (everything)
docker compose -f docker-compose.infra.yml \
  --profile redis --profile kafka --profile search --profile observability up -d

# Build & run
export JAVA_HOME=/usr/lib/jvm/temurin-21-jdk-amd64
./mvnw -q -DskipTests package
./scripts/run-local.sh

# Stop services / infra
./scripts/stop-local.sh
docker compose -f docker-compose.infra.yml --profile observability down
```

Gateway: `http://localhost:8080` · Eureka: `http://localhost:8761` ·
Grafana: `http://localhost:3000` · Zipkin: `http://localhost:9411`
