# Redis — Tutor Guide

A plain-English walkthrough of **what Redis is**, **why we use it in this project**, **how it is wired in**, and **what commands to run to see it working**.

---

## Part 1 — What is Redis? (In simple words)

Redis is a **very fast in-memory key–value store**.

Break that down:

- **Key–value store** — you put a value in under a name (a "key"), and later you fetch it back by that name. Like a giant labelled locker room:
  ```
  key = "student:42"    →   value = "Jane, age 20"
  key = "product:7"     →   value = "MacBook, ₹1,99,000"
  ```
- **In-memory** — it keeps everything in RAM, not on disk. RAM is roughly **100,000× faster** than a database read from disk. That's why Redis can answer a lookup in a fraction of a millisecond.
- **Very fast** — a normal Postgres query might take 5–50 milliseconds. A Redis lookup usually takes under 1 millisecond.

**The trade-off:** RAM is limited and expensive, so Redis is for the *hot* data — the small subset that gets read again and again — not for everything.

### What people use Redis for
1. **Caching** — remember the answer to a slow question so we don't have to ask again. *(This is what we use it for in this project.)*
2. **Session storage** — remember who is logged in.
3. **Rate limiting** — "no more than 100 requests per minute from this IP".
4. **Message queues / pub-sub** — a lightweight way for services to shout at each other.
5. **Real-time leaderboards, counters, and locks.**

---

## Part 2 — Key Redis terminology

| Term | What it means in simple words |
|---|---|
| **Key** | The label. Usually a string like `products::7`. |
| **Value** | The thing stored under the label. Can be a string, a JSON blob, a list, a set, a hash (a mini-object), etc. |
| **TTL (Time To Live)** | An expiry timer on a key. "Delete this after 30 minutes." Redis removes the key automatically when the timer runs out. |
| **Eviction** | Deleting entries. Either because the TTL expired, or because RAM is full and Redis has to make space, or because the app explicitly removed it. |
| **Cache hit** | The value was already in Redis — we didn't have to touch the database. |
| **Cache miss** | The value was not in Redis — we had to go to the database, and (usually) put the answer into Redis for next time. |
| **Cache-aside** | The pattern where the *application code* is in charge of checking the cache, filling it on a miss, and clearing it on a write. This is what Spring's `@Cacheable` / `@CacheEvict` does under the hood. |
| **Serialization** | Turning a Java object into bytes that can be stored. In this project we use JSON so cached objects are human-readable when you peek inside Redis. |
| **Persistence (AOF / RDB)** | How Redis writes its data to disk so nothing is lost on restart. AOF = "append-only file" (append every write to a log). We use AOF in this project. |
| **Database (DB) index** | Redis has 16 numbered "databases" (0 through 15). By default everything lives in DB 0. |

---

## Part 3 — Important Redis commands you should know

You run these inside `redis-cli`. Try them out — they are safe to explore.

### Basic string keys
```bash
SET name "Jane"                    # store a value
GET name                           # fetch it back  →  "Jane"
DEL name                           # delete the key
EXISTS name                        # 1 if present, 0 if not
```

### TTL (expiry)
```bash
SET otp "482913" EX 60             # set with 60-second expiry
TTL otp                            # seconds remaining
EXPIRE otp 120                     # change the timer to 120 seconds
PERSIST otp                        # remove the timer (never expires)
```

### Counters
```bash
INCR page:views                    # increases by 1 (creates it if missing)
INCRBY page:views 5                # increase by 5
DECR page:views                    # decrease by 1
```

### Looking at what's stored
```bash
KEYS *                             # list all keys  (⚠️ slow, don't use in prod)
SCAN 0                             # safer, paginated version of KEYS
DBSIZE                             # count of keys in the current DB
TYPE products::7                   # what kind of value is stored?
```

### Hashes (mini objects)
```bash
HSET user:42 name "Jane" age 20
HGET user:42 name                  # →  "Jane"
HGETALL user:42                    # →  all fields
```

### Lists (like queues)
```bash
LPUSH tasks "email-1"              # push to the left
RPUSH tasks "email-2"              # push to the right
LRANGE tasks 0 -1                  # show everything
LPOP  tasks                        # remove from the left
```

### Sets (unique items)
```bash
SADD tags "laptop"
SADD tags "apple"
SMEMBERS tags                      # →  {laptop, apple}
SISMEMBER tags "laptop"            # →  1
```

### Housekeeping / diagnostics
```bash
PING                               # →  PONG  (is the server alive?)
INFO                               # a giant health & stats report
INFO memory                        # just the memory section
CLIENT LIST                        # who is connected right now
MONITOR                            # (⚠️) live-stream every command hitting Redis
FLUSHDB                            # (⚠️) delete everything in the current DB
FLUSHALL                           # (☠️) delete everything in all DBs
```

The commands prefixed with ⚠️ / ☠️ are safe on your laptop but dangerous in production. Don't run `FLUSHALL` on a real system.

