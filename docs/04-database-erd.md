# MeetNear — Database Design (PostgreSQL 16 + PostGIS)

Conventions: UUID v7 primary keys (`uuid` type, generated in app), `created_at` / `updated_at timestamptz NOT NULL DEFAULT now()`, soft delete via `deleted_at timestamptz` where noted (🗑️), all times stored in UTC. Migrations managed by Flyway (`backend/src/main/resources/db/migration/V{n}__*.sql`).

```mermaid
erDiagram
  users ||--|| profiles : has
  users ||--o{ user_interests : picks
  interests ||--o{ user_interests : ""
  activity_categories ||--o{ interests : groups
  cities ||--o{ profiles : "home city"
  cities ||--o{ activities : in
  cities ||--o{ communities : in
  users ||--o{ activities : hosts
  activity_categories ||--o{ activities : categorises
  communities ||--o{ activities : "optionally owns"
  activities ||--o{ activity_members : has
  users ||--o{ activity_members : joins
  activities ||--o{ join_requests : receives
  users ||--o{ join_requests : sends
  communities ||--o{ community_members : has
  users ||--o{ community_members : joins
  activities ||--o{ messages : "group chat"
  users ||--o{ messages : sends
  users ||--o{ notifications : receives
  activities ||--o{ reviews : about
  users ||--o{ reviews : writes
  users ||--o{ reports : files
  users ||--o{ blocked_users : blocks
  users ||--o{ uploaded_media : uploads
  users ||--o{ audit_logs : "actor"
  users ||--o{ refresh_tokens : owns
```

## Tables

### users 🗑️
| column | type | notes |
|---|---|---|
| id | uuid PK | |
| email | citext UNIQUE NOT NULL | |
| phone | varchar(15) UNIQUE NULL | E.164; never exposed publicly |
| password_hash | varchar(255) NOT NULL | Argon2id |
| email_verified_at, phone_verified_at | timestamptz NULL | |
| role | varchar(20) NOT NULL DEFAULT 'USER' | USER / MODERATOR / ADMIN |
| status | varchar(20) NOT NULL DEFAULT 'ACTIVE' | ACTIVE / SUSPENDED / DELETED |
| last_login_at | timestamptz | |

### profiles
`user_id uuid PK FK→users`, `full_name`, `username citext UNIQUE`, `avatar_media_id FK→uploaded_media`, `bio varchar(500)`, `city_id FK→cities`, `preferred_language varchar(5) DEFAULT 'en'`, `profile_visibility` (PUBLIC/MEMBERS/PRIVATE), `activity_history_visibility`, `location_sharing` (OFF/CITY/APPROX), `hosted_count int`, `attended_count int`, `rating_avg numeric(2,1)`, `rating_count int`.

### interests / user_interests
`interests(id, slug UNIQUE, name, category_id FK)`; `user_interests(user_id, interest_id, PK(user_id, interest_id))`.

### cities
`id`, `name`, `slug UNIQUE`, `state`, `state_code`, `country_code DEFAULT 'IN'`, `centroid geography(Point,4326)`, `tier smallint`, `timezone DEFAULT 'Asia/Kolkata'`, `is_featured bool`. GiST index on `centroid`; trigram index on `name` for search. Seeded from an open dataset of Indian cities/towns (not limited to launch cities).

### activity_categories
`id`, `slug UNIQUE`, `name`, `name_hi`, `icon`, `image_url`, `sort_order`, `is_active`.

### activities 🗑️
| column | type | notes |
|---|---|---|
| id | uuid PK | |
| host_id | uuid FK→users | |
| community_id | uuid FK→communities NULL | |
| category_id | uuid FK→activity_categories | |
| city_id | uuid FK→cities | |
| title | varchar(120) | |
| description | text | ≤ 5,000 chars |
| cover_media_id | uuid FK→uploaded_media | |
| venue_name | varchar(160) | |
| venue_address | varchar(300) | public venue only |
| meeting_point | varchar(300) | may be members-only |
| location | geography(Point,4326) NOT NULL | GiST index |
| starts_at, ends_at | timestamptz | CHECK ends_at > starts_at |
| timezone | varchar(40) DEFAULT 'Asia/Kolkata' | |
| min_participants | smallint ≥ 1 | |
| max_participants | smallint ≤ 500 | CHECK max ≥ min |
| participant_count | smallint DEFAULT 1 | host counts; CHECK ≤ max_participants |
| fee_paise | integer DEFAULT 0 | INR in paise |
| visibility | PUBLIC / PRIVATE | |
| join_mode | AUTO / APPROVAL | |
| rules, cancellation_policy | text | |
| status | DRAFT / PUBLISHED / CANCELLED / COMPLETED / REMOVED | |
| search_vector | tsvector GENERATED | GIN index |

