# Elasticsearch — Tutor Guide

A plain-English walkthrough of **what Elasticsearch is**, **why it exists**, **the words you must know**, **how CRUD works with it**, **how to run and inspect it locally**, and finally **how this project uses it and how you verify it**.

---

## Part 1 — What is Elasticsearch? (In simple words)

Elasticsearch (often just "ES") is a **search engine that also acts as a database**. It is built to answer questions like:

- "Find every product with the word **macbok** in it" (yes, with the typo — Elasticsearch handles fuzzy spelling).
- "Autocomplete this word as the user types."
- "Show me all Apple laptops between ₹1,00,000 and ₹2,50,000, sorted by how well they match."
- "Which log lines from the last 5 minutes contain the word *ERROR*?"

A normal SQL database can *technically* do some of this (`LIKE '%macbook%'`), but it will be slow, it will not tolerate typos, and it cannot rank results by relevance. Elasticsearch is *purpose-built* for text search over huge amounts of data — it can search millions of documents in milliseconds.

### Where it comes from
Elasticsearch is built on top of a library called **Apache Lucene** (the actual search engine internals). Elasticsearch wraps Lucene, adds a JSON HTTP API, makes it distributed (clustered), and adds nice things like security and monitoring.

### What people typically use it for
1. **Product / catalog search** (this project's use case)
2. **Log analytics** — the famous "ELK stack" (Elasticsearch + Logstash + Kibana)
3. **Application performance monitoring**
4. **Autocomplete / suggestions**
5. **Any kind of "find things that look like this" question**

---

## Part 2 — Why does it exist? What's wrong with just using SQL?

Imagine you have a `products` table with 1 million rows and this query:
```sql
SELECT * FROM products WHERE description LIKE '%wireless mouse%';
```
Postgres has to scan every row and check for the substring. On a small table it's fine; on a big table it's painful. And it will **not** find `"mouse, wireless"` or `"cordless mice"` or a misspelling like `"wirless"`.

Elasticsearch works differently. Before the search even happens, it builds an **inverted index**:

```
Text stored:  "Wireless Mouse for Mac"

Inverted index built:
    wireless  →  [document 5, document 42, document 118]
    mouse     →  [document 5, document 42, document 200]
    for       →  [document 5, document 7]
    mac       →  [document 5, document 118]
```

Now when someone searches for `"mouse"`, Elasticsearch does not scan documents — it just **looks up the word** in the index and instantly gets a list of matching documents. This is the same trick a book's index at the back uses.

**Extras Elasticsearch adds on top of that idea:**
- Words are lowercased and reduced to stems (`running` → `run`).
- Common words (`the`, `a`, `and`) can be ignored.
- Typos are tolerated using edit distance (`macbok` ≈ `macbook`).
- Results are ranked by a relevance score (**BM25** algorithm) — best match first.
- Fields can be filtered (`brand = Apple AND price BETWEEN 100 AND 500`) using cheap non-scoring filters.

---

## Part 3 — Basic architecture

You do not need to know all of this to *use* Elasticsearch, but knowing the words helps.

```
        ┌───────────────────────────────────────────────┐
        │              Elasticsearch Cluster            │
        │                                               │
        │   ┌──────────┐   ┌──────────┐   ┌──────────┐  │
        │   │ Node A   │   │ Node B   │   │ Node C   │  │
        │   │          │   │          │   │          │  │
        │   │ shard 1  │   │ shard 2  │   │ shard 3  │  │
        │   │ (primary)│   │ (primary)│   │ (primary)│  │
        │   │ shard 2  │   │ shard 3  │   │ shard 1  │  │
        │   │ (replica)│   │ (replica)│   │ (replica)│  │
        │   └──────────┘   └──────────┘   └──────────┘  │
        └───────────────────────────────────────────────┘
```

- **Cluster** — the whole thing. Can be one machine (this project) or hundreds.
- **Node** — a single Elasticsearch process on a single machine.
- **Index** — like a "table" in SQL. Ours is called `products`.
- **Document** — like a "row." Each is a JSON object.
- **Shard** — Elasticsearch splits an index into pieces so it can spread the data across nodes. Each piece is a shard.
- **Replica** — a duplicate copy of a shard on a different node, for high availability.

In this project we run a **single-node cluster** with `discovery.type: single-node` — no replicas, no sharding, no clustering worries. Perfect for development. Production would have multiple nodes.

### How Elasticsearch talks
Elasticsearch is fully controlled over **HTTP + JSON**. There is no separate protocol. You can hit it with `curl` from any terminal — the API is human-readable.

Default port: **9200** (HTTP client API). Port **9300** is used for internal node-to-node traffic in a cluster.

---

## Part 4 — Key terminology cheat sheet

| Term | Simple meaning |
|---|---|
| **Cluster** | The whole Elasticsearch installation. |
| **Node** | One running Elasticsearch process. |
| **Index** | A collection of similar documents. Like a table. |
| **Document** | One JSON object stored in an index. Like a row. |
| **Field** | A property inside a document. Like a column. |
| **Mapping** | The schema — what fields exist and what type each is (text vs keyword vs number, etc). |
| **`text` field type** | Full-text field. Analysed (split into words, lowercased) so you can search inside it. Cannot be used for exact match or sorting. |
| **`keyword` field type** | Exact-match string. Not analysed. Used for filters like `brand = "Apple"`, and for sorting/grouping. |
| **`numeric` / `date` / `boolean`** | What you'd expect. |
| **Analyzer** | The pipeline that turns raw text into search-ready tokens (lowercase → strip punctuation → stem → remove stop words). |
| **Inverted index** | The "which documents contain which word?" lookup table. The secret sauce. |
| **Shard** | A slice of an index. Big indexes are split across many shards. |
| **Replica** | A copy of a shard on another node. Redundancy + read scaling. |
| **Query** | A JSON structure describing what you're looking for. |
| **`match` query** | Full-text search: analyses your query text the same way the field was analysed. Use for `text` fields. |
| **`term` query** | Exact match, no analysis. Use for `keyword` fields, numbers, booleans. |
| **`range` query** | `>=`, `<=`, `between`. For numbers and dates. |
| **`bool` query** | Combine other queries with `must` (AND), `should` (OR), `must_not` (NOT), `filter` (AND but doesn't affect score). |
| **`multi_match`** | A `match` that runs across several fields at once. |
| **Fuzziness** | Allow N character edits (typos). `AUTO` picks a smart default. |
| **Score** | A number Elasticsearch assigns to each hit — higher = better match. |
| **Hit** | A single document returned by a search. |
| **Bulk API** | Send lots of index/update/delete operations in one HTTP call. |
| **Refresh** | The moment a newly indexed document becomes visible to searches. Happens ~every 1 second by default. |
| **Kibana** | The optional GUI for Elasticsearch. Not used in this project. |

---

## Part 5 — CRUD in Elasticsearch (with real HTTP commands)

CRUD = Create, Read, Update, Delete. In Elasticsearch, everything is a REST call. Assume Elasticsearch is running at `http://localhost:9200` (which it is, in this project, once you start the `search` compose profile).

### C — Create (index a document)
```bash
curl -X POST http://localhost:9200/products/_doc/1 \
  -H 'Content-Type: application/json' \
  -d '{
    "name":"MacBook Pro 14",
    "description":"Apple laptop with M3 chip",
    "category":"Laptops",
    "brand":"Apple",
    "price":199900
  }'
```
- `products` is the index name.
- `_doc` is the endpoint that operates on individual documents.
- `1` is the document id (optional — Elasticsearch will generate one if you POST without it).
- If the index doesn't exist yet, Elasticsearch creates it automatically with a guessed mapping.

### R — Read (get a document by id)
```bash
curl http://localhost:9200/products/_doc/1
```
Returns the document plus metadata (`_index`, `_id`, `_version`, `_source`).

### R — Search (the interesting kind of read)
```bash
curl -X POST http://localhost:9200/products/_search \
  -H 'Content-Type: application/json' \
  -d '{
    "query": {
      "match": { "name": "macbook" }
    }
  }'
```
Or a real-world combined query:
```bash
curl -X POST http://localhost:9200/products/_search \
  -H 'Content-Type: application/json' \
  -d '{
    "query": {
      "bool": {
        "must":   [{ "multi_match": { "query":"macbook", "fields":["name^2","description"], "fuzziness":"AUTO" } }],
        "filter": [
          { "term":  { "brand": "Apple" } },
          { "range": { "price": { "gte": 100000, "lte": 300000 } } }
        ]
      }
    }
  }'
```

### U — Update
Full replace:
```bash
curl -X PUT http://localhost:9200/products/_doc/1 \
  -H 'Content-Type: application/json' \
  -d '{ "name":"MacBook Pro 14 - 2026", "brand":"Apple", ... }'
```
Partial update (only the fields you specify):
```bash
curl -X POST http://localhost:9200/products/_update/1 \
  -H 'Content-Type: application/json' \
  -d '{ "doc": { "price": 189900 } }'
```

### D — Delete
```bash
curl -X DELETE http://localhost:9200/products/_doc/1
```
Delete the whole index:
```bash
curl -X DELETE http://localhost:9200/products
```

### Bonus — Bulk (fast batch)
```bash
curl -X POST http://localhost:9200/_bulk \
  -H 'Content-Type: application/x-ndjson' \
  --data-binary '
{"index":{"_index":"products","_id":"2"}}
{"name":"Magic Mouse","brand":"Apple","price":8500}
{"index":{"_index":"products","_id":"3"}}
{"name":"iPhone 15","brand":"Apple","price":79900}
'
```

### Inspecting an index
```bash
curl http://localhost:9200/_cat/indices?v          # list all indexes
curl http://localhost:9200/products/_mapping       # show the schema
curl http://localhost:9200/products/_count         # how many docs?
curl http://localhost:9200/_cluster/health?pretty  # cluster status
curl http://localhost:9200/_cat/nodes?v            # list nodes
```

---

## Part 6 — Running Elasticsearch locally for hands-on practice

You have two easy options.

### Option A — Use this project's docker-compose (recommended)
```bash
docker compose -f docker-compose.infra.yml --profile search up -d elasticsearch
```
That's it. Elasticsearch 8.18.3 is now listening on `http://localhost:9200` with security disabled. Verify:
```bash
curl http://localhost:9200
```
You should see a JSON welcome message with the version.

### Option B — Standalone one-liner
```bash
docker run -d --name my-es \
  -p 9200:9200 -p 9300:9300 \
  -e "discovery.type=single-node" \
  -e "xpack.security.enabled=false" \
  -e "ES_JAVA_OPTS=-Xms512m -Xmx512m" \
  docker.elastic.co/elasticsearch/elasticsearch:8.18.3
```

### How to look at the data you've ingested

**Cheap and fast — just curl:**
```bash
# See everything (limit 20)
curl -s 'http://localhost:9200/products/_search?pretty&size=20'

# Just names
curl -s 'http://localhost:9200/products/_search?pretty' \
  | python3 -c "import sys,json; [print(h['_source']['name']) for h in json.load(sys.stdin)['hits']['hits']]"

# Count documents
curl -s 'http://localhost:9200/products/_count?pretty'

# Peek at the mapping (schema)
curl -s 'http://localhost:9200/products/_mapping?pretty'
```

**With a GUI — Kibana:**
```bash
docker run -d --name my-kib --link my-es:elasticsearch \
  -p 5601:5601 \
  -e "ELASTICSEARCH_HOSTS=http://elasticsearch:9200" \
  docker.elastic.co/kibana/kibana:8.18.3
```
Then open http://localhost:5601 → **Dev Tools** in the left menu. This project does not run Kibana by default (to keep the stack light), but you can add it locally for exploration.

### Other clients you might see
- **elasticvue** — a browser extension GUI, very lightweight.
- **Postman** — works fine because everything is HTTP + JSON.
- Any language client (Java, Python `elasticsearch-py`, JavaScript, Go).

---

## Part 7 — Common gotchas nobody warns you about

1. **`text` vs `keyword`** — the single most confusing thing for beginners. If you store `"Apple"` as `text` and try `term: "Apple"`, you'll get **zero hits** because `text` fields are lowercased into `"apple"` in the index. Use `keyword` for exact-match fields like brand and category.
2. **The 1-second refresh** — a document you just indexed is not searchable for up to 1 second. Fine in prod, confusing in tests. Force it with `?refresh=true` on the write call.
3. **No transactions** — Elasticsearch has no rollback. If you index 3 docs and the 3rd fails, the first 2 are still there.
4. **Case sensitivity of index names** — always lowercase.
5. **RAM is not optional** — Elasticsearch loves RAM. Give it at least 512 MB even for playing. In production, half your machine's RAM.
6. **Deleting doesn't free disk immediately** — deleted docs are just marked, and space is reclaimed later when segments are merged.
7. **`_id` is a string** — even if you pass a number, it becomes a string.
8. **The mapping is (mostly) permanent** — you can add new fields but you cannot change the type of an existing field. If you must, you reindex to a new index.

---

## Part 8 — How Elasticsearch is used in **this** project

Only one microservice touches Elasticsearch: **search-service** (port 8087).

### The high-level picture

```
     product-service ─── PostgreSQL (write side, source of truth)
            │
            │ publishes "product-events" (create/update/delete)
            ▼
          Kafka
            │
            │ subscribed to by
            ▼
     search-service ─── Elasticsearch (read side, search index)
            │
            │ /api/search/products
            ▼
       API Gateway / customer
```

This is the classic **CQRS pattern** (Command Query Responsibility Segregation): writes and reads live in different systems, connected by events.

### The pieces in the code

**1. The index / document schema — `ProductDocument.java`**
```java
@Document(indexName = "products")
public class ProductDocument {
    @Id                            private String id;
    @Field(type = FieldType.Text)  private String name;
    @Field(type = FieldType.Text)  private String description;
    @Field(type = FieldType.Keyword) private String category;
    @Field(type = FieldType.Keyword) private String brand;
    @Field(type = FieldType.Double)  private BigDecimal price;
}
```
Notice the deliberate mix:
- `name` and `description` are **Text** → they get analysed (lowercased, split into words, fuzzy-searchable).
- `category` and `brand` are **Keyword** → exact-match filters like "brand = Apple" work correctly.
- `price` is a **Double** → sortable, range-queryable.

The index name is `products`. **Stock is deliberately not indexed** — stock changes constantly and would generate too much churn; you look up live stock via product-service after clicking a search result.

**2. The repository — `ProductSearchRepository.java`**
```java
public interface ProductSearchRepository
        extends ElasticsearchRepository<ProductDocument, String> { }
```
Spring Data gives us `save`, `findById`, `deleteById`, etc. for free.

**3. The search logic — `SearchService.java`**
Not using Spring Data method-name magic here; it builds a real `BoolQuery` for flexibility:
- `q` → **multi_match** against `name^2` (weighted 2×) and `description`, with `fuzziness=AUTO` (typo tolerant).
- `category`, `brand` → **term** filters (exact match on keyword fields).
- `minPrice` / `maxPrice` → **range** filter.
- No parameters at all → **match_all** (return everything).

**4. The Kafka consumer — `ProductEventListener.java`**
Subscribes to the `product-events` Kafka topic. Each event carries the change type:
- `UPSERT` → `repository.save(...)` a `ProductDocument` (this creates or updates).
- `DELETE` → `repository.deleteById(...)`.

This is what keeps the index in sync with product-service — automatically, event-driven, no polling.

**5. Configuration — `config-repo/search-service.yml`**
```yaml
spring:
  elasticsearch:
    uris: ${ELASTICSEARCH_URIS:http://localhost:9200}
```
That's the only line search-service needs to find Elasticsearch. Everything else is defaults.

**6. Docker — `docker-compose.infra.yml`**
```yaml
elasticsearch:
  image: docker.elastic.co/elasticsearch/elasticsearch:8.18.3
  container_name: ecommerce-elasticsearch
  profiles: ["search"]
  environment:
    discovery.type: single-node
    xpack.security.enabled: "false"      # dev only
    ES_JAVA_OPTS: "-Xms512m -Xmx512m"
  ports: ["9200:9200"]
  volumes: [ es-data:/usr/share/elasticsearch/data ]
```
Single node, security off, 512 MB heap, data persisted in a Docker volume.

### The two write paths into the index

1. **Startup backfill** — the first time search-service starts against an empty index, it can pull the full catalog from product-service and index everything at once. Prevents a "cold search" that returns nothing.
2. **Ongoing sync** — after startup, every change in the catalog arrives as a Kafka event and is applied to the index within milliseconds. That's why search results are *eventually consistent* — the update is not instant, but it is very fast.

---

## Part 9 — How to verify Elasticsearch is working in this project

The full smoke test, assuming you started the stack with:
```bash
docker compose -f docker-compose.infra.yml --profile kafka --profile search up -d
./scripts/run-local.sh
```

### 1. Is Elasticsearch alive?
```bash
docker ps --filter name=ecommerce-elasticsearch
curl -s http://localhost:9200
# → JSON welcome message with "cluster_name": "..." and version 8.18.3
```

### 2. Is the cluster healthy?
```bash
curl -s 'http://localhost:9200/_cluster/health?pretty'
# → status should be "green" (or "yellow" — normal for a single-node cluster with no replicas)
```

### 3. Has the `products` index been created?
The index is created automatically the first time search-service tries to save a document. If you don't see it right away, wait for the backfill to run.
```bash
curl -s 'http://localhost:9200/_cat/indices?v'
# → a table listing "products" with a document count
```

### 4. What documents are in there?
```bash
curl -s 'http://localhost:9200/products/_count?pretty'
# → { "count": 7, ... }   for the 7 seeded demo products

curl -s 'http://localhost:9200/products/_search?pretty&size=20' \
  | python3 -c "import sys,json; [print(h['_id'], '→', h['_source']['name']) for h in json.load(sys.stdin)['hits']['hits']]"
```

### 5. What does the schema look like?
```bash
curl -s 'http://localhost:9200/products/_mapping?pretty'
```
You should see `name` and `description` mapped as `text`, `category` and `brand` as `keyword`, `price` as `double`.

### 6. Search through the app (the real customer path)
```bash
curl -s 'http://localhost:8080/api/search/products?q=macbook' | python3 -m json.tool
curl -s 'http://localhost:8080/api/search/products?category=Laptops&brand=Apple' | python3 -m json.tool
curl -s 'http://localhost:8080/api/search/products?minPrice=50000&maxPrice=200000' | python3 -m json.tool
curl -s 'http://localhost:8080/api/search/products?q=macbok' | python3 -m json.tool   # note the typo — fuzzy match should still hit
```

### 7. Prove the Kafka pipeline is working
Create a brand-new product as admin via product-service:
```bash
TOKEN=<admin JWT from /api/auth/login>

curl -s -X POST http://localhost:8080/api/products \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Test Widget XYZ","description":"Only for verification",
       "category":"Gadgets","brand":"TestCo","price":499,"initialStock":10}'
```
Wait ~1 second (Kafka event + ES refresh), then:
```bash
curl -s 'http://localhost:9200/products/_search?q=name:widget&pretty'
curl -s 'http://localhost:8080/api/search/products?q=widget' | python3 -m json.tool
```
Both should return your new product. That confirms **product-service → Kafka → search-service → Elasticsearch** end-to-end.

### 8. Prove a delete is propagated
```bash
curl -X DELETE http://localhost:8080/api/products/<id-from-above> \
  -H "Authorization: Bearer $TOKEN"
sleep 1
curl -s 'http://localhost:8080/api/search/products?q=widget'
# → should no longer include the deleted product
```

### 9. Look inside search-service's own logs
```bash
tail -f /tmp/ecom-logs/search-service.log
```
You should see messages like:
```
Indexed product 8 into search
Removed product 8 from search
```
Those are logged by `ProductEventListener` — each one is a Kafka event applied to the index.

### 10. Reset the search index (dev only)
```bash
curl -X DELETE http://localhost:9200/products
```
Restart search-service (or wait for the next incoming Kafka event) and it will be recreated.

---

## Part 10 — Handy command cheat sheet

| I want to… | Command |
|---|---|
| Check ES is up | `curl http://localhost:9200` |
| See cluster health | `curl 'http://localhost:9200/_cluster/health?pretty'` |
| List all indexes | `curl 'http://localhost:9200/_cat/indices?v'` |
| Count docs in `products` | `curl 'http://localhost:9200/products/_count?pretty'` |
| See the mapping | `curl 'http://localhost:9200/products/_mapping?pretty'` |
| Fetch document by id | `curl 'http://localhost:9200/products/_doc/1?pretty'` |
| Search everything | `curl 'http://localhost:9200/products/_search?pretty&size=20'` |
| Simple text search | `curl 'http://localhost:9200/products/_search?q=macbook&pretty'` |
| Delete the index | `curl -X DELETE 'http://localhost:9200/products'` |
| Start ES (this project) | `docker compose -f docker-compose.infra.yml --profile search up -d elasticsearch` |
| Stop ES | `docker compose -f docker-compose.infra.yml stop elasticsearch` |
| See search-service logs | `tail -f /tmp/ecom-logs/search-service.log` |

---

## Part 11 — One-sentence takeaway

> **Elasticsearch is a fast, typo-tolerant, relevance-ranking search engine backed by an inverted index. In this project it powers `/api/search/products`, kept up to date automatically by a Kafka consumer that mirrors every product change from product-service into an ES index called `products`.**
