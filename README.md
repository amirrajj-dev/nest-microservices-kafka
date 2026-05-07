# Nest Microservices Kafka

A production-style event-ticketing backend built with NestJS microservices, Kafka messaging, PostgreSQL, and Redis.

It includes:

- API Gateway with Swagger docs and JWT auth
- Domain services for auth, events, tickets, and notifications
- Shared libraries for common DTOs, Kafka integration, and database access
- Docker Compose for local full-stack development

## Tech Stack

Using [Skill Icons](https://github.com/tandpfun/skill-icons):

[![Tech Stack](https://skillicons.dev/icons?i=nestjs,nodejs,ts,kafka,postgres,redis,docker,jest,graphql,pnpm&perline=10)](https://skillicons.dev)

## Architecture

### Services

- `api-gateway` (`3000`): Public HTTP entrypoint, Swagger docs, JWT guard, rate limiting
- `auth-service` (`3001`): Register/login/profile and token validation
- `events-service` (`3003`): Event lifecycle (draft, publish, cancel)
- `tickets-service` (`3004`): Purchase, cancel, check-in, organizer ticket views
- `notifications-service` (`3006`): Kafka consumer for email notifications

### Infrastructure

- Kafka + Zookeeper
- PostgreSQL
- Redis
- MailHog (email testing UI)
- Kafka UI (debugging topics/messages)

## Project Structure

```text
apps/
  api-gateway/
  auth-service/
  events-service/
  tickets-service/
  notifications-service/
libs/
  common/     # DTOs, filters, interceptors, constants, logging
  database/   # Drizzle + schemas + DB module
  kafka/      # Kafka constants/module/service
```

## Quick Start (Docker)

### 1) Install dependencies

```bash
pnpm install
```

### 2) Start full stack

```bash
docker compose up --build
```

### 3) Useful local URLs

- API Gateway: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api/docs`
- Kafka UI: `http://localhost:8080`
- MailHog UI: `http://localhost:8025`

## Run Services Locally (without Docker app containers)

If you only want infra in Docker (Kafka/Postgres/Redis/MailHog), start those and run services from source:

```bash
docker compose up -d zookeeper kafka postgres redis mailhog kafka-ui
```

Then run each service in a separate terminal:

```bash
pnpm nest start api-gateway --watch
pnpm nest start auth-service --watch
pnpm nest start events-service --watch
pnpm nest start tickets-service --watch
pnpm nest start notifications-service --watch
```

## Environment Variables

Main variables used by services:

```env
NODE_ENV=development
JWT_SECRET=change_me

# API Gateway
AUTH_SERVICE_URL=http://auth-service:3001
EVENTS_SERVICE_URL=http://events-service:3003
TICKETS_SERVICE_URL=http://tickets-service:3004
REDIS_HOST=redis
REDIS_PORT=6379

# Domain services
DATABASE_URL=postgres://nestKafka:nestKafka_password@postgres:5432/nestKafka_db
KAFKA_BROKER=kafka:29092

# Notifications
SMTP_HOST=mailhog
SMTP_PORT=1025
```

## API Overview

All gateway routes are prefixed with `/api`.

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/profile` (Bearer token)

### Events

- `GET /api/events`
- `GET /api/events/my-events` (Bearer token)
- `GET /api/events/:id`
- `POST /api/events` (Bearer token)
- `PUT /api/events/:id` (Bearer token)
- `POST /api/events/:id/publish` (Bearer token)
- `POST /api/events/:id/cancel` (Bearer token)

### Tickets

- `GET /api/tickets/my-tickets` (Bearer token)
- `GET /api/tickets/:id` (Bearer token)
- `GET /api/tickets/event/:eventId` (Bearer token)
- `POST /api/tickets/purchase` (Bearer token)
- `POST /api/tickets/check-in` (Bearer token)
- `POST /api/tickets/:id/cancel` (Bearer token)

## Development Commands

```bash
# Build all apps/libs
pnpm run build

# Lint
pnpm run lint

# Unit tests
pnpm run test

# E2E (gateway config)
pnpm run test:e2e

# Coverage
pnpm run test:cov
```

## Security Notes

- JWT-based authentication is enabled at gateway and validated before protected operations
- Input validation uses Nest `ValidationPipe` with `whitelist: true`
- UUID parsing (`ParseUUIDPipe`) is used on identifier params to reduce invalid input risk
- Database access is implemented via Drizzle ORM/query builder, which helps prevent SQL injection by parameterizing queries
- Keep `JWT_SECRET` and database credentials out of source control (use environment variables/secrets manager)

## Troubleshooting

- If services cannot connect to Kafka, ensure broker is reachable at `kafka:29092` inside Docker network and `localhost:9093` from host.
- If emails are not received, verify `mailhog` is running and check `http://localhost:8025`.
- If auth fails with 401, verify `JWT_SECRET` consistency between gateway and auth service.

## License

This project is currently marked as `UNLICENSED` in `package.json`.
