# MeetNear — API Specification (v1)

Base URL: `/api/v1` · JSON · Auth via httpOnly cookies `mn_at` (access, 15 min) / `mn_rt` (refresh, 30 days, rotated), plus a non-secret `mn_session=1` hint; or `Authorization: Bearer` for mobile. Implemented endpoints are marked ✅. Full contract will be served by springdoc at `/swagger-ui` and `/v3/api-docs`.

## Conventions

**Pagination** — `?page=0&size=20` → 
```json
{ "items": [...], "page": 0, "size": 20, "totalItems": 134, "totalPages": 7 }
```
**Errors** — RFC 9457 problem details:
```json
{ "type": "https://meetnear.in/errors/activity-full", "title": "Activity is full",
  "status": 409, "detail": "All 6 spots are taken.", "code": "ACTIVITY_FULL",
  "errors": [{ "field": "maxParticipants", "message": "..." }] }
```
**Money** — integer paise (`feePaise: 10000` = ₹100). **Time** — ISO-8601 UTC with separate `timezone` field. **Idempotency** — `Idempotency-Key` header on create/join/payment POSTs.

## Auth
| Method | Path | Body / notes | Response |
|---|---|---|---|
| POST | `/auth/register` ✅ | `{fullName, email, password, phone?, cityId?}` | 201 `UserMe` + cookies; sends email code |
| POST | `/auth/login` ✅ | `{email, password}` | 200 `UserMe` + cookies · 429 after 5 failures/15 min |
| POST | `/auth/refresh` ✅ | cookie | 204 rotated cookies |
| POST | `/auth/logout` ✅ | | 204, refresh family revoked |
| POST | `/auth/verify-email` ✅ | `{code}` | 200 `UserMe` + refreshed `mn_at` |
| POST | `/auth/verify-email/resend` ✅ | | 202 (5/hour) |
| POST | `/auth/phone/send-otp` ✅ | `{phone}` | 202 |
| POST | `/auth/phone/verify` ✅ | `{phone, code}` | 204 |
| POST | `/auth/password/forgot` ✅ | `{email}` | 202 (always, no enumeration) |
| POST | `/auth/password/reset` ✅ | `{token, newPassword}` | 204 |

## Users & profiles
| Method | Path | Notes |
|---|---|---|
| GET | `/users/me` ✅ | `UserMe` (includes role, verification flags, settings) |
| PUT | `/users/me` ✅ | profile, interests and privacy in one request |
| PUT | `/users/me/interests` | `{interestIds: []}` |
| PUT | `/users/me/privacy` | visibility settings |
| GET | `/users/{id}` ✅ | `PublicProfile` — respects visibility & blocks; never email/phone |
| POST | `/users/{id}/block` · DELETE `/users/{id}/block` | |

## Reference data
✅ `GET /categories` · ✅ `GET /interests` · ✅ `GET /cities` · `GET /cities?q=pat&limit=10` · `GET /cities?withStats=true` (adds `upcomingActivities`, `communities` counts)

## Activities
| Method | Path | Notes |
|---|---|---|
| GET | `/activities` ✅ | filters: `q, categorySlug, citySlug, lat, lng, radiusKm, date=today\|tomorrow\|weekend\|week, priceType=FREE\|PAID, maxFeePaise, hasSlots, communityId, sort=date\|distance\|price\|popular, page, size`. Distance is measured from `lat,lng` if given, else from the city centroid; `distanceKm` is null with no origin. Ended activities are excluded. |
| POST | `/activities` ✅ | `CreateActivityRequest`; `status=DRAFT\|PUBLISHED` |
| GET | `/activities/{id}` ✅ | `ActivityDetail`; `meetingPoint` null unless member/public; `viewer` block: `{isMember, joinRequestStatus, canJoin}` |
| PUT | `/activities/{id}` ✅ | host only; time/location change notifies members |
| DELETE | `/activities/{id}` ✅ | host → cancel (soft), notifies members |
| POST | `/activities/{id}/join` ✅ | AUTO → 200 `{status:"JOINED"}`; APPROVAL → 202 `{status:"PENDING"}`; 409 `ACTIVITY_FULL` / `ALREADY_MEMBER` |
| POST | `/activities/{id}/leave` ✅ | 204 |
| GET | `/activities/{id}/members` | members only |
| GET | `/activities/{id}/join-requests` ✅ | host only |
| POST | `/activities/{id}/join-requests/{reqId}/approve\|decline` ✅ | host only |
| POST | `/activities/{id}/reviews` | after `ends_at`, attendees only |
| GET | `/me/activities?when=upcoming\|past` ✅ | returns `myRole` HOST/MEMBER/PENDING | |