---

## Part 4 — How Redis is used in **this** project

In this e-commerce project, Redis is used **only for caching**, and only by **two services**:

| Service | Cache name | What's cached | Why |
|---|---|---|---|
| **product-service** | `products` | Catalog fields of a product (name, description, brand, category, price) keyed by product id | Product details are read thousands of times more often than they change. Skipping Postgres on repeat reads makes the whole site snappier. |
| **inventory-service** | `stock` | The current stock (`StockResponse`) keyed by product id | Stock is checked constantly (every product detail page, every cart view). |

Nothing else uses Redis. The cart, the orders, the users, the JWTs — none of those touch Redis. This is a deliberate scope-limiting choice: cache only where it clearly helps.

### The pattern: cache-aside with automatic invalidation

Both services follow the same **cache-aside** pattern:

```
Read request →  ┌─────────────────┐
                │  Redis          │  ← if HIT, return immediately
                └─────────────────┘
                        ↓ (miss)
                ┌─────────────────┐
                │  PostgreSQL     │  ← if MISS, ask the database
                └─────────────────┘
                        ↓
                store the answer in Redis, then return it


Write request →  1. write to PostgreSQL
                 2. delete the Redis entry ("invalidate")
                 3. (in product-service) also publish a Kafka event
                    so search-service can update its index
```

The next read after a write is a miss, so Redis is refreshed from the up-to-date database. This keeps Postgres and Redis in sync without any complicated locking.

### The Java code that does the work

Spring's `@Cacheable` and `@CacheEvict` annotations do everything. You don't write any Redis commands by hand.

**product-service** — `ProductCacheService.java`:
```java
@Cacheable(cacheNames = "products", key = "#id")
public ProductResponse getCatalog(Long id) { ... }   // populate on miss

@CacheEvict(cacheNames = "products", key = "#id")
public void evict(Long id) { }                       // clear on write
```

**inventory-service** — `InventoryService.java`:
```java
@Cacheable(cacheNames = "stock", key = "#productId")
public StockResponse getStock(Long productId) { ... }

@CacheEvict(cacheNames = "stock", key = "#productId")
public StockResponse setStock(Long productId, int quantity) { ... }
// Same @CacheEvict on initStock, decrement, increment, delete.
```

### Configuration — where each cache is set up

Both services register a `RedisCacheConfiguration` bean (`config/RedisCacheConfig.java`) that:

- **Enables caching** with `@EnableCaching`.
- **Sets a TTL** (safety net in case an eviction is missed):
  - `products` cache: **30 minutes** (catalog changes slowly)
  - `stock` cache: **5 minutes** (stock changes faster)
- **Uses JSON serialization** (`GenericJackson2JsonRedisSerializer`) so when you peek at the value in Redis, you see readable JSON instead of Java's binary format.
- **Refuses to cache null values** so a missing product doesn't create a "nothing here" entry.

The connection info comes from the config server (`config-repo/product-service.yml` and `inventory-service.yml`):
```yaml
spring:
  data:
    redis:
      host: ${REDIS_HOST:localhost}
      port: ${REDIS_PORT:6379}
  cache:
    type: redis
```

### Where Redis actually runs

In `docker-compose.infra.yml`:
```yaml
redis:
  image: redis:7-alpine
  container_name: ecommerce-redis
  profiles: ["redis"]         # only starts when --profile redis is passed
  ports: ["6379:6379"]
  command: ["redis-server", "--appendonly", "yes"]   # AOF persistence ON
  volumes: [ redis-data:/data ]
```

Start it with:
```bash
docker compose -f docker-compose.infra.yml --profile redis up -d
```

### A subtle but important design choice

In product-service, **the cache only stores catalog data — not stock**. Look at `ProductService.getById(id)`:

```java
return productCacheService.getCatalog(id)          // cached
        .withStock(currentStock(id));              // always live
```

Even if the cached copy of the product is 29 minutes old, the stock number attached to it is always fetched fresh from inventory-service. This way, cache staleness never leads to a customer buying an item that just went out of stock.

---

## Part 5 — How to **verify** Redis is working in this project

Here is a full recipe you can follow on your laptop. It assumes the infra is running and the services are up (`./scripts/run-local.sh`).

### 1. Confirm Redis itself is alive
```bash
docker ps --filter name=ecommerce-redis
docker exec -it ecommerce-redis redis-cli PING
# expected: PONG
```

### 2. Open an interactive Redis shell
```bash
docker exec -it ecommerce-redis redis-cli
```
From here you can run any Redis command from Part 3.

### 3. See how many keys are in Redis before doing anything
```bash
127.0.0.1:6379> DBSIZE
(integer) 0                # empty when nothing has been cached yet
127.0.0.1:6379> KEYS *
(empty list or set)
```

