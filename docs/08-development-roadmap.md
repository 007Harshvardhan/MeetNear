# MeetNear — Development Roadmap

Each phase ends with: typecheck + lint + tests green, manual verification in the browser (desktop + mobile width), docs updated.

| Phase | Scope | Exit criteria |
|---|---|---|
| **1. Foundation** ✅ done | Monorepo layout, Next.js (App Router, TS strict), Tailwind v4 tokens, fonts, theme (light/dark), UI primitives, header/footer/layout, service layer with mock/http switch, domain types, docker-compose for infra, env example, README | `npm run build` passes; landing shell renders in both themes and at 375 px |
| **2. Public website** ✅ done | Landing (hero, categories, how-it-works, trending, communities, cities, safety, CTA), About, How it works, Safety, Contact, Legal, `/discover` with working filters/sort/pagination, `/activities/[id]`, communities pages, cities | Filters verified; Lighthouse ≥ 90 perf/a11y/SEO on landing (mobile) |
| **3. Authentication** ✅ done | Spring Boot skeleton (modules, Flyway V1, security, problem+json), auth endpoints, Next.js auth pages + middleware + session hook, profile view/edit | Register → verify → login → protected route → logout E2E test |
| **4. Core product** ✅ done | Create-activity wizard + media upload, activities/discovery APIs with PostGIS, join/leave + join requests with capacity locks, my-activities, groups | Concurrency test: 50 parallel joins never exceed capacity |
| **5. Advanced** | Map page (MapLibre + clustering), WebSocket chat, notifications + FCM, reviews, report/block, communities CRUD, Hindi | Chat authorisation tests; notifications delivered |
| **6. Administration** | Admin shell, stats, user mgmt, activity moderation, reports queue, categories, analytics (real data only), audit logs | Non-admin gets 403 on every admin endpoint |
| **7. Production** | Playwright suite, perf budget, SEO (sitemap, JSON-LD), a11y audit, security review (OWASP), CI/CD, AWS infra (Terraform), monitoring | All P0 flows covered by E2E; zero critical findings |
| **8. AI service** | FastAPI recommendations, NL search parsing, description helper, risk scoring — all optional/fail-open | Discovery works with AI service stopped |

## Phase 1 checklist

- [x] Repository inspected (empty — greenfield)
- [x] Planning docs (this folder)
- [x] Root: README, .gitignore, .env.example, docker-compose (Postgres+PostGIS, Redis, MinIO)
- [x] `frontend/` Next.js + TS strict + Tailwind + ESLint
- [x] Design tokens + fonts + dark mode
- [x] UI primitives: Button, Badge, Card, Input, Skeleton, Container
- [x] Layout: SiteHeader (sticky + mobile menu), SiteFooter, Logo, ThemeToggle
- [x] Service layer scaffold with mock implementation + demo labelling
- [x] Build + lint + browser verification

**Phase 1 notes:** a hero + demo "Activities with spots open" section was added to `/` to exercise the service layer end-to-end. Nav links to Phase 2 routes (e.g. `/discover`) currently show the branded 404 page.

## Phase 2 checklist

- [x] Landing: hero + city search, 12 category tiles, how it works, trending, communities, cities, trust & safety, final CTA
- [x] `/discover`: text search (debounced), city picker, one-shot "Near me" (rounded to ~1 km, never stored), category/date/distance/price/spots filters, sort, pagination, URL-synced, loading/empty/error states, mobile filter sheet
- [x] `/activities` (SSR, category tabs, pagination) and `/activities/[id]` (details, map preview, rules, cancellation, host, members, safety notice, report, JSON-LD, sticky mobile join bar)
- [x] `/communities` (GET-form filters, works without JS) and `/communities/[id]` (upcoming activities, recurring, guidelines, join)
- [x] `/cities` (featured + browse by state)
- [x] `/about`, `/how-it-works` (+FAQ), `/safety` (+guidelines, emergency numbers), `/contact`, `/privacy`, `/terms` (marked as drafts)
- [x] `/login`, `/register`, `/forgot-password` UI with validation and `next` preservation
- [x] Middleware guard for authenticated/admin routes, `robots.txt`, `sitemap.xml` (demo content excluded)
- [x] 70 unit tests; manual browser verification desktop + 375 px, light + dark

