# MeetNear

**Find your people. Make memories. Live more.**

MeetNear is a location-based social activity platform for India: find people nearby who want to play cricket, trek, ride, eat, or explore — and meet them in real life, safely.

## Repository layout

```
meetnear/
├── frontend/         Next.js 15 (App Router) · TypeScript strict · Tailwind v4 · TanStack Query
├── backend/          Spring Boot 4.2 / Java 21 modular monolith — auth, users, activities, discovery, membership, communities, media
├── ai-service/       FastAPI — optional recommendations & NL search       (Phase 8)
├── infrastructure/   Terraform, deployment                                (Phase 7)
├── tests/            Cross-app Playwright E2E                             (as features land)
├── docs/             PRD, sitemap, architecture, ERD, API, design system, roadmap
└── docker-compose.yml  Postgres+PostGIS, Mailpit, Redis for local dev
```

## Getting started

Requires Node ≥ 20.11, Java 21+ and Docker.

```bash
docker compose up -d postgres mailpit
```

```bash
cd backend && DEMO_DATA=true ./mvnw spring-boot:run   # API on :8080, Swagger at /swagger-ui.html
```

```bash
cd frontend && cp .env.example .env.local && npm install && npm run dev   # http://localhost:3000
```

Verification emails and password-reset links arrive in Mailpit at http://localhost:8025. See [backend/README.md](backend/README.md) for configuration and the security model.

| Script | Purpose |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` (strict, `noUncheckedIndexedAccess`) |
| `npm run lint` | ESLint (Next core-web-vitals + TS) |
| `npm test` | Vitest + React Testing Library |
| `npm run test:e2e` | Playwright against the running stack (desktop + mobile) |

### Mock vs real backend

All data access goes through `frontend/services`, switched per domain:

- `NEXT_PUBLIC_AUTH_MODE=http` — accounts (sign-up, sign-in, profiles) use the Spring Boot backend.
- `NEXT_PUBLIC_API_MODE=http` — activities, communities and discovery use the backend. Start it with `DEMO_DATA=true` to seed clearly-labelled sample content (demo accounts can't sign in; demo activities can't be joined). `mock` runs the site with in-browser demo data and no backend at all.

The browser calls `/api/v1/*` on the web app's own origin; Next.js proxies it to `BACKEND_URL`, so session cookies stay first-party. Components never import a specific implementation.

## Local infrastructure

```bash
docker compose up -d   # Postgres 16 + PostGIS (host port 5440), Mailpit (1025/8025), Redis (6379)
```

## Deploying

A preview of the full stack (database, API and website) deploys to Render from `render.yaml` — see [docs/deploy-render.md](docs/deploy-render.md).

## Documentation

1. [Product requirements](docs/01-product-requirements.md)
2. [Sitemap](docs/02-sitemap.md)
3. [System architecture](docs/03-system-architecture.md)
4. [Database ERD](docs/04-database-erd.md)
5. [API specification](docs/05-api-specification.md)
6. [Design system](docs/06-design-system.md)
7. [Frontend architecture](docs/07-frontend-architecture.md)
8. [Roadmap](docs/08-development-roadmap.md)
