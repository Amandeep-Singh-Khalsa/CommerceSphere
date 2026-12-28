# Apache Kafka — Tutor Guide

A plain-English walkthrough of **what Kafka is**, **why it exists**, **its architecture**, **the words you must know**, **how to run and use it locally**, **how to verify data is flowing**, and finally **exactly how Kafka is wired into this project and how to prove it works**.

---

## Part 1 — What is Kafka? (In simple words)

Imagine a **giant, ordered notice board** where any service can:
- **Pin a note** (called a *message*) under a category (called a *topic*).
- **Read notes** from any category, at their own pace.

That's Kafka. The technical name is a **distributed streaming platform** — but at heart it is a very fast, very durable, very scalable way of moving messages between programs.

The key twist that makes Kafka special is this:
> **Notes are not thrown away after they are read.** They stay on the board (for hours, days, weeks, or forever) so multiple readers can each read them independently, and a new reader added tomorrow can go back and read yesterday's notes.

That "logs are permanent, readers move at their own speed" model is what separates Kafka from older message queues like RabbitMQ.

---

## Part 2 — Why does Kafka exist? What problem does it solve?

Imagine an e-commerce site. When an order is placed, we want to:
1. Update the inventory
2. Send an email to the customer
3. Send the invoice to accounting
4. Update the recommendation engine
5. Notify the shipping partner

The **naive way** is to have the order service call all five of these services one after the other, over HTTP. This has three big problems:

1. **Slow** — the customer waits until all 5 finish before they see "Order Placed."
2. **Fragile** — if any one of them is down, the whole order fails.
3. **Rigid** — adding a 6th consumer (say, a fraud checker) means changing the order service's code.

Kafka's solution: the order service **just publishes one message** ("Order 123 was placed") to a topic and moves on. Each of the 5 consumers subscribes to that topic and processes it on their own time. Adding a 6th consumer requires **zero changes** to the order service.

This is called **decoupling** — producers don't know who their consumers are, and consumers don't know who produced their data. That is Kafka's core value.

