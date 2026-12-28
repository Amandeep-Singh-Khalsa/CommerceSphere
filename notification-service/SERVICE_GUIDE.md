# notification-service — Tutor Guide

## In one line
Sends **notifications** (like order confirmation messages) when things happen. It reacts to events — it does not answer HTTP requests.

## What it is
A Spring Boot service on port **8086**. It has **no REST controllers**. Its only job is to listen to a Kafka topic and act on the messages it receives.

## Why it exists
When a customer places an order, we want to send them a "Thank you, your order is on its way" message. But we don't want the checkout code to have to know about email, or SMS, or push notifications, or Slack, or WhatsApp. So checkout just says "hey, an order was placed" (by publishing an event), and this service is responsible for turning that into an actual notification.

This is called **event-driven** design. The producer (order-service) doesn't know or care who is listening.

## What it actually does

1. Subscribes to the Kafka topic **`order-events`**.
2. When an `ORDER_PLACED` event arrives:
   - Reads the order id, user email, and total amount from the event.
   - Logs (or sends) a confirmation notification. In the current code it just logs — you can plug in a real email/SMS provider here.
3. When an `ORDER_CANCELLED` event arrives:
   - Sends a cancellation notice the same way.

The actual class doing this is `OrderEventListener`.

## Depends on
- **Kafka** — to receive `order-events`.
- **discovery-server (Eureka)** — so it registers itself for observability (health checks, metrics).

That's it. It does not have its own database. It does not call any other service.

## Who depends on it
- Nobody, technically. **Nothing waits for a notification to be sent.** The customer sees their order placed on the screen instantly (that's the HTTP response). The notification arriving a moment later by email is a nice bonus, not a required step.
- This is called being a **downstream consumer** — you can unplug this service and the shop still works, just quietly.

## Key ideas to remember

### Fire-and-forget
order-service does not wait for the notification to be sent. If notification-service is down, the event just sits in Kafka. When notification-service comes back up, it processes the backlog. No orders are lost.

### No API of its own
The only HTTP surface is Spring Boot Actuator (`/actuator/health`, `/actuator/prometheus`) for health checks and monitoring.

### Extending it
Want to also notify when a product goes out of stock? Just have this service also subscribe to `product-events` and add another listener. You don't need to change any other service.

## Common gotcha
- If you don't start Kafka (using `--profile kafka` in docker-compose), notification-service starts but has nothing to listen to. Everything else works — you just won't get any notifications.
