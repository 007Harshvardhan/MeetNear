-- MeetNear schema, part 3: communities, activities, membership, join requests.
-- Integrity rules that must hold even under concurrent requests live here, not only in Java:
--   * one membership row per (activity, user) and per (community, user)
--   * at most one PENDING join request per (activity, user)
--   * participant_count can never exceed max_participants (joins also lock the activity row)

-- Demo content is clearly flagged so the UI can label it and production can exclude it.
ALTER TABLE users ADD COLUMN is_demo boolean NOT NULL DEFAULT false;

-- ---------------------------------------------------------------- communities
CREATE TABLE communities (
    id              uuid PRIMARY KEY,
    slug            varchar(100) NOT NULL UNIQUE,
    name            varchar(100) NOT NULL,
    tagline         varchar(160) NOT NULL,
    description     text         NOT NULL,
    cover_image_url varchar(500),
    cover_media_id  uuid REFERENCES uploaded_media (id),
    city_id         uuid         NOT NULL REFERENCES cities (id),
    category_id     uuid         NOT NULL REFERENCES activity_categories (id),
    owner_id        uuid         NOT NULL REFERENCES users (id),
    visibility      varchar(10)  NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'PRIVATE')),
    interests       text[]       NOT NULL DEFAULT '{}',
    guidelines      text[]       NOT NULL DEFAULT '{}',
    recurring       jsonb        NOT NULL DEFAULT '[]'::jsonb,
    member_count    integer      NOT NULL DEFAULT 0 CHECK (member_count >= 0),
    is_demo         boolean      NOT NULL DEFAULT false,
    created_at      timestamptz  NOT NULL DEFAULT now(),
    updated_at      timestamptz  NOT NULL DEFAULT now(),
    deleted_at      timestamptz
);
CREATE INDEX communities_city_idx ON communities (city_id) WHERE deleted_at IS NULL;
CREATE INDEX communities_category_idx ON communities (category_id) WHERE deleted_at IS NULL;
CREATE INDEX communities_name_trgm_idx ON communities USING gin (name gin_trgm_ops);

CREATE TABLE community_members (
    community_id uuid        NOT NULL REFERENCES communities (id) ON DELETE CASCADE,
    user_id      uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role         varchar(10) NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('OWNER', 'ADMIN', 'MEMBER')),
    joined_at    timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (community_id, user_id)
);
CREATE INDEX community_members_user_idx ON community_members (user_id);

-- ---------------------------------------------------------------- activities
CREATE TABLE activities (
    id                  uuid PRIMARY KEY,
    host_id             uuid         NOT NULL REFERENCES users (id),
    community_id        uuid REFERENCES communities (id),
    category_id         uuid         NOT NULL REFERENCES activity_categories (id),
    city_id             uuid         NOT NULL REFERENCES cities (id),
    title               varchar(120) NOT NULL,
    description         text         NOT NULL CHECK (char_length(description) <= 5000),
    cover_image_url     varchar(500),
    cover_media_id      uuid REFERENCES uploaded_media (id),
    venue_name          varchar(160) NOT NULL,
    venue_address       varchar(300) NOT NULL,
    meeting_point       varchar(300) NOT NULL,
    latitude            double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude           double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    location            geography(Point, 4326) NOT NULL,
    starts_at           timestamptz  NOT NULL,
    ends_at             timestamptz  NOT NULL,
    timezone            varchar(40)  NOT NULL DEFAULT 'Asia/Kolkata',
    min_participants    smallint     NOT NULL CHECK (min_participants >= 1),
    max_participants    smallint     NOT NULL CHECK (max_participants BETWEEN 2 AND 500),
    participant_count   smallint     NOT NULL DEFAULT 1,
    fee_paise           integer      NOT NULL DEFAULT 0 CHECK (fee_paise BETWEEN 0 AND 10000000),
    visibility          varchar(10)  NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'PRIVATE')),
    join_mode           varchar(10)  NOT NULL DEFAULT 'AUTO' CHECK (join_mode IN ('AUTO', 'APPROVAL')),
    rules               text[]       NOT NULL DEFAULT '{}',
    cancellation_policy text         NOT NULL,
    status              varchar(12)  NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED', 'REMOVED')),
    -- Duplicate-submission protection: the client sends the same key when retrying a create.
    idempotency_key     uuid,
    is_demo             boolean      NOT NULL DEFAULT false,
    created_at          timestamptz  NOT NULL DEFAULT now(),
    updated_at          timestamptz  NOT NULL DEFAULT now(),
    deleted_at          timestamptz,
    CONSTRAINT activities_time_order CHECK (ends_at > starts_at),
    CONSTRAINT activities_min_le_max CHECK (min_participants <= max_participants),
    CONSTRAINT activities_capacity CHECK (participant_count BETWEEN 0 AND max_participants),
    CONSTRAINT activities_idempotency_uq UNIQUE (host_id, idempotency_key)
);
CREATE INDEX activities_location_gix ON activities USING gist (location);
CREATE INDEX activities_upcoming_idx ON activities (status, starts_at) WHERE deleted_at IS NULL;
CREATE INDEX activities_city_time_idx ON activities (city_id, starts_at);
CREATE INDEX activities_category_time_idx ON activities (category_id, starts_at);
CREATE INDEX activities_host_idx ON activities (host_id, starts_at DESC);
CREATE INDEX activities_community_idx ON activities (community_id, starts_at) WHERE community_id IS NOT NULL;
CREATE INDEX activities_title_trgm_idx ON activities USING gin (title gin_trgm_ops);

CREATE TABLE activity_members (
    id          uuid PRIMARY KEY,
    activity_id uuid        NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
    user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role        varchar(10) NOT NULL CHECK (role IN ('HOST', 'MEMBER')),
    status      varchar(10) NOT NULL DEFAULT 'JOINED' CHECK (status IN ('JOINED', 'LEFT', 'REMOVED')),
    joined_at   timestamptz NOT NULL DEFAULT now(),
    left_at     timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT activity_members_uq UNIQUE (activity_id, user_id)
);
CREATE INDEX activity_members_user_idx ON activity_members (user_id, status);

CREATE TABLE join_requests (
    id          uuid PRIMARY KEY,
    activity_id uuid         NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
    user_id     uuid         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    message     varchar(300),
    status      varchar(10)  NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'DECLINED', 'CANCELLED')),
    decided_by  uuid REFERENCES users (id),
    decided_at  timestamptz,
    created_at  timestamptz  NOT NULL DEFAULT now(),
    updated_at  timestamptz  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX join_requests_one_pending_uq ON join_requests (activity_id, user_id) WHERE status = 'PENDING';
CREATE INDEX join_requests_activity_idx ON join_requests (activity_id, status, created_at);

-- Media is stored by key (filesystem in development, S3 in production); s3_key keeps its name for compatibility.
ALTER TABLE uploaded_media ADD COLUMN purpose varchar(20) NOT NULL DEFAULT 'ACTIVITY_COVER'
    CHECK (purpose IN ('ACTIVITY_COVER', 'COMMUNITY_COVER', 'AVATAR', 'CHAT'));

-- Keep the PostGIS point in sync with latitude/longitude so application code never builds geography by hand.
CREATE FUNCTION activities_sync_location() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
    RETURN NEW;
END;
$$;
CREATE TRIGGER activities_location_sync BEFORE INSERT OR UPDATE OF latitude, longitude ON activities
    FOR EACH ROW EXECUTE FUNCTION activities_sync_location();