Indexes: `(status, starts_at)`, `(city_id, starts_at)`, `(category_id, starts_at)`, GiST `(location)`, GIN `(search_vector)`.

### activity_members
`id`, `activity_id FK`, `user_id FK`, `role` (HOST/MEMBER), `status` (JOINED/LEFT/REMOVED), `joined_at`, `last_read_message_id`. **UNIQUE(activity_id, user_id)**.

### join_requests
`id`, `activity_id`, `user_id`, `message varchar(300)`, `status` (PENDING/APPROVED/DECLINED/CANCELLED), `decided_by`, `decided_at`. **Partial UNIQUE(activity_id, user_id) WHERE status = 'PENDING'**.

### communities 🗑️ / community_members
`communities(id, slug UNIQUE, name, description, cover_media_id, city_id, category_id, owner_id, visibility, member_count, ...)`; `community_members(community_id, user_id, role OWNER/ADMIN/MEMBER, joined_at, PK(community_id,user_id))`.

### messages
`id`, `activity_id FK` (group = activity), `sender_id FK`, `type` (TEXT/IMAGE/ANNOUNCEMENT/SYSTEM), `body varchar(4000)`, `media_id`, `created_at`, `edited_at`, `deleted_at`. Index `(activity_id, created_at DESC)`.

### notifications
`id`, `user_id`, `type`, `title`, `body`, `link`, `data jsonb`, `read_at`, `created_at`. Index `(user_id, read_at, created_at DESC)`. Plus `notification_preferences(user_id, type, in_app bool, push bool, email bool)` and `device_tokens(user_id, fcm_token UNIQUE, platform)`.

### reviews
`id`, `activity_id`, `reviewer_id`, `reviewee_id`, `rating smallint CHECK 1..5`, `comment`, UNIQUE(activity_id, reviewer_id, reviewee_id).

### reports
`id`, `reporter_id`, `target_type` (USER/ACTIVITY/COMMUNITY/MESSAGE), `target_id uuid`, `reason` enum, `details`, `status` (OPEN/IN_REVIEW/ACTIONED/DISMISSED), `assigned_to`, `resolution_note`, `resolved_at`.

### blocked_users
`blocker_id`, `blocked_id`, `created_at`, PK(blocker_id, blocked_id), CHECK(blocker_id <> blocked_id).

### uploaded_media
`id`, `owner_id`, `s3_key UNIQUE`, `content_type`, `size_bytes`, `width`, `height`, `status` (PENDING/READY/REJECTED), `moderation_status`.

### audit_logs (append-only)
`id`, `actor_id`, `action`, `target_type`, `target_id`, `metadata jsonb`, `ip inet`, `created_at`. No UPDATE/DELETE grants for the app role.

### refresh_tokens / verification_codes
`refresh_tokens(id, user_id, token_hash UNIQUE, family_id, expires_at, revoked_at, user_agent)`; `verification_codes(id, user_id, channel EMAIL/PHONE, purpose, code_hash, expires_at, attempts, consumed_at)`.

## Integrity guarantees

- **No duplicate membership:** UNIQUE constraints above.
- **No overbooking:** join runs in one transaction: `SELECT … FROM activities WHERE id=? FOR UPDATE` → check capacity → insert member → `participant_count = participant_count + 1`; the `CHECK` constraint is the last line of defence.
- **Blocks enforced** in discovery, chat and membership queries via `NOT EXISTS` on `blocked_users`.

## Example nearby query

```sql
SELECT a.*, ST_Distance(a.location, ST_MakePoint(:lng, :lat)::geography) AS distance_m
FROM activities a
WHERE a.status = 'PUBLISHED' AND a.visibility = 'PUBLIC' AND a.deleted_at IS NULL
  AND a.starts_at > now()
  AND ST_DWithin(a.location, ST_MakePoint(:lng, :lat)::geography, :radius_m)
ORDER BY distance_m, a.starts_at
LIMIT :limit OFFSET :offset;
```
