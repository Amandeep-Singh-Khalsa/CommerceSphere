# user-service — Tutor Guide

## In one line
Handles **who you are**: sign up, log in, and hand out the JWT token that proves your identity to the rest of the system.

## What it is
A Spring Boot service running on port **8081**. It owns a `users` table in PostgreSQL that stores email, hashed password, name, and role (CUSTOMER or ADMIN).

## Why it exists
Every other service needs to know *which user* is making a request — but we don't want to store passwords in five different places. This service is the **single source of truth for identity**.

## What it actually does

### 1. Register (`POST /api/auth/register`)
- Takes an email, password, and name.
- Hashes the password with BCrypt (never stores the raw password).
- Creates a new user with role `CUSTOMER`.
- Immediately returns a JWT so the user is logged in after signup.

### 2. Login (`POST /api/auth/login`)
- Takes an email and password.
- Compares the password against the stored BCrypt hash.
- If it matches, it **mints a JWT** signed with HS256. The JWT contains: user id, email, role, and an expiration time.
- Returns the JWT to the client.

### 3. Profile lookup (`GET /api/users/me`, `GET /api/users/{id}`)
- Returns basic profile info. `/me` reads the `X-User-Id` header injected by the gateway.

### 4. Seed data on first boot
- On the very first startup, creates a default admin account:
  - Email: `admin@ecommerce.local`
  - Password: `Admin@12345`
- This is what you use to test admin-only endpoints (creating products, changing stock).

## Depends on
- **PostgreSQL** — to store users.
- **config-server** — to read the JWT secret and expiry time (must be the same secret the gateway uses to validate tokens).
- **discovery-server (Eureka)** — so the gateway can find it.

## Who depends on it
- **api-gateway** — trusts the JWTs this service creates. If you change the JWT secret here, the gateway must reload the same secret.
- **Every other service** — indirectly. They receive the user's identity through `X-User-*` headers that came from *this service's* JWT.

## Key idea to remember
> **This is the only service that creates JWTs. The gateway is the only service that reads them. Everyone else just trusts the `X-User-*` headers.**

## Common gotchas
- The BCrypt hash cannot be reversed. If a user forgets their password, you cannot recover it — you can only reset it.
- The seeded admin only appears once. If you drop the database, restart the service and it will be recreated.
- JWTs have an expiry. If a user gets `401 Unauthorized` even after logging in, their token probably expired and they need to log in again.
