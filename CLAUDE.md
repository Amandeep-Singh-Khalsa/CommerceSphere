# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & run

Requires **JDK 21** and Docker. Use the Maven wrapper — no global Maven needed.

```bash
export JAVA_HOME=/usr/lib/jvm/temurin-21-jdk-amd64   # Linux example; must be Java 21
./mvnw -q -DskipTests package                        # build all modules
./mvnw -pl product-service -am package               # build one module + its deps
./mvnw test                                          # run all tests
./mvnw -pl order-service test                        # tests for one module
./mvnw -pl user-service test -Dtest=JwtServiceTest#issue_and_parse_roundtrip
```

Runtime infra (Postgres always; Redis/Kafka/Elasticsearch/observability by profile):

```bash
docker compose -f docker-compose.infra.yml \
  --profile redis --profile kafka --profile search --profile observability up -d
```

Start / stop the whole service fleet in dependency order (config-server → discovery-server → business services → api-gateway), waiting on `/actuator/health` at each tier. Logs and PIDs go to `/tmp/ecom-logs/`:

```bash
./scripts/run-local.sh
./scripts/stop-local.sh
```

Restart one service by re-running its jar directly, e.g.:

```bash
JAVA_TOOL_OPTIONS=-Xmx384m nohup java -jar \
  inventory-service/target/inventory-service-0.0.1-SNAPSHOT.jar \
  > /tmp/ecom-logs/inventory-service.log 2>&1 &
```

`APPLICATION_GUIDE.md` has end-to-end curl walkthroughs; `docs/requests.http` is a ready-made HTTP file.

## Architecture — the parts that require reading multiple files

### The monolith is intentional legacy

`monolith/` is the Phase‑1 MVP kept as a **reference implementation**, not code that runs alongside the microservices. New features go into the per-service modules (`user-service`, `product-service`, etc.). `docs/architecture.md` describes the old monolith; the current system is the fleet in `README.md`.

### Trust boundary: only the gateway sees JWTs

- `user-service` mints JWTs (HS256, shared secret from config-repo `application.yml`).
- `api-gateway` (`JwtAuthenticationFilter`) is the **only** JWT verifier. On every request it:
  1. Strips any client-supplied `X-User-Id` / `X-User-Email` / `X-User-Role` headers (anti-spoofing).
  2. For non-public routes, validates the bearer token.
  3. Injects trusted `X-User-*` headers downstream.
- Downstream services **trust these headers unconditionally** and never re-verify the JWT. If you add a service, read identity via `com.ecommerce.common.web.GatewayHeaders` — never re-parse the `Authorization` header. Testing a protected endpoint by hitting the service port directly bypasses auth entirely; always go through `:8080`.
- Public paths (hard-coded in `JwtAuthenticationFilter#isPublic`): `/api/auth/**`, `/actuator/**`, `GET /api/search/**`, `GET /api/products/**`. Adding a new public route means editing that filter.

### Configuration is externalized

Business services (not `config-server` or `discovery-server` themselves) import their config from the Config Server via `spring.config.import: configserver:http://localhost:8888`, which reads `config-repo/application.yml` + `config-repo/<service>.yml`. Change runtime behavior there, not in each service's `application.yml`. The shared file also holds the Resilience4j defaults, JWT secret/expiry, tracing sampling, and Actuator exposure — service files only override.

### Inter-service communication has two shapes

- **Synchronous** — OpenFeign clients live in each service's `client/` package (e.g. `product-service/.../client/InventoryClient`). Every Feign call is wrapped by Resilience4j (see `application.yml`: circuit breaker, time limiter, retries via the circuitbreaker starter). Look for `*FallbackFactory` classes — they define graceful-degradation behavior. Note the deliberate asymmetry: read paths (product detail returning `stock=0` when inventory is down) fall back silently; correctness-critical writes (stock init on product create, checkout) fail fast.
- **Asynchronous** — Kafka topics are constants in `com.ecommerce.common.event.KafkaTopics`. `product-events` (producer: product-service; consumer: search-service — CQRS-style read model) and `order-events` (producer: order-service; consumer: notification-service). Event DTOs live in `platform-common/.../event/`. Keyed by aggregate id.

### Cross-service transactional semantics

Checkout is the load-bearing flow (see `order-service/.../order/OrderService`): a single JPA transaction snapshots product name+unit-price into `OrderItem` (so order history is immune to later catalog edits), decrements inventory via Feign, and clears the cart. Any failure rolls the whole thing back. The order event to Kafka is emitted after commit. When editing checkout, preserve both the price snapshot (don't dereference product entities at read time) and the fail-fast-on-inventory contract.

### `platform-common` is the shared kernel

Every service depends on it. It intentionally contains only:

- `dto/PageResponse` — pagination envelope.
- `event/` — Kafka topic names, event types, event DTOs (shared wire format).
- `exception/` — `BusinessException` hierarchy + `GlobalExceptionHandler` (@RestControllerAdvice) + `ErrorResponse`. Services throw `ResourceNotFoundException`, `DuplicateResourceException`, `AccessForbiddenException`, etc.; the handler maps them to HTTP status codes uniformly.
- `web/GatewayHeaders`, `web/Roles` — constants for identity headers and role names.

Do not put service-specific logic here. Adding a shared exception or event type here means every service must be rebuilt.

### Package naming quirk

Root package is `com.ecommerce.<name>service` (e.g. `com.ecommerce.productservice`) — **not** `com.ecommerce.product`. The gateway is `com.ecommerce.gateway`, the shared module is `com.ecommerce.common`. Watch this when adding component scans or writing tests that reference package paths.

### Product cache

`product-service` uses cache-aside via Redis (`ProductCacheService`). Cache is invalidated on write; the same write path also publishes to `product-events` so the search index stays in sync. If you change product write endpoints, keep both invalidation and event publication.

### Ports (for direct debugging / local dev)

| Service | Port | | Service | Port |
|---|---|---|---|---|
| api-gateway | 8080 | | inventory-service | 8085 |
| user-service | 8081 | | notification-service | 8086 |
| product-service | 8082 | | search-service | 8087 |
| cart-service | 8083 | | config-server | 8888 |
| order-service | 8084 | | discovery-server (Eureka) | 8761 |

Prometheus 9090 · Grafana 3000 (`admin`/`admin`) · Zipkin 9411.

## Gotchas

- After restarting a service, the gateway's load-balanced route can take **15–30s** to refresh via Eureka; early calls through `:8080` may 502.
- Product `PUT` requires `initialStock` in the body (same as `POST`).
- On first boot, a seeded admin (`admin@ecommerce.local` / `Admin@12345`) and demo products (ids 1–7) are created. Integration tests rely on the seeded catalog.
- Search only sees updates when both the `kafka` and `search` compose profiles are running.
- Tests use in-memory H2 and require no Docker; the full `run-local.sh` fleet does need the infra profiles up.