## Also implemented in Phase 4
`GET /activities/{id}/edit` ✅ (host's raw input) · `GET /groups/{id}` ✅ (members only) · `GET /communities` ✅ · `GET /communities/{idOrSlug}` ✅ · `POST /communities/{idOrSlug}/join\|leave` ✅ · `POST /media` ✅ (multipart) · `GET /media/{id}` ✅ · `GET /geo/search?q=&citySlug=` ✅

## Discovery
| Method | Path | Notes |
|---|---|---|
| GET | `/discovery/nearby` | `lat,lng,radiusKm,categoryId?` |
| GET | `/discovery/map` | `bbox=minLng,minLat,maxLng,maxLat&zoom=` → points or clusters |
| GET | `/discovery/recommended` | personalised; falls back to popular-nearby |
| GET | `/search` | global: `q` → `{activities, communities, cities, categories}` |

## Groups & communities
`GET /groups` (my activity groups) · `GET /groups/{id}` · `GET /groups/{id}/messages?before=&size=` · `GET /communities` · `POST /communities` · `GET /communities/{id}` · `POST /communities/{id}/join` · `POST /communities/{id}/leave` · `GET /communities/{id}/members` · `GET /communities/{id}/activities`

## Chat (WebSocket, STOMP at `/ws`)
- `SEND /app/groups/{id}/messages` `{type, body, mediaId?, clientId}`
- `SUBSCRIBE /topic/groups/{id}` — messages, joins, announcements, activity updates
- `SEND /app/groups/{id}/read` `{lastMessageId}` → read receipts
- Server verifies membership on SUBSCRIBE and SEND.

## Notifications
`GET /notifications?unreadOnly=` · `POST /notifications/{id}/read` · `POST /notifications/read-all` · `GET|PUT /notifications/preferences` · `POST /devices` `{fcmToken, platform}`

## Media
`POST /media/uploads` `{contentType, sizeBytes}` → presigned S3 PUT URL (JPEG/PNG/WebP ≤ 5 MB) · `POST /media/{id}/complete`

## Contact
`POST /contact` `{name, email, topic, message}` → 202 (rate-limited, no account needed)

## Moderation
`POST /reports` `{targetType, targetId, reason, details}` (rate-limited)

## Admin (`ROLE_ADMIN` / `ROLE_MODERATOR`)
`GET /admin/stats` · `GET /admin/users?q=&status=` · `POST /admin/users/{id}/suspend|reinstate` · `GET /admin/activities` · `POST /admin/activities/{id}/remove` · `GET|POST|PUT /admin/categories` · `GET /admin/reports?status=` · `PATCH /admin/reports/{id}` · `GET /admin/analytics?metric=&from=&to=` · `GET /admin/audit-logs`

## Core types (excerpt)
```ts
type ActivitySummary = {
  id: string; title: string; category: Category; coverImageUrl: string;
  city: { id: string; name: string; state: string }; venueName: string;
  startsAt: string; endsAt: string; timezone: string;
  distanceKm: number | null; participantCount: number; maxParticipants: number;
  feePaise: number; joinMode: "AUTO" | "APPROVAL";
  host: { id: string; name: string; avatarUrl: string | null; verified: boolean; rating: number | null };
  isDemo?: boolean;
};
```