**Phase 2 notes**
- Join / report / join-community buttons send users to log in with the return path preserved (`?next=/activities/x?join=1`). Phase 3 resumes the action after sign-in.
- In mock mode, sign-in, sign-up, password reset and contact show an explicit "backend not connected — nothing was sent" error rather than a fake success.
- The list/map toggle on `/discover` arrives with the map page in Phase 5; activity pages already show an OpenStreetMap preview of the public venue.
- Legal pages are drafts and need legal review before launch.

## Phase 3 checklist

- [x] Spring Boot **4.2** backend (chosen over 3.x, whose free support ended June 2026), Java 21, modular packages
- [x] Flyway V1 (accounts, profiles, reference data, refresh tokens, one-time codes, append-only audit log) and V2 (cities, categories, interests)
- [x] Register, login, logout, refresh rotation with reuse detection, email verification, phone OTP, forgot/reset password
- [x] Argon2id, RS256 JWT, httpOnly cookies, Origin check, rate limits, per-account lockout, problem+json errors, Swagger
- [x] `/users/me` (read/update incl. interests & privacy), public profiles respecting visibility, `/cities` `/categories` `/interests`
- [x] Web: same-origin API proxy, silent refresh (client and middleware), session-aware header with account menu
- [x] Web pages: dashboard, profile, profile edit (privacy + phone verification), verify email, reset password, signed-in redirects
- [x] Tests: 25 backend (JUnit/Mockito + Testcontainers), 85 frontend unit, Playwright E2E (register → verify → protected → logout → login, profile edit, password reset) on desktop and mobile

**Phase 3 notes**
- Activities and communities are still demo data. Signed-in users see "Demo — can't be joined"; the join API comes in Phase 4.
- "Report" links go to the safety contact form until in-app moderation (Phase 5). The contact form itself is still not connected.
- `/create-activity` shows an honest "opens soon" page until the wizard ships in Phase 4.
- Before production: real JWT keys, `COOKIE_SECURE=true`, an SMS provider, and a Redis-backed rate limiter.

## Phase 4 checklist

- [x] Flyway V3: communities, activities (PostGIS point kept in sync by trigger), activity_members, join_requests, media purpose; capacity/uniqueness constraints in the database
- [x] Activities API: create (verified email, idempotency key), edit, cancel, detail with viewer permissions (meeting point members-only), host-only edit view
- [x] Discovery: radius + distance sort from a point or city centre, city, category, IST date ranges, price, spots left, text, community, paging — same semantics as the old mock
- [x] Membership: join (AUTO) / request (APPROVAL) / approve / decline / leave / withdraw, row-locked; **50 parallel joins never overbook** (exit criterion, tested)
- [x] Communities: list, detail by slug or id, join/leave; city stats; demo-data seeder (`DEMO_DATA=true`)
- [x] Media upload validated by bytes, venue search via Nominatim proxy; public pages tolerate expired tokens
- [x] Web: content on the real API, viewer-aware Join/Request/Leave/Withdraw, host tools (requests, edit, cancel), community join/leave
- [x] Web: 6-step create/edit wizard (Leaflet map picker, venue search, cover upload, IST scheduling, local draft autosave, retry-safe publish, server errors mapped to the right step)
- [x] Web: My activities, My groups, group page (members only), dashboard "Coming up", account menu links
- [x] Tests: 37 backend (12 new activity integration tests), 97 frontend unit, 13 Playwright runs incl. a two-person host/joiner flow

**Phase 4 notes**
- Paid activities show the fee; collection is at the venue until payments (Razorpay) ship.
- Group chat, notifications for edits/cancellations, and the `/map` page are Phase 5.
- Venue search uses OpenStreetMap's public Nominatim and tile servers — development only; swap for a paid provider before launch.
- `/discover` still ships ~196 KB JS because the mock data module is bundled even in http mode; splitting it out is a Phase 7 performance task.
