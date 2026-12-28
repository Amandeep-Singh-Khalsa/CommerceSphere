# E‑Commerce Microservices Platform

> A production‑style, event‑driven e‑commerce backend built with **Spring Boot** and **Spring Cloud** — featuring an API gateway, service discovery, centralized configuration, JWT security, Redis caching, Kafka messaging, Elasticsearch search, and full observability (Prometheus, Grafana, Zipkin) with Resilience4j fault tolerance.

<p>
  <img alt="Java" src="https://img.shields.io/badge/Java-21-orange">
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring%20Boot-3.5-brightgreen">
  <img alt="Spring Cloud" src="https://img.shields.io/badge/Spring%20Cloud-2025.0-blue">
  <img alt="Build" src="https://img.shields.io/badge/build-Maven-red">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-lightgrey">
  <a href="https://github.com/Subramanyabengaluru/e-commerce-microservices/actions/workflows/ci.yml">
    <img alt="CI" src="https://github.com/Subramanyabengaluru/e-commerce-microservices/actions/workflows/ci.yml/badge.svg">
  </a>
  <a href="https://github.com/Subramanyabengaluru/e-commerce-microservices/actions/workflows/publish.yml">
    <img alt="Publish Frontend Image" src="https://github.com/Subramanyabengaluru/e-commerce-microservices/actions/workflows/publish.yml/badge.svg">
  </a>
</p>

---

## Table of contents

