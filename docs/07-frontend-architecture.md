# MeetNear — Frontend Component Architecture

```
frontend/
├── app/                         # Routes only — thin; compose features
│   ├── (marketing)/             # /, /about, /how-it-works, /safety, /contact, /privacy, /terms
│   ├── (public)/                # /discover, /activities, /communities, /cities
│   ├── (auth)/                  # /login, /register, /forgot-password
│   ├── (app)/                   # authenticated shell: /dashboard, /map, /create-activity …
│   ├── admin/                   # admin shell
│   ├── layout.tsx               # fonts, theme, providers
│   ├── sitemap.ts · robots.ts · not-found.tsx · error.tsx
├── components/
│   ├── ui/                      # design-system primitives (Button, Input, Badge, Card, Skeleton…)
│   ├── layout/                  # SiteHeader, MobileNav, SiteFooter, Container, Section, Logo
│   └── shared/                  # cross-feature pieces (EmptyState, ErrorState, DemoBadge, ThemeToggle)
├── features/                    # feature modules — UI + hooks + schemas per domain
│   ├── activities/              # ActivityCard, ActivityDetail, JoinButton, create wizard
│   ├── discovery/               # filters, results, map view
│   ├── communities/
│   ├── auth/
│   ├── profile/
│   ├── chat/
│   ├── notifications/
│   └── admin/
├── hooks/                       # generic hooks (useDebounce, useMediaQuery, useGeolocation)
├── lib/                         # utils (cn, formatters), config, query client, i18n
├── services/                    # data access — the ONLY place that knows about HTTP or mocks
│   ├── http/                    # fetch client, error mapping, HTTP implementations
│   ├── mock/                    # mock implementations + demo data (isDemo: true)
│   └── index.ts                 # picks implementation by NEXT_PUBLIC_API_MODE
├── types/                       # domain + API types
├── styles/globals.css           # tokens, base styles
└── public/
```

## Layering rules

```
app (routes) ──► features ──► components/ui, components/shared
     │               │
     └──────────────►├──► hooks (TanStack Query wrappers) ──► services ──► http | mock
                     └──► types, lib
```

1. **Routes are thin.** A `page.tsx` fetches (server) or mounts a feature container (client) and sets metadata.
2. **Features never call `fetch`.** They use `services/*` via query hooks (`useActivities(filters)`).
3. **`components/ui` has no domain knowledge.** `features/*` can depend on `ui`; never the reverse.
4. **Services expose interfaces** (`ActivityService`, `CategoryService` …). `services/index.ts` returns `mock` or `http` implementation. Swapping to the real backend is a config change.
5. **Server Components by default**; `"use client"` only for interactivity (filters, forms, map, chat).
6. **Forms:** Zod schema in `features/<x>/schemas.ts`, used by RHF and by server validation in route handlers.
7. **State:** server state → TanStack Query; URL state (filters, page, view) → search params; ephemeral UI state → component state. No global store unless needed (Zustand if so).

## Key components

| Component | Location | Notes |
|---|---|---|
| `SiteHeader` | layout | sticky, translucent blur after scroll, desktop nav + auth buttons, mobile sheet |
| `SiteFooter` | layout | link columns, socials, "App coming soon" |
| `HeroSearch` | features/discovery | activity query + city combobox → `/discover?q=&city=` |
| `ActivityCard` | features/activities | image, category, title, venue/city, date-time, distance, slots meter, fee, host chip, CTA, DemoBadge |
| `FiltersPanel` | features/discovery | category, date, distance, price, slots; drawer on mobile; URL-synced |
| `ResultsList` / `MapView` | features/discovery | same query, synchronised selection |
| `JoinButton` | features/activities | handles auth redirect, AUTO vs APPROVAL, optimistic count |
| `CreateActivityWizard` | features/activities/create | 6 steps, RHF + Zod per step, draft autosave |
| `ChatRoom` | features/chat | STOMP client, virtualised list |

## Data flow example: Discover

URL `?q=cricket&city=patna&date=today&page=2` → `useDiscoverFilters()` parses with Zod → `useActivities(filters)` (TanStack Query key `['activities', filters]`) → `activityService.list(filters)` → mock filters in memory **or** HTTP `GET /api/v1/activities?...` → `Paginated<ActivitySummary>` → `ResultsList`.
