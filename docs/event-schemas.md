# Event schemas (Phase 4 — placeholder)

Kafka is introduced in Phase 4. Events are past-tense facts, versioned, and JSON to
start (Avro + Schema Registry later).

| Topic                 | Producer          | Consumers                | Purpose                        |
|-----------------------|-------------------|--------------------------|--------------------------------|
| `order.placed`        | order-service     | inventory, notification  | decrement stock, email buyer   |
| `order.cancelled`     | order-service     | inventory, notification  | restock, notify                |
| `payment.completed`   | payment (stub)    | order                    | confirm order                  |
| `inventory.low-stock` | inventory-service | notification             | alert admin                    |
| `user.registered`     | user-service      | notification             | welcome email                  |

### Draft `order.placed` (v1)

```json
{
  "eventId": "uuid",
  "eventType": "order.placed",
  "version": 1,
  "occurredAt": "2026-01-01T00:00:00Z",
  "orderId": 123,
  "userId": 42,
  "items": [
    { "productId": 1, "quantity": 2, "unitPrice": 999.00 }
  ],
  "totalAmount": 1998.00
}
```

Consumers must be **idempotent** (dedupe on `eventId`) — at-least-once delivery.