- [Overview](#overview)
- [Key features](#key-features)
- [System architecture](#system-architecture)
- [Tech stack](#tech-stack)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Observability](#observability)
- [Resilience](#resilience)
- [Testing](#testing)
- [Roadmap](#roadmap)
- [Design highlights](#design-highlights)
- [License](#license)

---

## Overview

This platform implements a complete online‑store backend as a set of independently
deployable microservices. All client traffic enters through a single **API Gateway**,
which validates JWTs and routes requests to downstream services discovered via
**Eureka**. Services communicate synchronously over **OpenFeign** (wrapped with
circuit breakers) and asynchronously over **Kafka** for event‑driven workflows such as
search indexing and order notifications.

The project was built incrementally in seven phases — from a monolith MVP to a fully
observable, resilient microservices system — so each technology is introduced to solve
a concrete problem. The original `monolith/` module is retained as a reference.

---

## Key features

- **API Gateway** — single entry point, JWT validation, header‑based identity propagation, centralized routing.
- **Service discovery & config** — Netflix Eureka registry + Spring Cloud Config Server.
- **Security** — stateless JWT auth, role‑based authorization (CUSTOMER / ADMIN).
- **Catalog & inventory** — product CRUD with live stock lookups.
- **Cart & checkout** — per‑user carts and transactional checkout that decrements stock and clears the cart.
- **Caching** — Redis‑backed product catalog cache.
- **Async events** — Kafka `order-events` (notifications) and `product-events` (search indexing).
- **Search** — Elasticsearch full‑text + faceted product search, kept in sync via CQRS‑style event projection.
- **Resilience** — Resilience4j circuit breakers, retries, time limiters, and graceful fallbacks.
- **Observability** — Micrometer/Prometheus metrics, Grafana dashboards, and Zipkin distributed tracing.

---

## System architecture

```mermaid
flowchart TB
    client([Client / Browser])

    subgraph edge[Edge]
      GW[API Gateway :8080]
    end

    subgraph platform[Platform services]
      CFG[Config Server :8888]
      EUREKA[Discovery Server :8761]
    end

    subgraph business[Business services]
      USER[user-service :8081]
      PROD[product-service :8082]
      CART[cart-service :8083]
      ORDER[order-service :8084]
      INV[inventory-service :8085]
      NOTIF[notification-service :8086]
      SEARCH[search-service :8087]
    end

    subgraph infra[Infrastructure]
      PG[(PostgreSQL)]
      REDIS[(Redis)]
      KAFKA[(Kafka)]
      ES[(Elasticsearch)]
    end

    client -->|HTTPS + JWT| GW
    GW --> USER & PROD & CART & ORDER & SEARCH

    PROD -->|Feign| INV
    CART -->|Feign| PROD
    ORDER -->|Feign| CART & PROD & INV

    PROD -. product-events .-> KAFKA
    KAFKA -. product-events .-> SEARCH
    ORDER -. order-events .-> KAFKA
    KAFKA -. order-events .-> NOTIF

    USER & PROD & CART & ORDER & INV --- PG
    PROD --- REDIS
    CART --- REDIS
    SEARCH --- ES

    business -. register/discover .-> EUREKA
    business -. fetch config .-> CFG
```

**Request path:** client → gateway (JWT check → inject `X-User-*` headers) → business
service → (Feign to peers / Kafka to consumers). Every hop is traced end‑to‑end and
exported to Zipkin; every service exposes Prometheus metrics.

### Service & port map

| Service | Port | Responsibility |
|---|---|---|
| api-gateway | 8080 | Entry point, JWT validation, routing |
| user-service | 8081 | Registration, login, JWT issuing |
| product-service | 8082 | Product catalog; publishes `product-events` |
| cart-service | 8083 | Per‑user shopping cart |
| order-service | 8084 | Checkout, order history; publishes `order-events` |
| inventory-service | 8085 | Stock levels |
| notification-service | 8086 | Consumes `order-events` |
| search-service | 8087 | Elasticsearch product search |
| config-server | 8888 | Centralized configuration |
| discovery-server | 8761 | Eureka service registry |

---

## Tech stack

| Concern | Technology |
|---|---|
| Language | Java 21 |
| Framework | Spring Boot 3.5, Spring Cloud 2025.0 |
| Gateway | Spring Cloud Gateway (WebFlux) |
| Discovery / Config | Netflix Eureka, Spring Cloud Config |
| Sync comms | OpenFeign + Spring Cloud LoadBalancer |
| Resilience | Resilience4j (circuit breaker, retry, time limiter) |
| Security | Spring Security + JWT (jjwt) |
| Persistence | PostgreSQL 16, Spring Data JPA |
| Caching | Redis 7 |
| Messaging | Apache Kafka (KRaft) |
| Search | Elasticsearch 8 |
| Metrics | Micrometer + Prometheus + Grafana |
| Tracing | Micrometer Tracing (Brave) + Zipkin |
| API docs | springdoc-openapi (Swagger UI) |
| Build | Maven multi‑module + wrapper |
| Tests | JUnit 5, Mockito, MockMvc, H2 |

---

## Repository structure

```
e-commerce/
├── pom.xml                      # Parent / dependency management
├── docker-compose.infra.yml     # Postgres, Redis, Kafka, ES, observability (profiles)
├── config-repo/                 # Externalized config served by config-server
├── docker/                      # Prometheus & Grafana provisioning
├── scripts/                     # run-local.sh / stop-local.sh
├── platform-common/             # Shared DTOs, events, gateway headers, observability deps
├── config-server/               # Spring Cloud Config Server
├── discovery-server/            # Eureka registry
├── api-gateway/                 # Edge gateway + JWT filter
├── user-service/                # Auth & users
├── product-service/             # Catalog (+ Redis cache, product events)
├── inventory-service/           # Stock
├── cart-service/                # Cart
├── order-service/               # Checkout & orders (order events)
├── notification-service/        # Kafka consumer
├── search-service/              # Elasticsearch projection & search API
└── monolith/                    # Original Phase‑1 monolith (reference)
```

---

## Getting started

### Prerequisites

- **JDK 21** (e.g. `/usr/lib/jvm/temurin-21-jdk-amd64`)
- **Docker** + Docker Compose

The Maven wrapper (`./mvnw`) downloads Maven automatically — no global install needed.

---

## Run it locally

**1. Start infrastructure** (core + async + search + observability):

```bash
docker compose -f docker-compose.infra.yml \
  --profile redis --profile kafka --profile search --profile observability up -d
```

**2. Build all modules:**

```bash
export JAVA_HOME=/usr/lib/jvm/temurin-21-jdk-amd64
./mvnw -q -DskipTests package
```

**3. Start every service** (dependency‑ordered, health‑gated):

```bash
./scripts/run-local.sh      # start
./scripts/stop-local.sh     # stop
```

The API is now available through the gateway at **http://localhost:8080**.

On first boot a seeded **admin** account and a small demo catalog (product ids 1–7)
are created:

| Field | Value |
|---|---|
| email | `admin@ecommerce.local` |
| password | `Admin@12345` |

> After a service restarts, the gateway’s load‑balanced route may take ~15–30s to
> refresh via Eureka.

---

## Configuration

Runtime configuration is externalized to the `config-repo/` folder and served by the
**Config Server** (`:8888`): a shared `application.yml` plus a per‑service
`<service>.yml`. Business services import it via
`spring.config.import: configserver:http://localhost:8888`. Environment‑specific values
(datasource URLs, broker addresses, Zipkin endpoint) are overridable via environment
variables.

---

## API reference

All requests go through the gateway at `http://localhost:8080`. Public endpoints need no
token; everything else requires an `Authorization: Bearer <JWT>` header.

| Method & path | Auth | Description |
|---|---|---|
| `POST /api/auth/register` | public | Register a customer, returns JWT |
| `POST /api/auth/login` | public | Login, returns JWT (`accessToken`) |
| `GET  /api/products` | public | List / filter (paginated) |
| `GET  /api/products/{id}` | public | Product detail (with live stock) |
| `POST /api/products` | ADMIN | Create product (+ initial stock) |
| `PUT  /api/products/{id}` | ADMIN | Update product |
| `DELETE /api/products/{id}` | ADMIN | Delete product |
| `GET  /api/search/products` | public | Full‑text + faceted search |
| `GET  /api/inventory/{productId}` | auth | Current stock |
| `PUT  /api/inventory/{productId}` | ADMIN | Adjust stock |
| `GET  /api/cart` | auth | View cart |
| `POST /api/cart/items` | auth | Add item |
| `PUT  /api/cart/items/{id}` | auth | Set quantity (0 removes) |
| `DELETE /api/cart/items/{id}` | auth | Remove item |
| `DELETE /api/cart` | auth | Empty cart |
| `POST /api/orders/checkout` | auth | Place order (decrements stock) |
| `GET  /api/orders` | auth | Order history |
| `GET  /api/orders/{id}` | auth | Order detail |
| `POST /api/orders/{id}/cancel` | auth | Cancel & restock |

Interactive OpenAPI docs are available per service at `/swagger-ui.html`
(e.g. http://localhost:8082/swagger-ui.html). A full, example‑driven usage guide lives
in [`APPLICATION_GUIDE.md`](APPLICATION_GUIDE.md).

### Quick smoke test

```bash
BASE=http://localhost:8080

CUST=$(curl -s -X POST $BASE/api/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"jane@example.com","password":"Passw0rd!","name":"Jane"}' \
  | python3 -c "import sys,json;print(json.load(sys.stdin)['accessToken'])")

curl -s -X POST $BASE/api/cart/items -H "Authorization: Bearer $CUST" \
  -H 'Content-Type: application/json' -d '{"productId":1,"quantity":2}'
curl -s -X POST $BASE/api/orders/checkout -H "Authorization: Bearer $CUST"
```

---

## Observability

Start the `observability` profile, then open:

| Tool | URL | Notes |
|---|---|---|
| Prometheus | http://localhost:9090 | Scrapes all services at `/actuator/prometheus` |
| Grafana | http://localhost:3000 | `admin` / `admin`; pre‑provisioned overview dashboard |
| Zipkin | http://localhost:9411 | Distributed traces across gateway → services → Feign |

Tracing uses 100% sampling and injects trace/span ids into logs for correlation.

---

## Resilience

Inter‑service Feign calls are wrapped with **Resilience4j**:

- **Retries** for transient transport failures.
- **Circuit breakers** that open under sustained failure (exported as
  `resilience4j_circuitbreaker_*` metrics).
- **Graceful degradation** — e.g. if inventory‑service is down, product reads still
  succeed and report stock as `0` rather than failing. Correctness‑critical paths
  (checkout, stock initialization) fail fast instead of masking errors.

---

## Testing

```bash
export JAVA_HOME=/usr/lib/jvm/temurin-21-jdk-amd64
./mvnw test
```

Unit tests (JWT, inventory, checkout logic via Mockito) plus integration tests
(full‑context golden flow and security rules on in‑memory H2 — no Docker required).

---

## Roadmap

| Phase | Focus | Status |
|-------|-------|--------|
| 0 | Setup, scaffolding, infra compose | ✅ done |
| 1 | Monolith MVP | ✅ done |
| 2 | Split into microservices (Eureka, Gateway, Config) | ✅ done |
| 3 | Redis — product cache | ✅ done |
| 4 | Kafka — async order/product events | ✅ done |
| 5 | Elasticsearch — product search | ✅ done |
| 6 | Resilience4j + Prometheus/Grafana + Zipkin | ✅ done |
| 7 | Dockerize all, CI/CD, load test, deploy | ⬜ planned |

---

## Design highlights

- **Single entry point** — the gateway authenticates once and propagates identity via
  trusted `X-User-*` headers, keeping downstream services stateless.
- **DTO boundary** — controllers never expose JPA entities; requests/responses are
  validated records.
- **Event‑driven CQRS** — the search index is a read model kept in sync by consuming
  `product-events`, decoupling search from the catalog’s write path.
- **Atomic checkout** — a single transaction decrements stock, records the order, and
  emits an event; any out‑of‑stock item rolls everything back.
- **Snapshotting** — order items store name and unit price at purchase time, so history
  is immune to later catalog edits.
- **Fault isolation** — circuit breakers and fallbacks prevent a single failing
  dependency from cascading across the platform.

---

## License

Released under the MIT License. See [`LICENSE`](LICENSE) for details.