### What Kafka is typically used for
1. **Event-driven microservices** (this project's use case).
2. **Real-time analytics pipelines** (LinkedIn built Kafka to move billions of user activity events per day).
3. **Log aggregation** — collect logs from every server into one place.
4. **Change data capture (CDC)** — stream every database change to downstream systems.
5. **Stream processing** — with Kafka Streams / Flink, you can do real-time filtering, joining, aggregating.

---

## Part 3 — Kafka's architecture

Here is the mental model. Follow it carefully — every Kafka term makes sense once you can picture this.

```
             Producers (services that write)
                       │
                       ▼
   ┌────────────────────────────────────────────────┐
   │                  KAFKA CLUSTER                 │
   │                                                │
   │   ┌────────────┐  ┌────────────┐  ┌──────────┐ │
   │   │  Broker 1  │  │  Broker 2  │  │ Broker 3 │ │
   │   │            │  │            │  │          │ │
   │   │  Topic:    │  │  Topic:    │  │ Topic:   │ │
   │   │  order-    │  │  order-    │  │ order-   │ │
   │   │  events    │  │  events    │  │ events   │ │
   │   │  [P0]      │  │  [P1]      │  │ [P2]     │ │
   │   └────────────┘  └────────────┘  └──────────┘ │
   └────────────────────────────────────────────────┘
                       │
                       ▼
             Consumers (services that read)
       grouped into "consumer groups"
```

### The parts

- **Broker** — one Kafka server. A cluster is 1 or more brokers. This project runs **one broker**.
- **Topic** — a named category of messages. Like a table name.
- **Partition** — a topic is split into 1 or more partitions for scaling. Each partition is a strictly ordered log of messages. This project uses **1 partition per topic** by default.
- **Message / Record** — a single item on the log. Has a **key**, a **value**, a **timestamp**, and optional **headers**.
- **Offset** — the position of a message within a partition. `0, 1, 2, 3…`. Consumers remember which offset they've read up to.
- **Producer** — any program that writes messages to Kafka.
- **Consumer** — any program that reads messages from Kafka.
- **Consumer Group** — a set of consumers that share the work of a topic. Each message is delivered to **exactly one consumer within a group**. Two *different* groups each get their own copy of every message.
- **Controller** — the broker that manages cluster metadata. In modern Kafka this is done by **KRaft** (built-in Raft consensus). Older Kafka used a separate **ZooKeeper** cluster — this project uses KRaft and does *not* need ZooKeeper.

### How a message flows

1. A producer calls `send("order-events", key="123", value={...})`.
2. Kafka hashes the key to pick a partition (same key always lands on the same partition — this is how per-key ordering is preserved).
3. The message is appended to the end of that partition's log on the broker.
4. The broker acknowledges the write.
5. Consumers polling that partition see the new message and process it.
6. Each consumer tells Kafka "I've committed offset N" so if it crashes and restarts, it resumes from N+1.

### Retention (the "notes stay on the board" part)

Every topic has a **retention policy**: how long messages are kept.
- Default: 7 days.
- Can be time-based (`retention.ms`), size-based (`retention.bytes`), or "forever" (compacted).
- Setting a message and immediately reading it does **not** delete it — it stays until the retention window passes.

This is why Kafka can act like a database: a new consumer added a week later can "rewind to offset 0" and re-read the entire history.

### Ordering guarantees

- **Within a partition**: strict order. Message at offset 5 arrived before offset 6.
- **Across partitions**: no ordering. If your topic has 3 partitions, message A on partition 0 and message B on partition 2 have no defined order.

The trick to keeping related messages in order is **use a good key**. All events with the same key hash to the same partition and are therefore strictly ordered. This project keys `order-events` by `orderId` and `product-events` by `productId`.

### Delivery guarantees
- **At most once** — send-and-forget. Fast but may lose messages.
- **At least once** — retry until acknowledged. May deliver duplicates. **This is the default.**
- **Exactly once** — with idempotent producers + transactions. More complex, slower, sometimes worth it.

---

## Part 4 — Key terminology cheat sheet

| Term | Simple meaning |
|---|---|
| **Broker** | One Kafka server. |
| **Cluster** | 1 or more brokers acting as one. |
| **Topic** | Named channel for a stream of related messages. |
| **Partition** | A strictly ordered slice of a topic. Enables parallelism. |
| **Replica** | A duplicate copy of a partition on another broker (for fault tolerance). |
| **Leader / Follower** | For each partition, one replica is the leader (accepts writes); others follow. |
| **Message / Record** | A single (key, value, timestamp, headers) tuple. |
| **Key** | Chooses the partition. Same key → same partition → ordered. |
| **Offset** | Position of a message inside a partition. |
| **Producer** | A program that writes to a topic. |
| **Consumer** | A program that reads from a topic. |
| **Consumer group** | Group of consumers sharing the work. Kafka gives each partition to at most one consumer in a group. |
| **Rebalance** | When consumers join/leave a group, Kafka reassigns partitions among the survivors. |
| **Bootstrap server** | The address a client uses to first contact the cluster (`localhost:9092`). |
| **ZooKeeper** | Old cluster-coordination tool. Not used here. |
| **KRaft** | New self-managed metadata mode (Kafka Raft). Used here. |
| **Retention** | How long messages are kept before being deleted. |
| **Log** | Kafka's internal name for the append-only sequence of messages inside a partition. |
| **Idempotent producer** | Prevents duplicate messages caused by producer retries. |
| **Schema registry** | Optional add-on that enforces message schemas (Avro/Protobuf/JSON Schema). Not used here. |
| **Kafka Connect** | Framework for streaming data between Kafka and other systems (DBs, S3, etc). |
| **Kafka Streams** | Java library for building stream-processing apps on top of Kafka. |

---

## Part 5 — Important Kafka CLI commands you should know

All of these are shell scripts that ship with Kafka. Inside a Docker container, they live at `/opt/kafka/bin/`. In this project you run them inside the container with `docker exec`:
```bash
docker exec -it ecommerce-kafka <command...>
```

### Topic management
```bash
# Create a topic with 3 partitions and 1 replica
kafka-topics.sh --bootstrap-server localhost:9092 \
  --create --topic my-topic --partitions 3 --replication-factor 1

# List all topics
kafka-topics.sh --bootstrap-server localhost:9092 --list

# Describe a topic (partitions, replicas, leaders)
kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic my-topic

# Delete a topic
kafka-topics.sh --bootstrap-server localhost:9092 --delete --topic my-topic
```

### Producing messages by hand
```bash
kafka-console-producer.sh --bootstrap-server localhost:9092 --topic my-topic
> hello world
> another message
# Press Ctrl+D to exit.
```
With a key:
```bash
kafka-console-producer.sh --bootstrap-server localhost:9092 --topic my-topic \
  --property parse.key=true --property key.separator=:
> user1:{"name":"Jane"}
```

### Consuming messages by hand
```bash
# From now on
kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic my-topic

# From the beginning of the topic
kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic my-topic --from-beginning

# Also show the key
kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic my-topic \
  --from-beginning --property print.key=true --property key.separator=" | "
```

### Consumer groups
```bash
# List all consumer groups
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --list

# See what a group is up to (offsets, lag)
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group notification-service

# Reset a group back to the beginning (must be stopped first)
kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group notification-service --reset-offsets --to-earliest --topic order-events --execute
```

### Cluster health
```bash
# List brokers
kafka-broker-api-versions.sh --bootstrap-server localhost:9092

# Send a test message and measure throughput
kafka-producer-perf-test.sh --topic my-topic --num-records 1000 \
  --record-size 100 --throughput -1 --producer-props bootstrap.servers=localhost:9092
```

---

## Part 6 — Running Kafka locally for hands-on practice

### Option A — Use this project's docker-compose (recommended)
```bash
docker compose -f docker-compose.infra.yml --profile kafka up -d kafka
```
That starts Kafka 3.9 in **KRaft mode** (no ZooKeeper needed) on port 9092. Confirm:
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:9092 --list
```

### Option B — Standalone one-liner
```bash
docker run -d --name my-kafka \
  -p 9092:9092 \
  -e KAFKA_NODE_ID=1 \
  -e KAFKA_PROCESS_ROLES=broker,controller \
  -e KAFKA_CONTROLLER_QUORUM_VOTERS=1@localhost:9093 \
  -e KAFKA_LISTENERS=PLAINTEXT://:9092,CONTROLLER://:9093 \
  -e KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://localhost:9092 \
  -e KAFKA_CONTROLLER_LISTENER_NAMES=CONTROLLER \
  -e KAFKA_LISTENER_SECURITY_PROTOCOL_MAP=CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT \
  -e KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1 \
  apache/kafka:3.9.0
```

### Your first end-to-end hands-on

**Step 1 — Create a topic**
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:9092 --create \
  --topic hello --partitions 1 --replication-factor 1
```

**Step 2 — Open a consumer in one terminal**
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-console-consumer.sh \
  --bootstrap-server localhost:9092 --topic hello --from-beginning
```
It will just sit there, waiting.

**Step 3 — Open a producer in a second terminal and type**
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-console-producer.sh \
  --bootstrap-server localhost:9092 --topic hello
> hi there
> second message
```
Watch the consumer window — the messages appear in real time. Congratulations, you just did the whole Kafka pipeline by hand.

**Step 4 — Add a second consumer in the SAME group and watch load-balancing**
Recreate the topic with 3 partitions (`--partitions 3`). Start two consumers **with the same `--group my-group`**. Producing 6 messages with different keys will split them roughly 3–3 between the two consumers. Killing one consumer will trigger a **rebalance** and the survivor picks up all 3 partitions.

**Step 5 — Add a consumer in a DIFFERENT group**
It will receive its own independent copy of every message. This is how the same topic can feed unrelated systems.

### GUIs (optional)
- **Kafka UI** (`provectuslabs/kafka-ui`) — the most popular free web UI.
- **Redpanda Console** — very slick, works with vanilla Kafka.
- **Conduktor Desktop** — full-featured desktop app, free tier available.

Quick Kafka UI:
```bash
docker run -d --name kafka-ui -p 8090:8080 \
  --network container:ecommerce-kafka \
  -e KAFKA_CLUSTERS_0_NAME=local \
  -e KAFKA_CLUSTERS_0_BOOTSTRAPSERVERS=localhost:9092 \
  provectuslabs/kafka-ui:latest
```
Then open http://localhost:8090 to browse topics, messages, and consumer groups.

---

## Part 7 — How to verify Kafka is flowing (general checklist)

1. **Broker is up** — `docker ps` shows the container.
2. **Client can connect** — `kafka-topics.sh --list` returns without error.
3. **Topic exists** — appears in `--list`.
4. **Producer wrote something** — `--describe` shows a non-zero `LOG-END-OFFSET`.
5. **Consumer group exists and is reading** — `kafka-consumer-groups.sh --describe` shows the group with `CURRENT-OFFSET` catching up to `LOG-END-OFFSET`.
6. **Lag is small** — `LAG` column near 0 means the consumer is keeping up.
7. **The end-to-end business effect happened** — the search index was updated, the email was sent, etc.

Steps 1–6 are for the plumbing; step 7 is the real proof.

---

## Part 8 — Common gotchas

1. **Only one consumer per partition in a group.** If you have 1 partition and start 5 consumers in one group, 4 of them will be idle. Rule of thumb: partitions = maximum parallelism per group.
2. **A restarted consumer might replay messages** unless it has committed offsets. Design consumers to be **idempotent**.
3. **No global ordering** across partitions — only per-partition. Pick keys so that events that must stay in order share a key.
4. **Deleting a topic can be disabled** by default. `delete.topic.enable=true` is needed.
5. **`auto-offset-reset`** — for a new group, what should it do? `earliest` = read from the very beginning; `latest` = only new messages. This project uses `earliest` for search-service so a fresh index gets backfilled.
6. **Producer buffering** — messages are batched. If you produce and immediately shut down without `flush()`, they might be lost.
7. **Big messages** — Kafka defaults to ~1MB per message. For anything bigger, use compression or store a reference and put the blob in S3/DB.
8. **Consumer group IDs are load-bearing** — two apps sharing a group ID will unintentionally share the work. Give each app its own group.

---

## Part 9 — How Kafka is used in **this** project

Four services touch Kafka.

| Service | Role | Topic | Direction |
|---|---|---|---|
| **product-service** | Producer | `product-events` | Publishes on every catalog change |
| **search-service** | Consumer | `product-events` | Updates Elasticsearch index |
| **order-service** | Producer | `order-events` | Publishes on order placed / cancelled |
| **notification-service** | Consumer | `order-events` | Sends confirmation notification |

### The two topics
Defined once in the shared module `platform-common/.../event/KafkaTopics.java`:
```java
public static final String ORDER_EVENTS   = "order-events";      // keyed by orderId
public static final String PRODUCT_EVENTS = "product-events";    // keyed by productId
```

### The broker itself
`docker-compose.infra.yml`, service `kafka`:
- Image: `apache/kafka:3.9.0`
- **KRaft mode** — no ZooKeeper.
- Single broker (node id `1`), both broker and controller roles.
- PLAINTEXT listener on port `9092` (no TLS, dev only).
- Replication factor 1 (single broker means every partition has one copy).

### The producer side (identical shape for both)
`ProductEventPublisher.java` and `OrderEventPublisher.java`:
```java
private final KafkaTemplate<String, ProductEvent> kafkaTemplate;

public void publish(ProductEvent event) {
    kafkaTemplate.send(
        KafkaTopics.PRODUCT_EVENTS,          // topic
        String.valueOf(event.productId()),   // KEY  ← preserves per-product ordering
        event                                // VALUE (serialized to JSON)
    );
}
```

The `KafkaTemplate` bean is auto-configured by `spring-kafka` from the `spring.kafka.*` properties.

### The consumer side
`ProductEventListener.java` (search-service) and `OrderEventListener.java` (notification-service) use Spring's `@KafkaListener`:
```java
@KafkaListener(topics = KafkaTopics.ORDER_EVENTS, groupId = "notification-service")
public void onOrderEvent(OrderEvent event) { … }
```

Notice:
- **Two different `groupId`s** (`search-service` and `notification-service`) → each service gets its own independent copy of the messages it cares about.
- Consumers reject nothing — the listener acknowledges by returning normally. If it throws, Spring's default is to retry a few times and then move on.

### The wire format
`spring.kafka.consumer.value-deserializer: JsonDeserializer` → messages are JSON. This means you can `kafka-console-consumer.sh` a topic and *actually read* what's in there — very useful for debugging.

### Config snippet (from `config-repo/application.yml`)
```yaml
spring:
  kafka:
    bootstrap-servers: ${KAFKA_BOOTSTRAP:localhost:9092}
    producer:
      key-serializer:   org.apache.kafka.common.serialization.StringSerializer
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
    consumer:
      key-deserializer:   org.apache.kafka.common.serialization.StringDeserializer
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      auto-offset-reset:  earliest        # new groups start from the beginning
      properties:
        spring.json.trusted.packages: com.ecommerce.common.event
```

### Why we chose Kafka here, not synchronous HTTP
Before Phase 4, order-service used a Feign call to notify notification-service on checkout. Problem: if notification-service was slow or down, the customer's checkout got slow or failed. Now checkout **publishes and immediately returns success**; the notification happens on its own timeline. Same reasoning for search-service — the customer's admin edit of a product doesn't need to wait for the search index to update.

---

## Part 10 — How to verify the flow in this project (step by step)

Assumes:
```bash
docker compose -f docker-compose.infra.yml --profile kafka --profile search up -d
./scripts/run-local.sh
```

### 1. Is the broker up?
```bash
docker ps --filter name=ecommerce-kafka
```

### 2. Client connectivity + list topics
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:9092 --list
```
You should see (after the services have been running a bit):
```
__consumer_offsets
order-events
product-events
```
`__consumer_offsets` is an internal topic Kafka uses to remember where each consumer group is — ignore it.

### 3. Describe a topic
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:9092 --describe --topic product-events
```
Shows partitions, replicas, leader, in-sync replicas.

### 4. Live-tail a topic — the most useful debug tool
Open a terminal and leave this running:
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-console-consumer.sh \
  --bootstrap-server localhost:9092 --topic product-events \
  --from-beginning --property print.key=true --property key.separator=" | "
```
Now, in another terminal, do an admin action that produces an event. For example, create a product:
```bash
TOKEN=<admin JWT from /api/auth/login>
curl -s -X POST http://localhost:8080/api/products \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Test Widget","description":"Kafka demo",
       "category":"Gadgets","brand":"TestCo","price":499,"initialStock":10}'
