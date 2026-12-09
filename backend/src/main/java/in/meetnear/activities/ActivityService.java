package in.meetnear.activities;

import in.meetnear.activities.ActivityDtos.ActivityDetail;
import in.meetnear.activities.ActivityDtos.ActivityInput;
import in.meetnear.activities.ActivityDtos.ActivitySummary;
import in.meetnear.activities.ActivityDtos.GroupDetail;
import in.meetnear.activities.ActivityDtos.GroupMember;
import in.meetnear.activities.ActivityDtos.MemberPreview;
import in.meetnear.activities.ActivityDtos.Viewer;
import in.meetnear.audit.AuditService;
import in.meetnear.catalog.CategoryRepository;
import in.meetnear.catalog.CityRepository;
import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import in.meetnear.common.ratelimit.RateLimiter;
import in.meetnear.communities.CommunityService;
import in.meetnear.media.MediaService;
import in.meetnear.users.User;
import in.meetnear.users.UserRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ActivityService {

    static final Duration MIN_LEAD = Duration.ofMinutes(15);
    static final Duration MAX_AHEAD = Duration.ofDays(365);
    static final Duration MAX_LENGTH = Duration.ofDays(14);

    private final ActivityRepository activities;
    private final ActivityMemberRepository members;
    private final JoinRequestRepository requests;
    private final ActivityQueries queries;
    private final UserRepository users;
    private final CategoryRepository categories;
    private final CityRepository cities;
    private final CommunityService communities;
    private final MediaService media;
    private final RateLimiter rateLimiter;
    private final AuditService audit;
    private final JdbcClient jdbc;
    private final Clock clock;
    private final in.meetnear.auth.EmailVerificationPolicy emailVerification;

    ActivityService(ActivityRepository activities, ActivityMemberRepository members, JoinRequestRepository requests, ActivityQueries queries,
                    UserRepository users, CategoryRepository categories, CityRepository cities, CommunityService communities,
                    MediaService media, RateLimiter rateLimiter, AuditService audit, JdbcClient jdbc, Clock clock,
                    in.meetnear.auth.EmailVerificationPolicy emailVerification) {
        this.activities = activities;
        this.members = members;
        this.requests = requests;
        this.queries = queries;
        this.users = users;
        this.categories = categories;
        this.cities = cities;
        this.communities = communities;
        this.media = media;
        this.rateLimiter = rateLimiter;
        this.audit = audit;
        this.jdbc = jdbc;
        this.clock = clock;
        this.emailVerification = emailVerification;
    }

    // ------------------------------------------------------------------ create / update / cancel

    /**
     * Creates and publishes an activity with the host as its first member.
     * Retrying with the same idempotency key returns the activity created the first time.
     */
    @Transactional
    public UUID create(UUID hostId, ActivityInput in, UUID idempotencyKey) {
        if (idempotencyKey != null) {
            Optional<Activity> existing = activities.findByHostIdAndIdempotencyKey(hostId, idempotencyKey);
            if (existing.isPresent()) return existing.get().getId();
        }
        User host = users.findById(hostId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
        if (emailVerification.required() && !host.isEmailVerified()) throw new ApiException(ErrorCode.EMAIL_NOT_VERIFIED);
        rateLimiter.hit("create-activity:" + hostId, 20, Duration.ofDays(1));

        Instant now = clock.instant();
        validate(hostId, in, now, null);
        Activity a = new Activity(hostId, idempotencyKey, false);
        a.apply(in, in.cityId(), in.categoryId(), in.communityId());
        try {
            activities.saveAndFlush(a);
        } catch (DataIntegrityViolationException e) {
            // Two identical submissions raced; the other one won.
            return activities.findByHostIdAndIdempotencyKey(hostId, idempotencyKey).map(Activity::getId).orElseThrow(() -> e);
        }
        members.save(new ActivityMember(a.getId(), hostId, ActivityMember.Role.HOST, now));
        audit.record(hostId, "ACTIVITY_CREATED", "ACTIVITY", a.getId(), Map.of(), null);
        return a.getId();
    }

    @Transactional
    public void update(UUID hostId, UUID id, ActivityInput in) {
        Activity a = activities.lockById(id).filter(x -> !x.isDeleted()).orElseThrow(() -> notFound());
        if (!a.getHostId().equals(hostId)) throw new ApiException(ErrorCode.FORBIDDEN, "Only the host can edit this activity");
        Instant now = clock.instant();
        if (a.getStatus() != Activity.Status.PUBLISHED || !a.getStartsAt().isAfter(now)) {
            throw new ApiException(ErrorCode.ACTIVITY_CLOSED, "Activities can't be edited after they start or are cancelled");
        }
        validate(hostId, in, now, a);
        if (in.maxParticipants() < a.getParticipantCount()) {
            throw ApiException.invalid("maxParticipants", a.getParticipantCount() + " people have already joined — the limit can't be lower than that");
        }
        a.apply(in, in.cityId(), in.categoryId(), in.communityId());
        audit.record(hostId, "ACTIVITY_UPDATED", "ACTIVITY", id, Map.of(), null);
        // Members are notified of time/place changes once notifications ship (Phase 5).
    }

    @Transactional
    public void cancel(UUID hostId, UUID id) {
        Activity a = activities.lockById(id).filter(x -> !x.isDeleted()).orElseThrow(() -> notFound());
        if (!a.getHostId().equals(hostId)) throw new ApiException(ErrorCode.FORBIDDEN, "Only the host can cancel this activity");
        if (a.getStatus() != Activity.Status.PUBLISHED) throw new ApiException(ErrorCode.ACTIVITY_CLOSED, "This activity is already closed");
        a.cancel();
        jdbc.sql("UPDATE join_requests SET status = 'CANCELLED', updated_at = now() WHERE activity_id = :id AND status = 'PENDING'").param("id", id).update();
        audit.record(hostId, "ACTIVITY_CANCELLED", "ACTIVITY", id, Map.of(), null);
    }

    private void validate(UUID hostId, ActivityInput in, Instant now, Activity existing) {
        categories.findById(in.categoryId()).filter(c -> c.isActive())
                .orElseThrow(() -> ApiException.invalid("categoryId", "Choose a category from the list"));
        var city = cities.findById(in.cityId()).orElseThrow(() -> ApiException.invalid("cityId", "Choose a city from the list"));
        double lat = in.location().lat();
        double lng = in.location().lng();
        // India's bounding box; the venue must be a real place in India.
        if (lat < 6 || lat > 37.6 || lng < 68 || lng > 97.5) throw ApiException.invalid("location", "Pick a location in India");
        double km = distanceKm(lat, lng, city.getLatitude(), city.getLongitude());
        if (km > 150) throw ApiException.invalid("location", "The pin is " + Math.round(km) + " km from " + city.getName() + " — choose the right city or move the pin");
        if (existing == null || !in.startsAt().equals(existing.getStartsAt())) {
            if (in.startsAt().isBefore(now.plus(MIN_LEAD))) throw ApiException.invalid("startsAt", "Start at least 15 minutes from now");
        }
        if (in.startsAt().isAfter(now.plus(MAX_AHEAD))) throw ApiException.invalid("startsAt", "Activities can be planned up to a year ahead");
        if (!in.endsAt().isAfter(in.startsAt())) throw ApiException.invalid("endsAt", "End time must be after the start time");
        if (Duration.between(in.startsAt(), in.endsAt()).compareTo(MAX_LENGTH) > 0) throw ApiException.invalid("endsAt", "Activities can last up to 14 days");
        if (in.minParticipants() > in.maxParticipants()) throw ApiException.invalid("minParticipants", "Minimum can't be more than the maximum");
        if (in.timezone() != null && !in.timezone().isBlank()) {
            try {
                ZoneId.of(in.timezone());
            } catch (Exception e) {
                throw ApiException.invalid("timezone", "Unknown timezone");
            }
        }
        if (in.coverMediaId() != null) media.requireOwned(in.coverMediaId(), hostId, "ACTIVITY_COVER", "coverMediaId");
        if (in.communityId() != null && !communities.isMember(in.communityId(), hostId)) {
            throw ApiException.invalid("communityId", "Join the community before hosting in it");
        }
    }

    static double distanceKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
    }

    // ------------------------------------------------------------------ reads

    /** Detail as `viewerId` may see it. Private, draft or removed activities are only visible to their group. */
    @Transactional(readOnly = true)
    public ActivityDetail detail(UUID id, Optional<UUID> viewerId) {
        Activity a = activities.findById(id).filter(x -> !x.isDeleted()).orElseThrow(() -> notFound());
        ActivitySummary summary = queries.summaryById(id).orElseThrow(() -> notFound());
        boolean isHost = viewerId.map(a.getHostId()::equals).orElse(false);
        boolean isMember = isHost || viewerId.flatMap(v -> members.findByActivityIdAndUserId(id, v)).map(ActivityMember::isJoined).orElse(false);
        boolean publiclyVisible = a.getVisibility() == Activity.Visibility.PUBLIC
                && (a.getStatus() == Activity.Status.PUBLISHED || a.getStatus() == Activity.Status.CANCELLED || a.getStatus() == Activity.Status.COMPLETED);
        if (!publiclyVisible && !isMember) throw notFound();

        String pending = viewerId.flatMap(v -> requests.findByActivityIdAndUserIdAndStatus(id, v, JoinRequest.Status.PENDING))
                .map(r -> "PENDING").orElse(null);
        Viewer viewer = viewer(a, viewerId.isPresent(), isHost, isMember, pending);
        List<MemberPreview> previews = jdbc.sql("""
                SELECT m.user_id, p.full_name FROM activity_members m JOIN profiles p ON p.user_id = m.user_id
                WHERE m.activity_id = :id AND m.status = 'JOINED' AND m.role = 'MEMBER' ORDER BY m.joined_at LIMIT 50""")
                .param("id", id).query((rs, n) -> new MemberPreview(rs.getObject("user_id", UUID.class), shortName(rs.getString("full_name")), null)).list();

        var row = jdbc.sql("SELECT description, venue_address, meeting_point, min_participants, rules, cancellation_policy FROM activities WHERE id = :id")
                .param("id", id).query((rs, n) -> new Object[] {
                        rs.getString(1), rs.getString(2), rs.getString(3), rs.getInt(4),
                        List.of((String[]) rs.getArray(5).getArray()), rs.getString(6)}).single();
        var community = a.getCommunityId() == null ? null : communities.ref(a.getCommunityId()).orElse(null);
        return new ActivityDetail(summary, (String) row[0], (String) row[1], isMember ? (String) row[2] : null, (Integer) row[3],
                a.getVisibility(), castList(row[4]), (String) row[5], previews, community, viewer);
    }

    private Viewer viewer(Activity a, boolean signedIn, boolean isHost, boolean isMember, String pending) {
        Instant now = clock.instant();
        String reason = null;
        if (isHost) reason = "HOST";
        else if (isMember) reason = "MEMBER";
        else if (pending != null) reason = "PENDING";
        else if (a.getStatus() == Activity.Status.CANCELLED) reason = "CANCELLED";
        else if (!a.isOpenForJoining(now)) reason = "CLOSED";
        else if (a.isDemo()) reason = "DEMO";
        else if (a.isFull()) reason = "FULL";
        return new Viewer(signedIn, isHost, isMember, pending, reason == null, reason);
    }

    /** Group page: members only. */
    @Transactional(readOnly = true)
    public GroupDetail group(UUID id, UUID userId) {
        ActivityDetail detail = detail(id, Optional.of(userId));
        if (!detail.viewer().isMember()) throw new ApiException(ErrorCode.FORBIDDEN, "Only members can open this group");
        List<GroupMember> list = jdbc.sql("""
                SELECT m.user_id, p.full_name, m.role, m.joined_at, (u.phone_verified_at IS NOT NULL) AS verified
                FROM activity_members m JOIN profiles p ON p.user_id = m.user_id JOIN users u ON u.id = m.user_id
                WHERE m.activity_id = :id AND m.status = 'JOINED' ORDER BY (m.role = 'HOST') DESC, m.joined_at""")
                .param("id", id)
                .query((rs, n) -> new GroupMember(rs.getObject("user_id", UUID.class), rs.getString("full_name"), null, rs.getString("role"),
                        rs.getBoolean("verified"), rs.getTimestamp("joined_at").toInstant()))
                .list();
        return new GroupDetail(detail, list);
    }

    /** Host's raw input for the edit form. */
    @Transactional(readOnly = true)
    public ActivityInput editable(UUID id, UUID hostId) {
        Activity a = activities.findById(id).filter(x -> !x.isDeleted()).orElseThrow(() -> notFound());
        if (!a.getHostId().equals(hostId)) throw new ApiException(ErrorCode.FORBIDDEN, "Only the host can edit this activity");
        return jdbc.sql("""
                SELECT title, description, category_id, city_id, community_id, cover_media_id, venue_name, venue_address, meeting_point,
                       latitude, longitude, starts_at, ends_at, timezone, min_participants, max_participants, fee_paise, visibility, join_mode,
                       rules, cancellation_policy FROM activities WHERE id = :id""")
                .param("id", id)
                .query((rs, n) -> new ActivityInput(rs.getString("title"), rs.getString("description"), rs.getObject("category_id", UUID.class),
                        rs.getObject("city_id", UUID.class), rs.getObject("community_id", UUID.class), rs.getObject("cover_media_id", UUID.class),
                        rs.getString("venue_name"), rs.getString("venue_address"), rs.getString("meeting_point"),
                        new in.meetnear.catalog.CatalogDtos.GeoPoint(rs.getDouble("latitude"), rs.getDouble("longitude")),
                        rs.getTimestamp("starts_at").toInstant(), rs.getTimestamp("ends_at").toInstant(), rs.getString("timezone"),
                        rs.getInt("min_participants"), rs.getInt("max_participants"), rs.getInt("fee_paise"),
                        Activity.Visibility.valueOf(rs.getString("visibility")), Activity.JoinMode.valueOf(rs.getString("join_mode")),
                        List.of((String[]) rs.getArray("rules").getArray()), rs.getString("cancellation_policy")))
                .single();
    }

    @SuppressWarnings("unchecked")
    private static List<String> castList(Object o) {
        return (List<String>) o;
    }

    /** "Priya Sharma" → "Priya S." — lists and previews never show full surnames. */
    public static String shortName(String full) {
        if (full == null) return "";
        String[] parts = full.trim().split("\\s+");
        if (parts.length == 1) return parts[0];
        String last = parts[parts.length - 1];
        return parts[0] + " " + Character.toUpperCase(last.charAt(0)) + ".";
    }

    static ApiException notFound() {
        return new ApiException(ErrorCode.NOT_FOUND, "Activity not found");
    }
}
