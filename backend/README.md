# MeetNear backend

Spring Boot 4.2 · Java 21 · PostgreSQL 16 + PostGIS · Flyway. A modular monolith: each top-level package under `in.meetnear` is a module that other modules use only through its public service.

| Module | Package | Status |
|---|---|---|
| Common (errors, security, rate limiting, mail/SMS) | `common` | ✅ |
| Authentication | `auth` | ✅ register, login, refresh rotation, logout, email & phone verification, password reset |
| Users & profiles | `users` | ✅ `/users/me`, public profiles with privacy |
| Reference data | `catalog` | ✅ cities, categories, interests |
| Audit log | `audit` | ✅ append-only (DB trigger) |
| Activities & discovery | `activities` | ✅ create/edit/cancel, PostGIS search (radius, distance sort, city, date in IST, price, slots, text), detail with viewer permissions |
| Membership & groups | `activities` | ✅ join / request / approve / decline / leave, row-locked capacity, group page (members only), my activities |
| Communities | `communities` | ✅ list, detail (id or slug), join/leave |
| Media | `media` | ✅ image upload validated by content (JPEG/PNG/WebP ≤ 5 MB), served with immutable caching; filesystem storage in dev |
| Places | `geo` | ✅ venue search proxied to OpenStreetMap Nominatim (1 req/s, cached) |
| Demo data | `demo` | ✅ `DEMO_DATA=true` seeds labelled sample activities/communities, rolling relative to today |
| Chat, notifications, reviews, moderation, payments, admin | — | Phases 5–6 |

## Run locally

Requires Java 21+ and Docker.

```bash
docker compose up -d postgres mailpit   # from the repo root
```

```bash
./mvnw spring-boot:run                  # http://localhost:8080
```

- **Swagger UI:** http://localhost:8080/swagger-ui.html (OpenAPI JSON at `/v3/api-docs`)
- **Emails** (verification codes, reset links) land in Mailpit: http://localhost:8025
- **SMS** codes are written to the backend log as `[DEV SMS — not actually sent]` until a provider is configured.
- Postgres is exposed on host port **5440** (avoids clashing with a locally installed Postgres).

## Docker

```bash
docker build -t meetnear-backend .
```

The image runs as a non-root user and is tuned for 512 MB containers. See [../docs/deploy-render.md](../docs/deploy-render.md) for the Render setup.

## Tests

```bash
./mvnw test     # unit tests
./mvnw verify   # + integration tests (*IT) against a real PostGIS container via Testcontainers — needs Docker
```

`AuthFlowIT` covers the full auth lifecycle, refresh-token theft detection, expiry, lockout, password reset, phone uniqueness, profile privacy, origin checks and rate limits, using a controllable clock.

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `DB_URL` or `DB_HOST`/`DB_PORT`/`DB_NAME`, plus `DB_USER` / `DB_PASSWORD` | local compose DB | |
| `MAIL_MODE` | `smtp` | `log` writes emails (with codes) to the log instead of sending — previews only |
| `FRONTEND_URL` | `http://localhost:3000` | used in emailed links |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | comma-separated; cookie-authenticated unsafe requests from other origins get 403 |
| `JWT_SECRET` | empty | ≥ 32 bytes → HS256 signing (single-instance hosts like Render generate it) |
| `JWT_PRIVATE_KEY_PATH` / `JWT_PUBLIC_KEY_PATH` | empty | RS256 key pair (PKCS#8 / X.509 PEM); one of these two options is **required in production**, otherwise an ephemeral dev key is used |
| `COOKIE_SECURE` | `false` | **`true` in production** |
| `COOKIE_DOMAIN` | empty | set when the API and web app share a parent domain |
| `MAIL_HOST` / `MAIL_PORT` / `MAIL_USERNAME` / `MAIL_PASSWORD` / `MAIL_FROM` | Mailpit | e.g. Amazon SES SMTP in production |
| `RATE_LIMIT_REGISTER_PER_HOUR` | 30 | per IP — generous because of carrier-grade NAT on Indian mobile networks |
| `RATE_LIMIT_LOGIN_PER_IP` | 60 | per IP per 15 min; per-account lockout (5 failures / 15 min) is separate |
| `RATE_LIMIT_FORGOT_PER_HOUR` | 20 | password-reset requests per IP (per-email limit of 3/hour is separate) |
| `DEMO_DATA` | `false` | `true` seeds demo content for local development/previews — **never in production** |
| `MEDIA_DIR` | `~/.meetnear/media` | filesystem storage for uploads in development |
| `NOMINATIM_URL` / `GEO_USER_AGENT` | public OSM instance | the public instance is for development only (1 req/s); use a paid or self-hosted geocoder in production |

## Security model (summary)

- **Passwords:** Argon2id via `DelegatingPasswordEncoder` (hashes are upgraded on login if parameters change).
- **Access token:** RS256 JWT, 15 min, in the httpOnly `mn_at` cookie (mobile: `Authorization: Bearer`).
- **Refresh token:** opaque 256-bit, stored only as SHA-256, rotated on every use, in httpOnly `mn_rt`. Reusing a rotated token (outside a 30 s two-tab grace window) revokes the whole token family. Password reset revokes all sessions.
- **`mn_session`:** a non-secret, JS-readable `1` so the web app knows whether to ask for the session. Never used for authorisation.
- **CSRF:** SameSite=Lax cookies, JSON-only API, and an Origin check on state-changing requests.
- **Enumeration:** login and forgot-password give identical responses for unknown accounts; login spends the same hashing time either way.
- **Errors:** RFC 9457 problem+json with a stable `code` (see `ErrorCode`). No stack traces.
- **Audit:** logins, failures, verification, resets and token-reuse events are written to `audit_logs`, which the database makes append-only.

### Capacity and concurrency

Joining, approving and leaving lock the activity row (`SELECT … FOR UPDATE`) for the transaction, and the database enforces `participant_count ≤ max_participants`, one membership per user per activity, and one pending request per user per activity. `ActivityFlowIT.fiftyParallelJoinsNeverOverbook` fires 50 simultaneous joins at a 10-person activity: exactly 9 succeed.

### Known limits (tracked)

- The rate limiter is in-memory; switch to Redis (Bucket4j) before running more than one instance.
- `LoggingSmsSender` must be replaced with a real provider (MSG91/Twilio) before launch.
- Media storage is filesystem-only for now; the S3 implementation of `MediaStorage` lands with deployment (Phase 7).
- Members aren't notified when a host edits time/place or cancels yet — notifications are Phase 5.
- Profile photos (avatars) reuse the media module but aren't wired into the profile form yet.