```
Within a second the console consumer prints a line like:
```
8 | {"type":"UPSERT","productId":8,"name":"Test Widget","description":"Kafka demo","category":"Gadgets","brand":"TestCo","price":499.00}
```
`8` is the key (the product id). The right side is the JSON event body.

### 5. Do the same for orders
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-console-consumer.sh \
  --bootstrap-server localhost:9092 --topic order-events \
  --from-beginning --property print.key=true --property key.separator=" | "
```
In another terminal, place an order (get a customer JWT, add a cart item, checkout — see `APPLICATION_GUIDE.md`). You'll see something like:
```
15 | {"type":"PLACED","orderId":15,"userId":2,"email":"jane@example.com","totalAmount":499.00}
```

### 6. Check consumer group health
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 --list
```
Expected:
```
search-service
notification-service
```
Now describe one:
```bash
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 --describe --group notification-service
```
Output columns:
- `TOPIC` — the topic being read
- `PARTITION` — which slice
- `CURRENT-OFFSET` — the last offset this group has processed
- `LOG-END-OFFSET` — the last offset written to the topic
- `LAG` — how many messages behind (should be **0** if the consumer is keeping up)
- `CONSUMER-ID` / `HOST` — which physical consumer is assigned

If `LAG` is stuck at a high number, the consumer is either down or stuck.

### 7. Verify the business effect (the real proof)

**For product-events (search-service reacted):**
```bash
sleep 1
curl -s 'http://localhost:8080/api/search/products?q=widget' | python3 -m json.tool
# → should include your new "Test Widget"
```

**For order-events (notification-service reacted):**
```bash
tail -f /tmp/ecom-logs/notification-service.log
# → look for a line like:
#    [NOTIFICATION] Order #15 confirmed (total 499.00) — email sent to jane@example.com
```

### 8. Prove Kafka's decoupling — kill the consumer and watch messages queue up
```bash
# Stop notification-service
kill $(cat /tmp/ecom-logs/notification-service.pid)

