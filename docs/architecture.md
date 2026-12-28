# E‑Commerce Microservices Platform — Architecture Reference

> A senior‑architect overview of the platform: how the pieces fit together, why each
> exists, how data moves through the system, and what lives inside each service.
>
> Companion documents: [`README.md`](../README.md), [`APPLICATION_GUIDE.md`](../APPLICATION_GUIDE.md), [`CLAUDE.md`](../CLAUDE.md).

---

## Table of contents

1. [High‑Level System Architecture](#1-highlevel-system-architecture)
2. [Component Breakdown & Importance](#2-component-breakdown--importance)
3. [Relationships and Data Flow](#3-relationships-and-data-flow)
4. [Service‑Level Architectures](#4-servicelevel-architectures)

---

## 1. High‑Level System Architecture

The platform is a Spring Boot / Spring Cloud fleet running on Java 21. Traffic enters
through a single reactive **API Gateway** that validates JWTs and injects trusted
identity headers before routing to stateless business services discovered via **Eureka**.
Runtime configuration is served by a **Config Server** backed by a Git‑style
`config-repo/` folder. Services communicate synchronously via **OpenFeign** (wrapped
by Resilience4j circuit breakers) and asynchronously via **Apache Kafka** (event‑driven
read model + notifications). Search is a **CQRS read model** in Elasticsearch, kept in
sync from Kafka. Every service is instrumented for **Prometheus** metrics and **Zipkin**
distributed traces.

```mermaid
flowchart TB
    subgraph clients["Clients"]
        WEB[["Browser / SPA"]]
        MOB[["Mobile / cURL"]]
        SWG[["Swagger UI per service"]]
    end

    subgraph edge["Edge tier"]
        GW["API Gateway<br/>Spring Cloud Gateway<br/>:8080"]
    end

    subgraph platform["Platform tier"]
        CFG["Config Server<br/>:8888"]
        EUREKA["Discovery Server<br/>Netflix Eureka<br/>:8761"]
        REPO[("config-repo/<br/>YAML files")]
    end

    subgraph business["Business services (stateless)"]
        USER["user-service<br/>:8081"]
        PROD["product-service<br/>:8082"]
        CART["cart-service<br/>:8083"]
        ORDER["order-service<br/>:8084"]
        INV["inventory-service<br/>:8085"]
        NOTIF["notification-service<br/>:8086"]
        SEARCH["search-service<br/>:8087"]
    end

    subgraph data["Data & messaging"]
        PG[("PostgreSQL 16<br/>user_db · product_db<br/>inventory_db · cart_db · order_db")]
        REDIS[("Redis 7<br/>catalog cache")]
        KAFKA[["Apache Kafka<br/>order-events · product-events"]]
        ES[("Elasticsearch 8<br/>products index")]
    end

    subgraph observ["Observability"]
        PROM[("Prometheus<br/>:9090")]
        GRAF["Grafana<br/>:3000"]
        ZIP["Zipkin<br/>:9411"]
    end

    WEB --> |HTTPS + Bearer JWT| GW
    MOB --> |HTTPS + Bearer JWT| GW
    SWG -.dev-only.-> business

    GW -->|lb:// via Eureka| USER
    GW -->|lb://| PROD
    GW -->|lb://| CART
    GW -->|lb://| ORDER
    GW -->|lb://| INV
    GW -->|lb://| SEARCH

    PROD -->|Feign + CB| INV
    CART -->|Feign + CB| PROD
    ORDER -->|Feign + CB| CART
    ORDER -->|Feign + CB| PROD
    ORDER -->|Feign + CB| INV
    SEARCH -.backfill Feign.-> PROD

    PROD == product-events ==> KAFKA
    KAFKA == product-events ==> SEARCH
    ORDER == order-events ==> KAFKA
    KAFKA == order-events ==> NOTIF

    USER --- PG
    PROD --- PG
    INV  --- PG
    CART --- PG
    ORDER --- PG
    PROD --- REDIS
    SEARCH --- ES

    business -. register / discover .-> EUREKA
    business -. import config .-> CFG
    CFG --- REPO

    business -. /actuator/prometheus .-> PROM
    PROM --> GRAF
    business -. spans .-> ZIP
    GW -. spans .-> ZIP
```

### Legend

| Line style | Meaning |
|---|---|
| Solid arrow | Synchronous HTTP (JSON, JWT) |
| `-->|Feign + CB|` | OpenFeign RPC wrapped by Resilience4j circuit breaker |
| `==` (thick) | Asynchronous Kafka event (fire‑and‑forget, at‑least‑once) |
| `-.-` (dotted) | Control‑plane traffic (registration, config pulls, metrics, traces) |

---

## 2. Component Breakdown & Importance

Each component is grouped by tier. The **role** is what the box is for; **under the
hood** is what actually runs inside it in this codebase.

### 2.1 Edge tier

#### API Gateway (`api-gateway`, port `8080`)
- **Role.** The single, public entry point. Terminates client HTTP, validates JWTs, and
  routes to business services.
- **Why critical.** It is the *only* JWT verifier in the whole system, and the *only*
  network path clients are expected to use. Every security invariant of the platform
  collapses if it is bypassed.
- **Under the hood.** Spring Cloud Gateway on Netty (reactive/WebFlux).
  - `JwtAuthenticationFilter` — a `GlobalFilter` with `order = -1` that runs before
    routing. It (1) strips any client‑supplied `X-User-Id/Email/Role` headers to
    prevent spoofing, (2) allows public paths (`/api/auth/**`, `/actuator/**`,
    `GET /api/search/**`, `GET /api/products/**`), (3) verifies the `Bearer` token
    with `JwtValidator` (HS256, shared secret), and (4) forwards the claims as
    trusted `X-User-*` headers downstream.
  - `RouteConfig` — explicit routing table that maps each `/api/**` prefix to a
    logical service name using Spring Cloud LoadBalancer (`lb://user-service`, …).
    Eureka resolves the name to a live instance.

### 2.2 Platform tier

#### Config Server (`config-server`, port `8888`)
- **Role.** Centralises runtime configuration for every business service.
- **Why critical.** It is the single source of truth for the JWT secret, the
  Resilience4j policy, the tracing endpoint, the JPA/Hibernate defaults, and every
  environment‑variable override — changing config in one place propagates to all
  services on refresh.
- **Under the hood.** Spring Cloud Config Server reading from the `config-repo/`
  folder — a shared `application.yml` plus one `<service>.yml` per service. Consumers
  opt in with `spring.config.import: configserver:http://localhost:8888`. Note that
  `config-server` and `discovery-server` themselves **do not** consume the shared
  config (they bootstrap first).

#### Discovery Server (`discovery-server`, port `8761`)
- **Role.** Service registry. Each business service registers on start and heartbeats
  every 30 s; the gateway and Feign clients look up healthy instances by name.
- **Why critical.** Enables horizontal scaling and blue/green‑style restarts without
  hard‑coded URLs. The `lb://` prefix in the gateway routes and Feign clients would
  be dead without it.
- **Under the hood.** Netflix Eureka. Note the ~15–30 s route refresh window after a
  service restart — expected behaviour, documented in `APPLICATION_GUIDE.md §12`.

### 2.3 Business services

#### user-service (`:8081`)
- **Role.** Owns the `users` table. Registers customers, authenticates login, and
  issues JWTs.
- **Why critical.** The only issuer of tokens the gateway will accept. Also the sole
  writer of user identity data.
- **Under the hood.** `AuthController` → `AuthService` (BCrypt password hashing via
  `PasswordConfig`) → `UserRepository` (JPA). `JwtService` signs tokens using the
  shared secret from Config Server so the gateway can verify them.

#### product-service (`:8082`)
- **Role.** Owns the product catalog (CRUD + list/filter/paginated read). Publishes
  catalog change events. Combines catalog data with a live stock lookup on read.
- **Why critical.** Both the write source of truth (for products) and the *only*
  place that initialises stock in inventory‑service. It is the producer of the
  `product-events` topic that keeps the Elasticsearch index alive.
- **Under the hood.** JPA on `product_db`, cache‑aside via `ProductCacheService`
  against Redis (catalog data cached; stock fetched live each read via
  `InventoryClient`), `InventoryClientFallbackFactory` returns `stock=0` on failure so
  reads stay up. Writes always evict cache **and** publish a `ProductEvent.upsert` /
  `ProductEvent.delete` via `ProductEventPublisher`.

#### inventory-service (`:8085`)
- **Role.** Sole owner of per‑product stock counts. Exposes decrement / increment /
  set operations.
- **Why critical.** Correctness‑critical writes route here — checkout reserves stock
  by calling `decrement`, which returns 409 on insufficient stock. The single writer
  keeps stock accounting authoritative.
- **Under the hood.** JPA on `inventory_db`. Split into `InventoryController` (public,
  gateway‑fronted) and `InventoryInternalController` (called by product‑service and
  order‑service via Feign for stock init / decrement / increment).

#### cart-service (`:8083`)
- **Role.** Per‑user shopping cart: add / update quantity / remove / clear.
- **Why critical.** Session‑bound state that order‑service reads at checkout. Ephemeral
  from the customer's perspective but strongly identity‑scoped.
- **Under the hood.** JPA on `cart_db`. `CartService` uses `ProductClient` (Feign) to
  fetch price/name for display. `CartInternalController` exposes cart lines to
  order‑service; `CartController` is the customer‑facing surface.

#### order-service (`:8084`)
- **Role.** Checkout orchestration and order history. Emits order lifecycle events.
- **Why critical.** The one place that reconciles *three* other services under an
  order write and must not leave stock reserved on failure.
- **Under the hood.** `OrderService.checkout()` implements a **naive saga**:
  1. Pull cart lines from cart‑service.
  2. For each line, fetch product (for name + snapshotted price), then `decrement`
     stock via inventory‑service. Track reservations.
  3. On any exception, **compensate** by `increment`‑ing every already‑reserved line
     (see `compensate(...)`).
  4. Persist the order with items snapshotting `productName` and `unitPrice` (so
     history is immune to catalog edits), then best‑effort clear the cart and
     publish `OrderEvent.placed` to Kafka.

  Cancellation runs the reverse: restock all lines, mark `CANCELLED`, publish
  `OrderEvent.cancelled`.

#### search-service (`:8087`)
- **Role.** Full‑text and faceted product search backed by Elasticsearch. A pure
  read model.
- **Why critical.** Decouples heavy search workloads from the OLTP catalog and
  enables fuzzy / typo‑tolerant queries the SQL catalog cannot serve.
- **Under the hood.** `ProductEventListener` (`@KafkaListener` on `product-events`)
  upserts / deletes `ProductDocument` in Elasticsearch. `CatalogBackfillRunner` runs
  once on startup, pulling the current catalog via `ProductCatalogClient` (Feign) so
  a cold index converges quickly. `SearchController` serves the public
  `GET /api/search/products`.

#### notification-service (`:8086`)
- **Role.** Reacts to order lifecycle events (welcome, order confirmation, cancel).
- **Why critical.** Demonstrates the async boundary. Failures here do **not** break
  the customer‑visible checkout path.
- **Under the hood.** Single `OrderEventListener` (`@KafkaListener` on `order-events`)
  logging "sent notification" — a stub in place of an SMTP/SMS integration. Consumer
  is expected to be idempotent (dedupe on `eventId`).

### 2.4 Shared kernel

#### `platform-common` (library, not a service)
- **Role.** Common vocabulary shared by every service. Deliberately tiny.
- **Under the hood.** Four packages:
  - `dto/PageResponse` — the pagination envelope used by every list endpoint.
  - `event/` — Kafka topic names, event DTOs (`OrderEvent`, `ProductEvent`), and
    event type enums. Wire contract.
  - `exception/` — `BusinessException` hierarchy + `GlobalExceptionHandler`
    (`@RestControllerAdvice`) + `ErrorResponse`. Every service uniformly maps
    domain errors to HTTP status codes.
  - `web/GatewayHeaders`, `web/Roles` — constants for the trusted identity headers
    and the two roles (`CUSTOMER`, `ADMIN`).

### 2.5 Data & messaging

- **PostgreSQL 16** — one physical instance, five logical databases (`user_db`,
  `product_db`, `inventory_db`, `cart_db`, `order_db`) created by
  `docker/postgres/init-databases.sql`. Each service owns its DB; there are **no
  cross‑service joins**.
- **Redis 7** — cache‑aside for product catalog reads; JSON‑serialised via a
  `RedisCacheConfig` on product‑service.
- **Apache Kafka 3.9 (KRaft, no ZooKeeper)** — two topics: `order-events` (keyed by
  order id) and `product-events` (keyed by product id).
- **Elasticsearch 8** — single `products` index.

### 2.6 Observability

- **Micrometer + Prometheus** — every service exposes `/actuator/prometheus`;
  Prometheus scrapes via `host.docker.internal` because services run as host JVMs.
- **Grafana** — pre‑provisioned "E‑Commerce Overview" dashboard from
  `docker/grafana/provisioning`.
- **Micrometer Tracing (Brave) + Zipkin** — 100 % sampling; trace/span ids injected
  into every log line for correlation.

---

## 3. Relationships and Data Flow

### 3.1 Communication styles

Two shapes only.

| Style | Transport | Where used | Failure model |
|---|---|---|---|
| **Sync RPC** | OpenFeign over HTTP/JSON, load‑balanced by service name via Eureka | Anywhere the caller needs an answer *now* (product↔inventory for live stock, cart↔product for display, order↔{cart, product, inventory} for checkout, search's cold backfill from product) | Wrapped by **Resilience4j** — retries, circuit breaker (sliding window 10, 50 % failure → open, half‑open after 10 s), 5 s time limiter. Fallbacks either degrade gracefully (product read → stock = 0) or fail fast (checkout, stock init) — the choice is deliberate per call site. |
| **Async event** | Apache Kafka, JSON payloads, keyed by aggregate id | Anywhere the producer should not wait or care whether the consumer is up (product write → search index; order write → notification) | At‑least‑once delivery. Consumers dedupe on `eventId`. Producer failures inside a transactional write path (e.g. order create) are best‑effort; the write already committed. |

There is no gRPC, no GraphQL, no service‑mesh sidecar — the resilience story lives in
the Feign wrappers and the Kafka client, not in an infrastructure layer.

### 3.2 Trust model

Requests carry a JWT. That JWT is validated **exactly once**, at the gateway. The
gateway rewrites the request with three trusted headers:

```
X-User-Id:    <numeric user id>
X-User-Email: <email>
X-User-Role:  CUSTOMER | ADMIN
```

Downstream services read these via `com.ecommerce.common.web.GatewayHeaders` and
**never** re‑parse the `Authorization` header. Anyone bypassing the gateway (hitting
`localhost:8082` directly, say) effectively acts unauthenticated — the gateway also
strips any client‑supplied identity headers, so spoofing across the trusted network
requires literally hitting the service ports themselves.

### 3.3 Lifecycle of a standard request

The load‑bearing example is **"a logged‑in customer checks out"**, because it
exercises every mechanism in the platform.

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant GW as API Gateway
    participant O as order-service
    participant Cart as cart-service
    participant P as product-service
    participant I as inventory-service
    participant K as Kafka
    participant N as notification-service
    participant S as search-service

    C->>GW: POST /api/orders/checkout<br/>Authorization: Bearer JWT
    activate GW
    GW->>GW: JwtAuthenticationFilter<br/>strip X-User-*, verify JWT
    GW->>GW: Route /api/orders/** → lb://order-service
    GW->>O: POST /api/orders/checkout<br/>X-User-Id, X-User-Email injected
    deactivate GW

    activate O
    O->>Cart: Feign GET /internal/carts/{uid}/lines
    Cart-->>O: [CartLine…]

    loop for each line (all inside checkout @Transactional)
        O->>P: Feign GET /api/products/{id}
        P-->>O: ProductDto (name, price)
        O->>I: Feign POST /internal/inventory/{id}/decrement
        alt sufficient stock
            I-->>O: 200 OK (stock reserved)
        else insufficient
            I-->>O: 409 BusinessException
            O->>I: compensate() — increment each reserved line
            O-->>GW: 409 error
            GW-->>C: 409 Conflict
        end
    end

    O->>O: persist Order + OrderItems<br/>(snapshot name & unitPrice)
    O->>Cart: Feign DELETE /internal/carts/{uid} (best-effort)
    O-)K: publish OrderEvent.placed (order-events)
    O-->>GW: 200 OrderResponse
    GW-->>C: 200 OrderResponse
    deactivate O

    par async fan-out
        K-)N: OrderEvent.placed
        N->>N: send notification (stub)
    and unrelated: any prior product edit
        Note over P,S: product write path also feeds<br/>product-events → search reindex
        K-)S: ProductEvent.upsert
        S->>S: index in Elasticsearch
    end

    Note over C,S: Every hop above emits a Zipkin span<br/>and increments Prometheus counters.
```

Key properties visible in this flow:

- **Single JWT verification** — steps 1‑3 happen once at the edge; every subsequent
  service call runs on trusted headers.
- **Compensating saga** — steps inside the loop can partially succeed; the `catch`
  block explicitly undoes prior reservations by `increment`‑ing them.
- **Post‑commit side effects are best‑effort** — cart clear and Kafka publish happen
  *after* the order is durably written. If the broker is down, the order still exists
  and the customer sees success.
- **Async fan‑out** — search and notification never sit on the critical path.

The other flows are simpler specialisations:

- **Login.** `POST /api/auth/login` is a public route; gateway forwards directly to
  user‑service which returns `{ accessToken }`.
- **Browse catalog.** `GET /api/products` is public. product‑service serves it out of
  Redis (`ProductCacheService`) plus a live inventory RPC per item — inventory down
  → items still return with `stock = 0`.
- **Search.** `GET /api/search/products` is public and only touches search‑service +
  Elasticsearch; the catalog OLTP path is not involved at read time.

---

## 4. Service‑Level Architectures

The diagrams below show the internal shape of each service — its HTTP surface, its
dependencies on other services, its data store, and its integration points.

### 4.1 API Gateway

```mermaid
flowchart LR
    IN([HTTP request<br/>Bearer JWT]) --> NETTY[Netty / WebFlux]
    NETTY --> FILT["JwtAuthenticationFilter<br/>(GlobalFilter, order = -1)"]

    FILT -->|strip X-User-*| STRIP[[Header sanitizer]]
    STRIP --> PUB{isPublic path?}
    PUB -- yes --> ROUTE[Routing]
    PUB -- no  --> VAL["JwtValidator<br/>HS256 + shared secret"]
    VAL -- valid --> INJECT[[Inject X-User-Id / Email / Role]]
    VAL -- invalid --> R401[[Write 401 JSON body]] --> OUT
    INJECT --> ROUTE

    ROUTE --> RC["RouteConfig<br/>path → lb://service"]
    RC --> LB[Spring Cloud LoadBalancer]
    LB --> EUREKA[(Eureka registry)]
    LB --> DOWN[Downstream service]
    DOWN --> OUT([HTTP response])

    subgraph config["Config source"]
        JWTP["JwtProperties<br/>app.security.jwt.*"]
    end
    JWTP -.-> VAL
```

### 4.2 user-service

```mermaid
flowchart LR
    IN([HTTP]) --> AC["AuthController<br/>POST /api/auth/register<br/>POST /api/auth/login"]
    IN --> UC["UserController<br/>GET /api/users/me"]

    AC --> AS[AuthService]
    UC --> AS

    AS --> BCRYPT[["BCryptPasswordEncoder<br/>(PasswordConfig)"]]
    AS --> JWT["JwtService<br/>signs HS256 tokens"]
    AS --> UR[UserRepository]

    UR --> PG[("PostgreSQL<br/>user_db · users")]

    subgraph shared["Shared config from Config Server"]
        S1[app.security.jwt.secret]
        S2[app.security.jwt.expiration-ms]
    end
    S1 -.-> JWT
    S2 -.-> JWT
```

### 4.3 product-service

```mermaid
flowchart LR
    IN([HTTP]) --> PC["ProductController<br/>GET/POST/PUT/DELETE /api/products"]
    PC --> PS[ProductService]

    PS --> PR[ProductRepository]
    PR --> PG[("PostgreSQL<br/>product_db · products")]

    PS -->|read: cache-aside| CS[ProductCacheService]
    CS --> REDIS[("Redis<br/>catalog:*")]
    CS --> PR

    PS -->|write: evict + publish| CS
    PS --> PEP[ProductEventPublisher]
    PEP --> KAFKA[[Kafka: product-events]]

    PS -->|live stock lookup| IC["InventoryClient<br/>Feign + Resilience4j"]
    IC -. failure .-> FB["InventoryClientFallbackFactory<br/>returns stock = 0"]
    IC --> INV[(inventory-service)]

    PS -->|initial stock on create| IC

    subgraph seed["Bootstrap"]
        DS["DataSeeder<br/>7 demo products"]
    end
    DS -.-> PS
```

### 4.4 inventory-service

```mermaid
flowchart LR
    IN([HTTP]) --> IC1["InventoryController<br/>GET /api/inventory/{id}<br/>PUT /api/inventory/{id}"]
    IN --> IC2["InventoryInternalController<br/>POST /internal/…/decrement<br/>POST /internal/…/increment<br/>POST /internal/…/init"]

    IC1 --> IS[InventoryService]
    IC2 --> IS

    IS --> IR[InventoryRepository]
    IR --> PG[("PostgreSQL<br/>inventory_db · stock")]

    IS -. throws 409 BusinessException on insufficient stock .- CALLER([caller: product / order])

    subgraph seed["Bootstrap"]
        DS["DataSeeder<br/>stock rows for demo products"]
    end
    DS -.-> IS
```

### 4.5 cart-service

```mermaid
flowchart LR
    IN([HTTP<br/>X-User-Id required]) --> CC["CartController<br/>GET /api/cart<br/>POST /api/cart/items<br/>PUT /api/cart/items/{id}<br/>DELETE /api/cart/items/{id}<br/>DELETE /api/cart"]
    IN --> CI["CartInternalController<br/>GET /internal/carts/{uid}/lines<br/>DELETE /internal/carts/{uid}"]

    CC --> CS[CartService]
    CI --> CS

    CS --> CR[CartRepository]
    CR --> PG[("PostgreSQL<br/>cart_db · carts, cart_items")]

    CS -->|fetch price / name for display| PClient["ProductClient<br/>Feign + Resilience4j"]
    PClient --> PROD[(product-service)]
```

### 4.6 order-service

```mermaid
flowchart LR
    IN([HTTP<br/>X-User-Id required]) --> OC["OrderController<br/>POST /api/orders/checkout<br/>GET /api/orders<br/>GET /api/orders/{id}<br/>POST /api/orders/{id}/cancel"]
    OC --> OS["OrderService<br/>@Transactional saga"]

    OS --> OR[OrderRepository]
    OR --> PG[("PostgreSQL<br/>order_db · orders, order_items<br/>(snapshotted name + price)")]

    OS -->|1. read cart lines| CC["CartClient<br/>Feign"]
    CC --> CART[(cart-service)]

    OS -->|2. fetch product| PClient["ProductClient<br/>Feign + CB"]
    PClient --> PROD[(product-service)]

    OS -->|3. decrement stock| IClient["InventoryClient<br/>Feign + CB"]
    IClient --> INV[(inventory-service)]

    OS -. on failure .-> COMP["compensate()<br/>increment each reserved line"]
    COMP --> IClient

    OS -->|4. best-effort clear cart| CC
    OS -->|5. publish event| OEP[OrderEventPublisher]
    OEP --> KAFKA[[Kafka: order-events]]
```

### 4.7 search-service

```mermaid
flowchart LR
    IN([HTTP<br/>public GET]) --> SC["SearchController<br/>GET /api/search/products"]
    SC --> SS[SearchService]

    SS --> PSR[ProductSearchRepository]
    PSR --> ES[("Elasticsearch 8<br/>products index<br/>ProductDocument")]

    KAFKA[[Kafka: product-events]] --> PEL["ProductEventListener<br/>@KafkaListener"]
    PEL -->|UPSERT → index| SS
    PEL -->|DELETE → remove| SS

    subgraph boot["Cold-start backfill"]
        CBR["CatalogBackfillRunner<br/>runs once on startup"]
        PCC["ProductCatalogClient<br/>Feign"]
    end
    CBR --> PCC --> PROD[(product-service)]
    CBR --> SS
```

### 4.8 notification-service

```mermaid
flowchart LR
    KAFKA[[Kafka: order-events]] --> OEL["OrderEventListener<br/>@KafkaListener<br/>groupId = notification-service"]
    OEL --> DEDUPE{"dedupe on eventId<br/>at-least-once → idempotent"}
    DEDUPE --> DISPATCH["Dispatcher (stub)<br/>logs 'sent notification'"]
    DISPATCH -. future .- EMAIL[[SMTP / SES]]
    DISPATCH -. future .- SMS[[SMS gateway]]

    subgraph note[" "]
        NN["No HTTP surface.<br/>No database.<br/>Failures do not affect checkout."]
    end
```

### 4.9 config-server & discovery-server

```mermaid
flowchart LR
    subgraph CFG["Config Server (:8888)"]
        CFGAPP[ConfigServerApplication]
        NATIVE["Native profile<br/>reads config-repo/"]
        CFGAPP --> NATIVE
    end
    REPO[("config-repo/<br/>application.yml<br/>service.yml × 7")] --> NATIVE

    subgraph EUR["Discovery Server (:8761)"]
        EAPP[EurekaServerApplication]
        REG[[Eureka registry<br/>heartbeats every 30s]]
        EAPP --> REG
    end

    SVC[[Business service on startup]]
    SVC -->|1. bootstrap: spring.config.import| CFGAPP
    SVC -->|2. register: eureka.client.service-url| REG
    SVC -->|3. heartbeat| REG

    CLIENT[[Feign client or Gateway route<br/>lb://name]]
    CLIENT -->|lookup| REG
```

---

## Appendix — where things live

| Concern | File(s) |
|---|---|
| Gateway JWT filter | `api-gateway/src/main/java/com/ecommerce/gateway/security/JwtAuthenticationFilter.java` |
| Gateway routes | `api-gateway/src/main/java/com/ecommerce/gateway/config/RouteConfig.java` |
| JWT issuing | `user-service/src/main/java/com/ecommerce/userservice/security/JwtService.java` |
| Checkout saga | `order-service/src/main/java/com/ecommerce/orderservice/order/OrderService.java` |
| Product cache + event publish | `product-service/src/main/java/com/ecommerce/productservice/product/ProductService.java` |
| Resilience defaults | `config-repo/application.yml` (§ `resilience4j`) |
| Kafka topic constants | `platform-common/src/main/java/com/ecommerce/common/event/KafkaTopics.java` |
| Search index projection | `search-service/src/main/java/com/ecommerce/searchservice/event/ProductEventListener.java` |
| Local orchestration | `scripts/run-local.sh`, `scripts/stop-local.sh` |
| Infra compose | `docker-compose.infra.yml` (profiles: `redis`, `kafka`, `search`, `observability`) |
