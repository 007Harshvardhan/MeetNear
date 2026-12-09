package in.meetnear.communities;

import in.meetnear.activities.ActivityDtos.CategoryRef;
import in.meetnear.activities.ActivityDtos.HostSummary;
import in.meetnear.activities.ActivityQueries;
import in.meetnear.catalog.CatalogDtos.CityRef;
import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import in.meetnear.common.persistence.Uuid7;
import in.meetnear.common.web.PageResponse;
import in.meetnear.communities.CommunityDtos.CommunityDetail;
import in.meetnear.communities.CommunityDtos.CommunitySummary;
import in.meetnear.communities.CommunityDtos.Recurring;
import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class CommunityService {

    private static final String SELECT = """
            SELECT co.id, co.slug, co.name, co.tagline, co.cover_image_url, co.cover_media_id, co.member_count, co.interests, co.is_demo,
                   co.description, co.guidelines, co.recurring::text AS recurring, co.created_at, co.owner_id,
                   c.id AS cat_id, c.slug AS cat_slug, c.name AS cat_name, c.image_url AS cat_img,
                   ci.id AS city_id, ci.slug AS city_slug, ci.name AS city_name, ci.state AS city_state,
                   p.full_name AS owner_name, (ou.phone_verified_at IS NOT NULL) AS owner_verified, p.rating_avg AS owner_rating
            FROM communities co
            JOIN activity_categories c ON c.id = co.category_id
            JOIN cities ci ON ci.id = co.city_id
            JOIN users ou ON ou.id = co.owner_id
            JOIN profiles p ON p.user_id = co.owner_id
            """;

    private final JdbcClient jdbc;
    private final JsonMapper json;
    private final in.meetnear.media.MediaService media;
    private final in.meetnear.common.ratelimit.RateLimiter rateLimiter;
    private final in.meetnear.audit.AuditService audit;
    private final in.meetnear.auth.EmailVerificationPolicy emailVerification;

    CommunityService(JdbcClient jdbc, JsonMapper json, in.meetnear.media.MediaService media,
                     in.meetnear.common.ratelimit.RateLimiter rateLimiter, in.meetnear.audit.AuditService audit,
                     in.meetnear.auth.EmailVerificationPolicy emailVerification) {
        this.jdbc = jdbc;
        this.json = json;
        this.media = media;
        this.rateLimiter = rateLimiter;
        this.audit = audit;
        this.emailVerification = emailVerification;
    }

    // ------------------------------------------------------------------ create / edit

    /** Creates a public community with the creator as OWNER and first member. Hosting requires a verified email while verification is switched on. */
    @Transactional
    public CommunityDetail create(UUID ownerId, CommunityDtos.CommunityInput in) {
        boolean verified = jdbc.sql("SELECT email_verified_at IS NOT NULL FROM users WHERE id = :u").param("u", ownerId)
                .query(Boolean.class).optional().orElse(false);
        if (emailVerification.required() && !verified) {
            throw new ApiException(ErrorCode.EMAIL_NOT_VERIFIED, "Verify your email before starting a community");
        }
        rateLimiter.hit("create-community:" + ownerId, 5, java.time.Duration.ofDays(1));
        String citySlug = validate(ownerId, in);
        UUID id = Uuid7.next();
        String slug = uniqueSlug(in.name(), citySlug);
        bindInput(jdbc.sql("""
                INSERT INTO communities (id, slug, name, tagline, description, cover_media_id, city_id, category_id, owner_id,
                                         interests, guidelines, recurring, member_count)
                VALUES (:id, :slug, :name, :tagline, :description, :media, :city, :cat, :owner, :interests, :guidelines, CAST(:recurring AS jsonb), 1)""")
                .param("id", id).param("slug", slug).param("owner", ownerId), in).update();
        jdbc.sql("INSERT INTO community_members (community_id, user_id, role) VALUES (:c, :u, 'OWNER')").param("c", id).param("u", ownerId).update();
        audit.record(ownerId, "COMMUNITY_CREATED", "COMMUNITY", id, Map.of(), null);
        return get(id.toString(), Optional.of(ownerId));
    }

    @Transactional
    public CommunityDetail update(String idOrSlug, UUID userId, CommunityDtos.CommunityInput in) {
        UUID id = lockLive(idOrSlug);
        requireOwner(id, userId);
        validate(userId, in);
        bindInput(jdbc.sql("""
                UPDATE communities SET name = :name, tagline = :tagline, description = :description, cover_media_id = :media,
                       city_id = :city, category_id = :cat, interests = :interests, guidelines = :guidelines,
                       recurring = CAST(:recurring AS jsonb), updated_at = now()
                WHERE id = :id""").param("id", id), in).update();
        audit.record(userId, "COMMUNITY_UPDATED", "COMMUNITY", id, Map.of(), null);
        return get(id.toString(), Optional.of(userId));
    }

    @Transactional(readOnly = true)
    public CommunityDtos.CommunityInput editable(String idOrSlug, UUID userId) {
        UUID id = resolveId(idOrSlug).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Community not found"));
        requireOwner(id, userId);
        return jdbc.sql("""
                SELECT name, tagline, description, city_id, category_id, cover_media_id, interests, guidelines, recurring::text AS recurring
                FROM communities WHERE id = :id""").param("id", id)
                .query((rs, n) -> new CommunityDtos.CommunityInput(rs.getString("name"), rs.getString("tagline"), rs.getString("description"),
                        rs.getObject("city_id", UUID.class), rs.getObject("category_id", UUID.class), rs.getObject("cover_media_id", UUID.class),
                        strings(rs.getArray("interests")), strings(rs.getArray("guidelines")),
                        json.readValue(rs.getString("recurring"), new TypeReference<List<Recurring>>() {})))
                .single();
    }

    /** Communities the user owns or has joined. */
    @Transactional(readOnly = true)
    public List<CommunityDtos.MyCommunity> mine(UUID userId) {
        return jdbc.sql(SELECT + " JOIN community_members cm ON cm.community_id = co.id AND cm.user_id = :u WHERE co.deleted_at IS NULL"
                        + " ORDER BY (cm.role = 'OWNER') DESC, cm.joined_at DESC LIMIT 100")
                .param("u", userId)
                .query((rs, n) -> new CommunityDtos.MyCommunity(summary(rs), jdbc.sql("SELECT role FROM community_members WHERE community_id = :c AND user_id = :u")
                        .param("c", rs.getObject("id", UUID.class)).param("u", userId).query(String.class).single()))
                .list();
    }

    private void requireOwner(UUID communityId, UUID userId) {
        String role = jdbc.sql("SELECT role FROM community_members WHERE community_id = :c AND user_id = :u")
                .param("c", communityId).param("u", userId).query(String.class).optional().orElse(null);
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) throw new ApiException(ErrorCode.FORBIDDEN, "Only the organiser can edit this community");
    }

    /** Returns the city slug. */
    private String validate(UUID userId, CommunityDtos.CommunityInput in) {
        String citySlug = jdbc.sql("SELECT slug FROM cities WHERE id = :id").param("id", in.cityId()).query(String.class).optional()
                .orElseThrow(() -> ApiException.invalid("cityId", "Choose a city from the list"));
        boolean catOk = jdbc.sql("SELECT count(*) FROM activity_categories WHERE id = :id AND is_active").param("id", in.categoryId())
                .query(Long.class).single() > 0;
        if (!catOk) throw ApiException.invalid("categoryId", "Choose an activity type from the list");
        if (in.coverMediaId() != null) media.requireOwned(in.coverMediaId(), userId, "COMMUNITY_COVER", "coverMediaId");
        return citySlug;
    }

    private JdbcClient.StatementSpec bindInput(JdbcClient.StatementSpec spec, CommunityDtos.CommunityInput in) {
        return spec.param("name", in.name().trim()).param("tagline", in.tagline().trim()).param("description", in.description().trim())
                .param("media", in.coverMediaId()).param("city", in.cityId()).param("cat", in.categoryId())
                .param("interests", in.interests().stream().map(String::trim).filter(x -> !x.isEmpty()).distinct().toArray(String[]::new))
                .param("guidelines", in.guidelines().stream().map(String::trim).filter(x -> !x.isEmpty()).toArray(String[]::new))
                .param("recurring", json.writeValueAsString(in.recurring().stream()
                        .map(r -> new Recurring(r.title().trim(), r.schedule().trim())).toList()));
    }

    /** "Weekend Trekkers" in Bengaluru → weekend-trekkers-bengaluru, then -2, -3… if taken. */
    private String uniqueSlug(String name, String citySlug) {
        String base = java.text.Normalizer.normalize(name, java.text.Normalizer.Form.NFKD).toLowerCase(java.util.Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        if (base.isBlank()) base = "community";
        if (base.length() > 60) base = base.substring(0, 60).replaceAll("-$", "");
        if (!base.endsWith(citySlug)) base = base + "-" + citySlug;
        String slug = base;
        for (int i = 2; jdbc.sql("SELECT count(*) FROM communities WHERE slug = :s").param("s", slug).query(Long.class).single() > 0; i++) {
            slug = base + "-" + i;
        }
        return slug;
    }

    @Transactional(readOnly = true)
    public PageResponse<CommunitySummary> list(String q, String citySlug, String categorySlug, int page, int size) {
        List<String> where = new ArrayList<>(List.of("co.deleted_at IS NULL", "co.visibility = 'PUBLIC'"));
        Map<String, Object> params = new HashMap<>();
        if (citySlug != null) { where.add("ci.slug = :city"); params.put("city", citySlug); }
        if (categorySlug != null) { where.add("c.slug = :cat"); params.put("cat", categorySlug); }
        if (q != null && !q.isBlank()) {
            String[] tokens = q.trim().toLowerCase().split("\\s+");
            for (int i = 0; i < Math.min(tokens.length, 8); i++) {
                String p = "t" + i;
                where.add("(co.name ILIKE :" + p + " OR co.tagline ILIKE :" + p + " OR ci.name ILIKE :" + p + " OR c.name ILIKE :" + p
                        + " OR array_to_string(co.interests, ' ') ILIKE :" + p + ")");
                params.put(p, "%" + tokens[i].replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%");
            }
        }
        String whereSql = " WHERE " + String.join(" AND ", where);
        var countSpec = jdbc.sql("SELECT count(*) FROM communities co JOIN activity_categories c ON c.id = co.category_id JOIN cities ci ON ci.id = co.city_id" + whereSql);
        for (var e : params.entrySet()) countSpec = countSpec.param(e.getKey(), e.getValue());
        long total = countSpec.query(Long.class).single();
        int s = Math.clamp(size, 1, 50);
        int totalPages = (int) Math.max(1, (total + s - 1) / s);
        int pg = Math.clamp(page, 0, totalPages - 1);
        var spec = jdbc.sql(SELECT + whereSql + " ORDER BY co.member_count DESC, co.name LIMIT :limit OFFSET :offset")
                .param("limit", s).param("offset", pg * s);
        for (var e : params.entrySet()) spec = spec.param(e.getKey(), e.getValue());
        return new PageResponse<>(spec.query((rs, n) -> summary(rs)).list(), pg, s, total, totalPages);
    }

    /** Accepts the UUID or the slug (URLs use slugs). */
    @Transactional(readOnly = true)
    public CommunityDetail get(String idOrSlug, Optional<UUID> viewerId) {
        UUID id = resolveId(idOrSlug).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Community not found"));
        return jdbc.sql(SELECT + " WHERE co.id = :id AND co.deleted_at IS NULL").param("id", id)
                .query((rs, n) -> detail(rs, viewerId)).optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Community not found"));
    }

    @Transactional
    public CommunityDetail join(String idOrSlug, UUID userId) {
        UUID id = lockLive(idOrSlug);
        int inserted = jdbc.sql("INSERT INTO community_members (community_id, user_id, role) VALUES (:c, :u, 'MEMBER') ON CONFLICT DO NOTHING")
                .param("c", id).param("u", userId).update();
        if (inserted == 0) throw new ApiException(ErrorCode.ALREADY_MEMBER, "You're already a member");
        jdbc.sql("UPDATE communities SET member_count = member_count + 1, updated_at = now() WHERE id = :c").param("c", id).update();
        return get(id.toString(), Optional.of(userId));
    }

    @Transactional
    public CommunityDetail leave(String idOrSlug, UUID userId) {
        UUID id = lockLive(idOrSlug);
        String role = jdbc.sql("SELECT role FROM community_members WHERE community_id = :c AND user_id = :u")
                .param("c", id).param("u", userId).query(String.class).optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_MEMBER, "You're not a member of this community"));
        if ("OWNER".equals(role)) throw new ApiException(ErrorCode.INVALID_STATE, "Owners can't leave their own community");
        jdbc.sql("DELETE FROM community_members WHERE community_id = :c AND user_id = :u").param("c", id).param("u", userId).update();
        jdbc.sql("UPDATE communities SET member_count = GREATEST(member_count - 1, 0), updated_at = now() WHERE id = :c").param("c", id).update();
        return get(id.toString(), Optional.of(userId));
    }

    public boolean isMember(UUID communityId, UUID userId) {
        return jdbc.sql("SELECT count(*) FROM community_members WHERE community_id = :c AND user_id = :u")
                .param("c", communityId).param("u", userId).query(Long.class).single() > 0;
    }

    public Optional<in.meetnear.activities.ActivityDtos.CommunityRef> ref(UUID id) {
        return jdbc.sql("SELECT id, slug, name FROM communities WHERE id = :id AND deleted_at IS NULL").param("id", id)
                .query((rs, n) -> new in.meetnear.activities.ActivityDtos.CommunityRef(rs.getObject("id", UUID.class), rs.getString("slug"), rs.getString("name")))
                .optional();
    }

    public Optional<UUID> resolveId(String idOrSlug) {
        try {
            UUID id = UUID.fromString(idOrSlug);
            return jdbc.sql("SELECT id FROM communities WHERE id = :id AND deleted_at IS NULL").param("id", id).query(UUID.class).optional();
        } catch (IllegalArgumentException notUuid) {
            return jdbc.sql("SELECT id FROM communities WHERE slug = :s AND deleted_at IS NULL").param("s", idOrSlug).query(UUID.class).optional();
        }
    }

    private UUID lockLive(String idOrSlug) {
        UUID id = resolveId(idOrSlug).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Community not found"));
        jdbc.sql("SELECT id FROM communities WHERE id = :id FOR UPDATE").param("id", id).query(UUID.class).single();
        return id;
    }

    private CommunitySummary summary(ResultSet rs) throws SQLException {
        UUID media = rs.getObject("cover_media_id", UUID.class);
        return new CommunitySummary(
                rs.getObject("id", UUID.class), rs.getString("slug"), rs.getString("name"), rs.getString("tagline"),
                ActivityQueries.coverUrl(media, rs.getString("cover_image_url"), rs.getString("cat_img")),
                new CityRef(rs.getObject("city_id", UUID.class), rs.getString("city_slug"), rs.getString("city_name"), rs.getString("city_state")),
                new CategoryRef(rs.getObject("cat_id", UUID.class), rs.getString("cat_slug"), rs.getString("cat_name"), rs.getString("cat_img")),
                rs.getInt("member_count"), strings(rs.getArray("interests")), rs.getBoolean("is_demo"));
    }

    private CommunityDetail detail(ResultSet rs, Optional<UUID> viewerId) throws SQLException {
        UUID ownerId = rs.getObject("owner_id", UUID.class);
        UUID id = rs.getObject("id", UUID.class);
        List<Recurring> recurring = json.readValue(rs.getString("recurring"), new TypeReference<List<Recurring>>() {});
        boolean member = viewerId.map(v -> isMember(id, v)).orElse(false);
        return new CommunityDetail(summary(rs), rs.getString("description"), strings(rs.getArray("guidelines")),
                rs.getTimestamp("created_at").toInstant(),
                new HostSummary(ownerId, rs.getString("owner_name"), null, rs.getBoolean("owner_verified"), rs.getBigDecimal("owner_rating")),
                recurring, new CommunityDtos.Viewer(viewerId.isPresent(), member, viewerId.map(ownerId::equals).orElse(false)));
    }

    private static List<String> strings(Array a) throws SQLException {
        return a == null ? List.of() : Arrays.asList((String[]) a.getArray());
    }
}