### 4. Trigger a cache **miss** → **hit** on product-service
Open a second terminal and hit the product detail endpoint twice:
```bash
curl -s http://localhost:8080/api/products/1 > /dev/null   # first call: MISS, fills cache
curl -s http://localhost:8080/api/products/1 > /dev/null   # second call: HIT, no DB touch
```
Now peek back in `redis-cli`:
```bash
127.0.0.1:6379> KEYS products*
1) "products::1"

127.0.0.1:6379> GET "products::1"
"{\"@class\":\"...ProductResponse\", \"id\":1, \"name\":\"MacBook Pro 14\\\"\", ...}"

127.0.0.1:6379> TTL "products::1"
(integer) 1793             # ~30 minutes left, counting down
```
You just watched a real cache entry appear.

### 5. Trigger a cache **eviction** with an admin write
Get an admin token first (from `APPLICATION_GUIDE.md`), then update the product:
```bash
TOKEN=<your-admin-jwt>
curl -X PUT http://localhost:8080/api/products/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"MacBook Pro 14\"","description":"Updated","category":"Laptops","brand":"Apple","price":199900,"initialStock":25}'
```
Back in `redis-cli`:
```bash
127.0.0.1:6379> GET "products::1"
(nil)                      # gone — @CacheEvict removed it
```
The next `GET /api/products/1` will be a fresh miss, fill the cache again with the new data.

### 6. Do the same for inventory-service
```bash
curl -s http://localhost:8080/api/inventory/1 -H "Authorization: Bearer $TOKEN" > /dev/null
```
```bash
127.0.0.1:6379> KEYS stock*
1) "stock::1"
127.0.0.1:6379> GET "stock::1"
"{\"@class\":\"...StockResponse\", \"productId\":1, \"quantity\":25, \"inStock\":true}"
```
Now cause an eviction by decrementing (a checkout does this indirectly, or you can call the internal endpoint directly for testing):
```bash
curl -X POST http://localhost:8085/internal/inventory/1/decrement \
  -H "Content-Type: application/json" -d '{"amount":1}'
```
```bash
127.0.0.1:6379> GET "stock::1"
(nil)
```

### 7. Watch cache traffic in real time (educational!)
```bash
docker exec -it ecommerce-redis redis-cli MONITOR
```
Leave that running, then hit the API from another terminal. You will see every `GET`, `SET`, and `DEL` fly past. Press `Ctrl+C` to stop.

> ⚠️ `MONITOR` slows Redis down. Only use it in dev/learning environments.

### 8. Prove the cache actually saves time
Time two consecutive reads:
```bash
time curl -s http://localhost:8080/api/products/1 > /dev/null    # miss (~30–80ms)
time curl -s http://localhost:8080/api/products/1 > /dev/null    # hit  (~5–15ms)
```
The second one is noticeably faster. That's the whole point of Redis.

### 9. Inspect Redis memory & stats
```bash
docker exec -it ecommerce-redis redis-cli INFO memory | head -20
docker exec -it ecommerce-redis redis-cli INFO stats | grep -E "keyspace_hits|keyspace_misses"
```
`keyspace_hits` should keep going up as the app runs — that's every cache hit you saved.

### 10. Reset the cache (useful during development)
```bash
docker exec -it ecommerce-redis redis-cli FLUSHDB
```
Everything is dropped, and the next request to each service will be a miss again.

---

## Part 6 — Cheat sheet

| I want to… | Do this |
|---|---|
| Check Redis is running | `docker exec ecommerce-redis redis-cli PING` |
| Open a Redis shell | `docker exec -it ecommerce-redis redis-cli` |
| List cache keys | `KEYS products*` or `KEYS stock*` |
| Read a cached value | `GET products::1` |
| See its remaining TTL | `TTL products::1` |
| See every command in real time | `MONITOR` |
| Count entries | `DBSIZE` |
| Wipe the cache | `FLUSHDB` |
| Turn Redis on | `docker compose -f docker-compose.infra.yml --profile redis up -d` |
| Turn Redis off | `docker compose -f docker-compose.infra.yml stop redis` |

---

## Part 7 — Common mistakes and how to spot them

1. **Redis isn't running.** Symptom: services start up fine, but every product read hits Postgres. Fix: `docker ps | grep redis`, and start the profile if missing.
2. **You updated a product but the cache still shows the old data.** This should not happen (we use `@CacheEvict`), but if the write went straight to the database and skipped the service, the cache would be stale. Fix: don't bypass the service layer, or manually `DEL products::<id>`.
3. **Serialization errors.** If you change a DTO's structure while old JSON is still cached, deserialization may fail. Fix: `FLUSHDB` after schema changes.
4. **`KEYS *` is slow.** On a big Redis, it locks the server. Use `SCAN 0` instead.
5. **Stale reads across replicas.** Not applicable to this project — we run a single Redis instance. Just keep it in mind for the future.

---

## In one sentence
> **In this project, Redis is a small, fast cache sitting in front of Postgres for the two "read-hot" services (products and stock), where every write invalidates the cached key so the next read reloads fresh data.**