# Place another order — checkout still succeeds instantly
curl -s -X POST http://localhost:8080/api/orders/checkout -H "Authorization: Bearer $CUST_TOKEN"

# The lag now grows in the consumer group
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 --describe --group notification-service
# → LAG > 0

# Restart notification-service — it will process the backlog
JAVA_TOOL_OPTIONS=-Xmx384m nohup java -jar \
  notification-service/target/notification-service-0.0.1-SNAPSHOT.jar \
  > /tmp/ecom-logs/notification-service.log 2>&1 &

# LAG drops back to 0
```
This shows **at-least-once delivery** and Kafka's fault tolerance in one demo.

### 9. Rewind — reprocess history
If you accidentally delete the Elasticsearch index and want to re-index everything from Kafka:
```bash
# 1. Stop search-service
# 2. Reset its consumer group to the beginning
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 --group search-service \
  --reset-offsets --to-earliest --topic product-events --execute
# 3. Restart search-service — it re-reads every product event and rebuilds the index
```
This is a superpower you don't get with HTTP or old-style message queues.

### 10. Watch producer-side logs
```bash
grep "Published" /tmp/ecom-logs/product-service.log /tmp/ecom-logs/order-service.log
```
Each `ProductEventPublisher.publish(...)` and `OrderEventPublisher.publish(...)` call logs a line — so you can trace an event from producer to broker to consumer.

---

## Part 11 — Quick reference cheat sheet

| I want to… | Command |
|---|---|
| Confirm broker is up | `docker ps \| grep ecommerce-kafka` |
| List topics | `docker exec ecommerce-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list` |
| Describe a topic | `… --describe --topic product-events` |
| Tail a topic live | `docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic order-events --from-beginning --property print.key=true` |
| Manually push a message | `docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-console-producer.sh --bootstrap-server localhost:9092 --topic hello` |
| List consumer groups | `… /kafka-consumer-groups.sh --bootstrap-server localhost:9092 --list` |
| Show lag | `… /kafka-consumer-groups.sh --describe --group notification-service` |
| Reset a group to earliest | `… --reset-offsets --to-earliest --topic … --execute` |
| Delete a topic | `… /kafka-topics.sh --delete --topic …` |
| Start Kafka | `docker compose -f docker-compose.infra.yml --profile kafka up -d` |
| Stop Kafka | `docker compose -f docker-compose.infra.yml stop kafka` |
| See publisher logs | `grep Published /tmp/ecom-logs/{product,order}-service.log` |
| See consumer logs | `tail -f /tmp/ecom-logs/{search,notification}-service.log` |

---

## Part 12 — One-sentence takeaway

> **Kafka is a durable, distributed, ordered log of messages. In this project it decouples the write-side services (product-service, order-service) from the read/react-side services (search-service, notification-service) — so a slow or crashed consumer never slows down or breaks a checkout or a catalog edit.**
