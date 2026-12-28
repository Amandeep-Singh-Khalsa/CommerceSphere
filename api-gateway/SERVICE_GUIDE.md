# api-gateway — Tutor Guide

## In one line
The **front door** of the whole system. Every request from a browser or mobile app hits this service first.

## What it is
A **Spring Cloud Gateway** application running on port **8080**. It is *not* a business service — it does not save any data of its own and has no `/api/...` endpoints of its own. It is a smart traffic cop that receives requests and forwards them to the right microservice.

## Why it exists
Without a gateway, the browser would need to know the address of every single service (user-service on 8081, product-service on 8082, etc.). That is messy and unsafe. The gateway solves this by giving you **one URL** (`http://localhost:8080`) for everything.

It also solves a security problem: we don't want every microservice re-checking the JWT token, so **only the gateway checks it**, once, at the edge.

## What it actually does — step by step
For every incoming request:

1. **Strips fake identity headers.** If a client tries to sneak in `X-User-Id: 1` to pretend they are the admin, the gateway removes it. This is called anti-spoofing.
2. **Checks if the path is public.** Some paths don't need a login:
   - `POST /api/auth/register`, `POST /api/auth/login`
   - `GET /api/products/**`, `GET /api/search/**`
   - `/actuator/**`
3. **For non-public paths, it validates the JWT.** It reads the `Authorization: Bearer <token>` header, checks the signature using a shared secret, and confirms the token is not expired.
4. **Injects trusted headers.** After validation, it adds three headers before forwarding:
   - `X-User-Id` — who the user is
   - `X-User-Email` — their email
   - `X-User-Role` — CUSTOMER or ADMIN
5. **Routes the request.** It looks up the target service in Eureka (the discovery server) and forwards the request there.

The code that does the JWT work is `JwtAuthenticationFilter`.

## Depends on
- **discovery-server (Eureka, port 8761)** — to find where each service is running.
- **config-server (port 8888)** — to load the shared JWT secret from `config-repo/application.yml`.
- **user-service** — indirectly. user-service is the one that created the JWT the gateway is validating.

## Who depends on it
Every external client (browsers, mobile apps, Postman, curl scripts). Downstream services do **not** depend on the gateway; they can be called directly on their own port for testing, but if you skip the gateway you also skip authentication.

## Common gotchas
- If you hit a service directly (e.g. `http://localhost:8082/api/products`), the `X-User-*` headers are missing, so anything role-based will act like an anonymous user.
- After restarting a service, the gateway can take **15–30 seconds** to notice the new instance via Eureka. Early requests may fail with 502 Bad Gateway.
- Adding a new public URL requires editing the `isPublic()` method in `JwtAuthenticationFilter`. Just adding a route is not enough.

## In short
> "One door in, one place that checks the ID, one place that knows where every service lives."
