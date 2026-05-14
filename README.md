# Payment Provider Backend

A production-grade payment provider backend built with **NestJS**, **TypeScript**, and **PostgreSQL**. Supports user registration, secure card storage with PCI-DSS–compliant tokenization, payment processing via a mock bank API, transaction state machine with retry logic, and full production-readiness features.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [API Documentation](#api-documentation)
- [Database Design](#database-design)
- [Security & Compliance](#security--compliance)
- [Transaction State Machine](#transaction-state-machine)
- [Retry Mechanism](#retry-mechanism)
- [Production Readiness](#production-readiness)
- [Testing](#testing)
- [Project Structure](#project-structure)

---

## Architecture Overview

The system follows a **modular monolith** architecture where each domain (auth, cards, payments, bank, retry, metrics) is a self-contained NestJS module with clear boundaries.

```
┌──────────────────────────────────────────────────────────────┐
│                     API Gateway Layer                         │
│  ┌──────────┐ ┌────────────┐ ┌──────────────┐ ┌───────────┐ │
│  │ Auth     │ │ Cards      │ │ Payments     │ │ Metrics   │ │
│  │Controller│ │Controller  │ │Controller    │ │Controller │ │
│  └────┬─────┘ └─────┬──────┘ └──────┬───────┘ └─────┬─────┘ │
├───────┼─────────────┼────────────────┼───────────────┼───────┤
│       │    Service Layer             │               │       │
│  ┌────┴─────┐ ┌─────┴──────┐ ┌──────┴───────┐       │       │
│  │ Auth     │ │ Cards      │ │ Payments     │       │       │
│  │ Service  │ │ Service    │ │ Service      │       │       │
│  └────┬─────┘ └─────┬──────┘ └──┬────┬──────┘       │       │
│       │             │           │    │               │       │
│       │             │      ┌────┘    └────┐          │       │
│       │             │ ┌────┴────┐ ┌───────┴──────┐   │       │
│       │             │ │ Retry   │ │ State        │   │       │
│       │             │ │ Service │ │ Machine      │   │       │
│       │             │ └────┬────┘ └──────────────┘   │       │
│       │             │      │                         │       │
│       │             │ ┌────┴────────────┐            │       │
│       │             │ │ Mock Bank       │            │       │
│       │             │ │ Service         │            │       │
│       │             │ └─────────────────┘            │       │
├───────┼─────────────┼────────────────────────────────┼───────┤
│                     Data Layer                               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────────┐  │
│  │ Users    │ │ Cards    │ │Trans-    │ │ Transaction    │  │
│  │          │ │(encrypted│ │actions   │ │ History        │  │
│  │          │ │ at rest) │ │          │ │ (audit trail)  │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────────────┘  │
│                    PostgreSQL                                │
└──────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

| Decision | Rationale |
|---|---|
| **Modular monolith** | Clean boundaries without microservice overhead |
| **PostgreSQL** | ACID transactions critical for payment integrity |
| **TypeORM** | Migration-based schema management, decorator-driven entities |
| **AES-256-GCM** | Authenticated encryption for card data at rest |
| **Opaque UUID tokens** | Non-reversible card references for payments |
| **State machine in code** | Explicit, testable transition rules |

---

## Tech Stack

- **Runtime**: Node.js + TypeScript (strict mode)
- **Framework**: NestJS 11
- **Database**: PostgreSQL 16 (via TypeORM)
- **Authentication**: JWT + Passport
- **Encryption**: AES-256-GCM (Node.js crypto)
- **Validation**: class-validator + class-transformer
- **Testing**: Jest + Supertest
- **Security**: Helmet, CORS, rate limiting (@nestjs/throttler)

---

## Getting Started

### Prerequisites

- Node.js 18+ 
- Docker & Docker Compose (for PostgreSQL)
- npm

### Installation

```bash
# 1. Clone the repository
git clone <repo-url>
cd payment-provider

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your values (defaults work for local dev)

# 4. Start PostgreSQL
docker-compose up -d

# 5. Start the development server
npm run start:dev
```

The API will be available at `http://localhost:3000/api`

### Quick Verification

```bash
# Health check
curl http://localhost:3000/api/health

# Register a user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecureP@ss1",
    "firstName": "John",
    "lastName": "Doe"
  }'

# Use the returned accessToken for authenticated requests
```

---

## API Documentation

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | ❌ | Register a new user |
| POST | `/api/auth/login` | ❌ | Login and receive JWT |

### Card Management

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/cards` | ✅ | Add a payment card |
| GET | `/api/cards` | ✅ | List user's cards (masked) |
| DELETE | `/api/cards/:id` | ✅ | Deactivate a card |

### Payments

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/payments` | ✅ | Initiate a payment |
| GET | `/api/payments/:id` | ✅ | Get transaction details + history |
| GET | `/api/payments` | ✅ | List transactions (paginated) |

### System

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/metrics` | ❌ | System metrics |
| GET | `/api/health` | ❌ | Health check |

### Example: Complete Payment Flow

```bash
# 1. Register
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test@1234","firstName":"Test","lastName":"User"}' \
  | jq -r '.accessToken')

# 2. Add a card
CARD_TOKEN=$(curl -s -X POST http://localhost:3000/api/cards \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"cardNumber":"4111111111111111","cardholderName":"Test User","expiryMonth":"12","expiryYear":"2030","cvv":"123"}' \
  | jq -r '.token')

# 3. Make a payment
curl -X POST http://localhost:3000/api/payments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"cardToken\":\"$CARD_TOKEN\",\"amount\":99.99,\"currency\":\"USD\",\"description\":\"Test payment\",\"idempotencyKey\":\"$(uuidgen)\"}"

# 4. Check metrics
curl http://localhost:3000/api/metrics
```

---

## Database Design

### Entity Relationship Diagram

```
┌─────────────┐       ┌──────────────┐       ┌──────────────────┐
│   users     │       │    cards     │       │  transactions    │
├─────────────┤       ├──────────────┤       ├──────────────────┤
│ id (PK)     │──┐    │ id (PK)      │──┐    │ id (PK)          │
│ email (UQ)  │  │    │ user_id (FK) │  │    │ user_id (FK)     │
│ password    │  ├───>│ encrypted_   │  ├───>│ card_id (FK)     │
│  _hash      │  │    │  card_number │  │    │ idempotency_key  │
│ first_name  │  │    │ card_number_ │  │    │  (UQ)            │
│ last_name   │  │    │  last_four   │  │    │ status (enum)    │
│ created_at  │  │    │ cardholder_  │  │    │ amount           │
│ updated_at  │  │    │  name        │  │    │ currency         │
└─────────────┘  │    │ expiry_month │  │    │ description      │
                 │    │ expiry_year  │  │    │ authorization_   │
                 │    │ encrypted_   │  │    │  code            │
                 │    │  cvv         │  │    │ error_code       │
                 │    │ card_brand   │  │    │ error_message    │
                 │    │ token (UQ)   │  │    │ retry_count      │
                 │    │ is_active    │  │    │ metadata (JSONB) │
                 │    │ created_at   │  │    │ created_at       │
                 │    │ updated_at   │  │    │ updated_at       │
                 │    └──────────────┘  │    └──────┬───────────┘
                 │                      │           │
                 │                      │    ┌──────┴───────────┐
                 └──────────────────────┘    │ transaction_     │
                                             │  history         │
                                             ├──────────────────┤
                                             │ id (PK)          │
                                             │ transaction_id   │
                                             │  (FK)            │
                                             │ from_status      │
                                             │ to_status        │
                                             │ reason           │
                                             │ metadata (JSONB) │
                                             │ created_at       │
                                             └──────────────────┘
```

### Key Design Choices

- **`encrypted_card_number`**: AES-256-GCM encrypted, never returned in API responses
- **`card_number_last_four`**: Stored in plain text for display only
- **`token`**: Opaque `tok_<uuid>` format, unique index
- **`idempotency_key`**: Unique constraint prevents duplicate payment processing
- **`transaction_history`**: Append-only audit trail of all state changes
- **`metadata` (JSONB)**: Flexible field for correlation IDs and debugging data

---

## Security & Compliance

### PCI-DSS Considerations

| Requirement | Implementation |
|---|---|
| **Encrypt cardholder data at rest** | AES-256-GCM with key from env var |
| **Mask PAN when displayed** | Only last 4 digits stored in plain text |
| **Never store CVV after authorization** | CVV encrypted (in production: not stored at all) |
| **Protect encryption keys** | Key loaded from environment (production: HSM/KMS) |
| **Unique identification** | UUID-based IDs, no sequential integers |
| **Input validation** | class-validator on all endpoints |
| **No sensitive data in logs** | Card numbers, CVVs, passwords never logged |
| **SQL injection protection** | TypeORM parameterized queries |

### Authentication & Authorization

- **bcrypt** password hashing (12 salt rounds)
- **JWT** bearer token authentication
- Card ownership verified on every payment (token must belong to the requesting user)
- Global rate limiting to prevent brute force attacks

---

## Transaction State Machine

```
INITIATED ──→ PROCESSING ──→ AUTHORIZED ──→ CAPTURED ✓
                  │
                  ├──→ FAILED ✗
                  │
                  └──→ RETRYING ──→ PROCESSING (retry loop)
                                       │
                                       └──→ FAILED ✗ (after max retries)
```

### State Descriptions

| State | Description |
|---|---|
| `INITIATED` | Payment request received, card token validated |
| `PROCESSING` | Bank API call in progress |
| `AUTHORIZED` | Bank approved the transaction |
| `CAPTURED` | Payment successfully captured (terminal) |
| `FAILED` | Payment failed (terminal) |
| `RETRYING` | Transient error detected, retrying |

### State Transition Rules

- Only defined transitions are allowed (enforced at application level)
- Invalid transitions throw `BadRequestException`
- Every transition is recorded in `transaction_history` with timestamp and reason

---

## Retry Mechanism

### Retry Strategy

- **Algorithm**: Exponential backoff with jitter
- **Formula**: `delay = min(500ms × 2^attempt + random(0, 500ms), 10000ms)`
- **Max retries**: 3 attempts

### Error Classification

| Error | Retryable? | Rationale |
|---|---|---|
| Network timeout | ✅ | Transient network issue |
| Rate limit exceeded | ✅ | Temporary throttling |
| HTTP 5xx | ✅ | Server-side transient error |
| Connection error | ✅ | Infrastructure issue |
| Insufficient funds | ❌ | Business rule — won't change on retry |
| Invalid card | ❌ | Permanent card issue |
| Card expired | ❌ | Permanent card issue |
| Declined by issuer | ❌ | Business decision |
| HTTP 4xx (except 429) | ❌ | Client error |

---

## Production Readiness

### Idempotency

- Every payment request requires an `idempotencyKey`
- If a payment with the same key exists for the same user, the cached response is returned
- Prevents duplicate charges on network retries or user double-clicks
- Protected against race conditions via PostgreSQL unique constraint

### Rate Limiting

- Global: 100 requests per minute per IP (configurable)
- Returns `429 Too Many Requests` when exceeded
- Implemented via `@nestjs/throttler`

### Observability

#### Structured Logging

Every log entry includes:
```json
{
  "timestamp": "2024-01-01T12:00:00.000Z",
  "level": "INFO",
  "service": "payment-provider",
  "eventType": "PAYMENT_CAPTURED",
  "correlationId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "user-uuid",
  "transactionId": "txn-uuid",
  "duration": "1247ms"
}
```

#### Correlation ID

- Generated per request (UUID v4)
- Passed via `X-Correlation-ID` header (or auto-generated)
- Included in all logs and response headers

#### Metrics Endpoint

`GET /api/metrics` returns:
```json
{
  "totalTransactions": 1542,
  "successfulTransactions": 1310,
  "failedTransactions": 232,
  "successRate": 84.95,
  "averageResponseTimeMs": 1247.3,
  "transactionsByStatus": { "CAPTURED": 1310, "FAILED": 232 },
  "failureBreakdown": { "INSUFFICIENT_FUNDS": 120, "NETWORK_TIMEOUT": 30 },
  "uptime": "2d 14h 32m"
}
```

### Mock Bank API

Simulates real card network behavior:

| Outcome | Probability |
|---|---|
| Success (returns auth code) | 85% |
| Insufficient funds | 8% |
| Invalid card | 2% |
| Card expired | 2% |
| Network timeout | 2% |
| Rate limit exceeded | 1% |

Response times are randomized between 100ms–3000ms.

---

## Testing

### Unit Tests (72 tests)

```bash
npm run test
```

Tests cover:
- ✅ Luhn algorithm validation (valid/invalid cards, edge cases)
- ✅ AES-256-GCM encryption (roundtrip, key mismatch, tamper detection)
- ✅ Transaction state machine (valid/invalid transitions, terminal states)
- ✅ Mock bank error classification (retryable vs permanent)
- ✅ Auth service (registration, login, duplicate email, wrong password)
- ✅ Cards service (creation, Luhn check, expiry, deletion, token lookup)
- ✅ Retry service (immediate success, permanent fail, retry + success, max retries)

### E2E Tests

```bash
# Requires running PostgreSQL
docker-compose up -d
npm run test:e2e
```

Tests cover:
- Full registration → login → add card → payment flow
- Idempotency (duplicate key returns same response)
- Invalid card rejection (Luhn)
- Unauthorized access (401)
- Card ownership validation (403)
- Metrics and health endpoints

---

## Project Structure

```
src/
├── main.ts                              # Bootstrap, global config
├── app.module.ts                        # Root module
├── config/
│   └── app.config.ts                    # Typed environment config
├── common/
│   ├── decorators/
│   │   └── current-user.decorator.ts    # @CurrentUser() decorator
│   ├── filters/
│   │   └── global-exception.filter.ts   # Consistent error responses
│   ├── interceptors/
│   │   ├── correlation-id.interceptor.ts # Request tracing
│   │   └── logging.interceptor.ts       # Structured JSON logging
│   └── utils/
│       ├── encryption.util.ts           # AES-256-GCM encrypt/decrypt
│       └── luhn.util.ts                 # Card validation + brand detection
├── modules/
│   ├── auth/                            # Registration + Login + JWT
│   ├── users/                           # User entity + service
│   ├── cards/                           # Card CRUD + tokenization
│   ├── payments/                        # Payment processing + state machine
│   ├── bank/                            # Mock bank API
│   ├── retry/                           # Exponential backoff retry
│   ├── metrics/                         # System metrics endpoint
│   └── health/                          # Health check
test/
├── unit/                                # 72 unit tests
│   ├── luhn.util.spec.ts
│   ├── encryption.util.spec.ts
│   ├── transaction-state.machine.spec.ts
│   ├── mock-bank.service.spec.ts
│   ├── auth.service.spec.ts
│   ├── cards.service.spec.ts
│   └── retry.service.spec.ts
└── e2e/                                 # End-to-end integration tests
    └── payments.e2e-spec.ts
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | Environment mode |
| `PORT` | `3000` | Server port |
| `API_PREFIX` | `api` | Global API prefix |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USERNAME` | `postgres` | PostgreSQL username |
| `DB_PASSWORD` | `postgres` | PostgreSQL password |
| `DB_DATABASE` | `payment_provider` | Database name |
| `JWT_SECRET` | — | JWT signing secret |
| `JWT_EXPIRATION` | `24h` | JWT token expiry |
| `CARD_ENCRYPTION_KEY` | — | 256-bit hex key for AES-256-GCM |
| `THROTTLE_TTL` | `60000` | Rate limit window (ms) |
| `THROTTLE_LIMIT` | `100` | Max requests per window |
