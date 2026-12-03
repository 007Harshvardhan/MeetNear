# MeetNear — System Architecture

## 1. Overview

```mermaid
flowchart LR
  subgraph Clients
    Web["Next.js web app<br/>(SSR + RSC)"]
    Mobile["Future mobile apps"]
  end
  subgraph Edge
    CDN["CDN / Vercel or CloudFront"]
  end
  subgraph Backend["Spring Boot modular monolith (Java 21)"]
    API["REST /api/v1"]
    WS["WebSocket /ws (STOMP)"]
    Modules["auth · users · profiles · activities · discovery · groups · membership · chat · notifications · reviews · moderation · payments · admin"]
  end
  AI["AI service<br/>(FastAPI, optional)"]
  PG[("PostgreSQL 16 + PostGIS")]
  Redis[("Redis<br/>cache · rate limit · pub/sub")]
  S3[("AWS S3<br/>media")]
  FCM["Firebase Cloud Messaging"]
  Maps["Mapbox / MapLibre tiles + geocoding"]
  SMS["SMS OTP provider"]

  Web --> CDN --> API
  Web <--> WS
  Mobile --> API
  API --> Modules
  WS --> Modules
  Modules --> PG
  Modules --> Redis
  Modules --> S3
  Modules --> FCM
  Modules --> SMS
  Modules -. "recommendations / NL search (fail-open)" .-> AI
  AI --> PG
  Web --> Maps
```

## 2. Principles

1. **Frontend and backend are independent deployables.** The frontend only talks to the backend through `frontend/services/*` — no DB access from React, no business logic in components.
2. **Modular monolith first.** Each backend module owns its package, entities, and service interface; cross-module calls go through public service interfaces or domain events — never another module's repositories. Modules can be extracted later (chat and notifications are the most likely candidates).
3. **API-first.** OpenAPI (springdoc) is the contract. Frontend types mirror it in `frontend/types/api.ts` (later generated with `openapi-typescript`).
4. **AI is optional.** Discovery, search and ranking work with SQL + PostGIS alone. The AI service is called with a timeout and the backend falls back to rule-based ranking.
5. **Swappable data layer on the frontend.** Every service has a `mock` and an `http` implementation selected by `NEXT_PUBLIC_API_MODE`. Mock data is flagged `isDemo: true` and rendered with a "Demo" badge.

## 3. Frontend architecture

- **Next.js App Router**, React Server Components for public pages (SEO + fast first paint), client components only where interactive.
- **TanStack Query** for client-side server state (caching, retries, optimistic joins).
- **React Hook Form + Zod** for forms; Zod schemas shared between form validation and API response parsing.
- **Tailwind CSS v4 + shadcn/ui-style primitives** (owned in `components/ui`), Lucide icons, Framer Motion for restrained transitions.
- **Auth:** backend sets `httpOnly`, `Secure`, `SameSite=Lax` cookies for access + refresh tokens. The frontend never stores tokens in `localStorage`. A Next.js route handler proxies `/api/*` to the backend in production so cookies are first-party.
- **i18n:** message catalogues in `frontend/lib/i18n/messages/{en,hi}.json`; locale from user preference → cookie → `Accept-Language`.

## 4. Backend architecture (Spring Boot 3.x, Java 21)

```
com.meetnear
├── common        # error model, pagination, security utils, auditing base entity
├── auth          # register, login, refresh, logout, verification, password reset
├── users         # account, roles, status (active/suspended)
├── profiles      # profile, interests, privacy settings
├── activities    # CRUD, categories, schedule, location
├── discovery     # nearby/map/recommended queries (PostGIS)
├── groups        # activity groups + communities
├── membership    # join, leave, join requests, capacity
├── chat          # STOMP over WebSocket, messages, read receipts
├── notifications # in-app + FCM, preferences
├── reviews
├── moderation    # reports, blocks, suspensions, audit log
├── payments      # Razorpay orders/webhooks (later)
└── admin         # admin-only endpoints, analytics aggregates
```

- **Security:** Spring Security, stateless JWT (RS256), 15-min access token, 30-day rotating refresh token stored hashed in DB (reuse detection → revoke family). Passwords hashed with Argon2id (BCrypt fallback). Method-level `@PreAuthorize` + resource checks (membership, ownership).
- **Rate limiting:** Bucket4j backed by Redis on auth, OTP, join, report and message endpoints.
- **Capacity / overbooking:** `SELECT … FOR UPDATE` on the activity row inside the join transaction, plus a `CHECK (participant_count <= max_participants)` constraint and `UNIQUE(activity_id, user_id)` on members.
- **Real-time:** STOMP over WebSocket; `CONNECT` frames authenticated with the access token; subscription interceptor verifies group membership. Redis pub/sub relays messages between instances.
- **Errors:** RFC 9457 `application/problem+json` everywhere.
- **Observability:** structured JSON logs, Micrometer → Prometheus, OpenTelemetry traces, Sentry for both apps.

## 5. AI service (Python FastAPI)

Endpoints: `/recommendations`, `/search/parse` (NL → structured filters), `/describe` (activity description draft), `/risk-score`. Reads a read-only replica / feature tables. Uses open-source embeddings by default; paid LLMs are optional and behind feature flags.

## 6. Location & privacy

- Activities store a `geography(Point,4326)` for the public venue; indexed with GiST.
- Users can browse by city (city centroid) or by one-shot browser geolocation; the coordinate is sent with the query only and never persisted unless the user saves a "home area" (stored at city/locality precision).
- API returns distance rounded to 0.1 km; never another user's coordinates.

## 7. Deployment

- Docker images for `frontend`, `backend`, `ai-service`. `docker-compose.yml` for local dev (Postgres+PostGIS, Redis, MinIO as S3).
- GitHub Actions: lint → typecheck → unit tests → build → Playwright e2e (against compose) → image push.
- Target: AWS (ECS Fargate or EKS later), RDS Postgres with PostGIS, ElastiCache Redis, S3 + CloudFront; frontend on Vercel or ECS. Region `ap-south-1` (Mumbai) for latency and data residency.
