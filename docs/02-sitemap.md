# MeetNear — Sitemap

Legend: 🌐 public (SSR, indexable) · 🔒 authenticated · 🛡️ admin role · 🚫 noindex

```mermaid
graph TD
  Home["/ Landing"] --> Discover["/discover"]
  Home --> Activities["/activities"]
  Activities --> ActivityDetail["/activities/[id]"]
  Home --> Communities["/communities"]
  Communities --> CommunityDetail["/communities/[id]"]
  Home --> Cities["/cities"]
  Home --> HowItWorks["/how-it-works"]
  Home --> About["/about"]
  Home --> Safety["/safety"]
  Home --> Auth["/login · /register · /forgot-password"]
  Auth --> Dashboard["/dashboard"]
  Dashboard --> Explore["/explore"]
  Dashboard --> Map["/map"]
  Dashboard --> Create["/create-activity"]
  Dashboard --> MyActivities["/my-activities"]
  Dashboard --> MyGroups["/my-groups"]
  MyGroups --> Group["/groups/[id]"]
  Group --> Chat["/groups/[id]/chat"]
  Dashboard --> Notifications["/notifications"]
  Dashboard --> Profile["/profile"]
  Profile --> ProfileEdit["/profile/edit"]
  Dashboard --> Settings["/settings"]
  Settings --> SPrivacy["/settings/privacy"]
  Settings --> SNotif["/settings/notifications"]
  Admin["/admin"] --> AUsers["/admin/users"]
  Admin --> AActivities["/admin/activities"]
  Admin --> AReports["/admin/reports"]
  Admin --> ACategories["/admin/categories"]
  Admin --> AAnalytics["/admin/analytics"]
  Admin --> ASettings["/admin/settings"]
```

## Route table

| Route | Access | Purpose | Route group |
|---|---|---|---|
| `/` | 🌐 | Landing page | `(marketing)` |
| `/about` | 🌐 | Mission, story | `(marketing)` |
| `/how-it-works` | 🌐 | 4-step explainer, FAQ | `(marketing)` |
| `/safety` | 🌐 | Safety guidance, guidelines | `(marketing)` |
| `/contact` | 🌐 | Contact form | `(marketing)` |
| `/privacy`, `/terms` | 🌐 | Legal | `(marketing)` |
| `/discover` | 🌐 | Advanced search + filters, list/map | `(public)` |
| `/activities` | 🌐 | Browse all public activities | `(public)` |
| `/activities/[id]` | 🌐 (private activities 🔒) | Activity detail + join | `(public)` |
| `/communities` | 🌐 | Community directory | `(public)` |
| `/communities/[id]` | 🌐 | Community page | `(public)` |
| `/cities` | 🌐 | City directory → `/discover?city=` | `(public)` |
| `/login`, `/register`, `/forgot-password` | 🌐 🚫 | Auth | `(auth)` |
| `/dashboard` | 🔒 🚫 | Personal home, recommendations | `(app)` |
| `/explore` | 🔒 🚫 | Personalised discovery feed | `(app)` |
| `/map` | 🔒 🚫 | Map discovery | `(app)` |
| `/create-activity` | 🔒 🚫 | 6-step wizard | `(app)` |
| `/my-activities` | 🔒 🚫 | Hosted / joined / pending | `(app)` |
| `/my-groups`, `/groups/[id]`, `/groups/[id]/chat` | 🔒 🚫 (members only) | Groups & chat | `(app)` |
| `/notifications` | 🔒 🚫 | Notification centre | `(app)` |
| `/profile`, `/profile/edit` | 🔒 🚫 | Own profile | `(app)` |
| `/settings/*` | 🔒 🚫 | Account, privacy, notifications | `(app)` |
| `/admin/*` | 🛡️ 🚫 | Admin console | `admin` |

## Protection

- `middleware.ts` checks for the session cookie on `(app)` and `admin` routes and redirects to `/login?next=<path>`.
- Middleware is only a UX guard — **every API call is authorised by the backend** (JWT + role + resource ownership/membership).
- Admin routes additionally require `ROLE_ADMIN` / `ROLE_MODERATOR` from `/users/me`.

## SEO surfaces (planned)

- `/cities/[slug]` and `/discover?city=…&category=…` canonicalised landing pages, e.g. `/cricket-in-patna` style rewrites in Phase 7.
- `sitemap.xml` generated from public activities, communities and cities; private items excluded.
