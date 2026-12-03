package in.meetnear.activities;

import in.meetnear.activities.ActivityDtos.ActivitySummary;
import in.meetnear.activities.ActivityDtos.CategoryRef;
import in.meetnear.activities.ActivityDtos.HostSummary;
import in.meetnear.catalog.CatalogDtos.CityRef;
import in.meetnear.catalog.CatalogDtos.GeoPoint;
import in.meetnear.common.web.PageResponse;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Read side for activities: PostGIS distance/radius, text and date filters, sorting and paging in SQL.
 * Same semantics as the web app's mock implementation (frontend/services/mock/index.ts).
 */
@Component
public class ActivityQueries {

    public static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    public enum DateRange { TODAY, TOMORROW, WEEKEND, WEEK }
    public enum Sort { DATE, DISTANCE, PRICE, POPULAR }

    public record Filters(
            String q, String categorySlug, String citySlug, Double lat, Double lng, Double radiusKm, DateRange date,
            String priceType, Integer maxFeePaise, boolean hasSlots, UUID communityId, Sort sort, int page, int size) {}

    static final String SELECT = """
            SELECT a.id, a.title, a.cover_image_url, a.cover_media_id, a.venue_name, a.latitude, a.longitude,
                   a.starts_at, a.ends_at, a.timezone, a.participant_count, a.max_participants, a.fee_paise,
                   a.join_mode, a.community_id, a.is_demo, a.status,
                   c.id AS cat_id, c.slug AS cat_slug, c.name AS cat_name, c.image_url AS cat_img,
                   ci.id AS city_id, ci.slug AS city_slug, ci.name AS city_name, ci.state AS city_state,
                   a.host_id, p.full_name AS host_name, (hu.phone_verified_at IS NOT NULL) AS host_verified, p.rating_avg AS host_rating
            """;
    static final String FROM = """
            FROM activities a
            JOIN activity_categories c ON c.id = a.category_id
            JOIN cities ci ON ci.id = a.city_id
            JOIN users hu ON hu.id = a.host_id
            JOIN profiles p ON p.user_id = a.host_id
            """;

    private final JdbcClient jdbc;
    private final Clock clock;

    ActivityQueries(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public PageResponse<ActivitySummary> search(Filters f) {
        Map<String, Object> params = new HashMap<>();
        List<String> where = new ArrayList<>(List.of(
                "a.deleted_at IS NULL", "a.status = 'PUBLISHED'", "a.visibility = 'PUBLIC'", "a.ends_at > :now"));
        params.put("now", Timestamp.from(clock.instant()));

        // Origin for distance: explicit coordinates win; otherwise the selected city's centre.
        boolean hasNear = f.lat() != null && f.lng() != null;
        String origin = null;
        if (hasNear) {
            origin = "ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography";
            params.put("lat", f.lat());
            params.put("lng", f.lng());
        } else if (f.citySlug() != null) {
            origin = "(SELECT centroid FROM cities WHERE slug = :citySlug)";
        }
        if (f.citySlug() != null) params.put("citySlug", f.citySlug());
        if (f.citySlug() != null && !hasNear) where.add("ci.slug = :citySlug");
        if (origin != null && f.radiusKm() != null) {
            where.add("ST_DWithin(a.location, " + origin + ", :radiusM)");
            params.put("radiusM", f.radiusKm() * 1000);
        }
        if (f.categorySlug() != null) {
            where.add("c.slug = :cat");
            params.put("cat", f.categorySlug());
        }
        if (f.date() != null) {
            Instant[] range = range(f.date(), clock.instant());
            where.add("a.starts_at >= :from AND a.starts_at < :to");
            params.put("from", Timestamp.from(range[0]));
            params.put("to", Timestamp.from(range[1]));
        }
        if ("FREE".equals(f.priceType())) where.add("a.fee_paise = 0");
        if ("PAID".equals(f.priceType())) where.add("a.fee_paise > 0");
        if (f.maxFeePaise() != null) {
            where.add("a.fee_paise <= :maxFee");
            params.put("maxFee", f.maxFeePaise());
        }
        if (f.hasSlots()) where.add("a.participant_count < a.max_participants");
        if (f.communityId() != null) {
            where.add("a.community_id = :communityId");
            params.put("communityId", f.communityId());
        }
        if (f.q() != null && !f.q().isBlank()) {
            String[] tokens = f.q().trim().toLowerCase().split("\\s+");
            for (int i = 0; i < Math.min(tokens.length, 8); i++) {
                String p = "t" + i;
                where.add("(a.title ILIKE :" + p + " OR a.venue_name ILIKE :" + p + " OR c.name ILIKE :" + p
                        + " OR ci.name ILIKE :" + p + " OR ci.state ILIKE :" + p + ")");
                params.put(p, "%" + escapeLike(tokens[i]) + "%");
            }
        }

        String whereSql = " WHERE " + String.join(" AND ", where);
        long total = bind(jdbc.sql("SELECT count(*) " + FROM + whereSql), params).query(Long.class).single();

        int size = Math.clamp(f.size(), 1, 50);
        int totalPages = (int) Math.max(1, (total + size - 1) / size);
        int page = Math.clamp(f.page(), 0, totalPages - 1);

        String distanceSql = origin == null ? "NULL::double precision" : "ST_Distance(a.location, " + origin + ")";
        String order = switch (f.sort() == null ? Sort.DATE : f.sort()) {
            case DISTANCE -> origin == null ? "a.starts_at, a.id" : "distance_m, a.starts_at, a.id";
            case PRICE -> "a.fee_paise, a.starts_at, a.id";
            case POPULAR -> "(a.participant_count::float / a.max_participants) DESC, a.starts_at, a.id";
            case DATE -> "a.starts_at, a.id";
        };
        params.put("limit", size);
        params.put("offset", page * size);
        List<ActivitySummary> items = bind(jdbc.sql(SELECT + ", " + distanceSql + " AS distance_m " + FROM + whereSql
                + " ORDER BY " + order + " LIMIT :limit OFFSET :offset"), params)
                .query((rs, n) -> summary(rs)).list();
        return new PageResponse<>(items, page, size, total, totalPages);
    }

    /** Any status/visibility — callers decide who may see it. */
    public Optional<ActivitySummary> summaryById(UUID id) {
        return jdbc.sql(SELECT + ", NULL::double precision AS distance_m " + FROM + " WHERE a.id = :id AND a.deleted_at IS NULL")
                .param("id", id).query((rs, n) -> summary(rs)).optional();
    }

    /** Activities the user hosts or has joined (role HOST/MEMBER), plus pending requests (role PENDING). */
    public List<ActivityDtos.MyActivity> forUser(UUID userId, boolean upcoming) {
        String sql = SELECT + ", NULL::double precision AS distance_m, mine.role AS my_role " + FROM + """
                JOIN (
                    SELECT activity_id, role FROM activity_members WHERE user_id = :uid AND status = 'JOINED'
                    UNION ALL
                    SELECT activity_id, 'PENDING' FROM join_requests WHERE user_id = :uid AND status = 'PENDING'
                ) mine ON mine.activity_id = a.id
                WHERE a.deleted_at IS NULL AND a.status IN ('PUBLISHED', 'CANCELLED', 'COMPLETED')
                """ + (upcoming ? " AND a.ends_at > :now ORDER BY a.starts_at" : " AND a.ends_at <= :now ORDER BY a.starts_at DESC")
                + " LIMIT 100";
        return jdbc.sql(sql).param("uid", userId).param("now", Timestamp.from(clock.instant()))
                .query((rs, n) -> new ActivityDtos.MyActivity(summary(rs), rs.getString("my_role"))).list();
    }

    static Instant[] range(DateRange r, Instant now) {
        LocalDate today = LocalDate.ofInstant(now, IST);
        LocalDate from;
        LocalDate toExclusive;
        switch (r) {
            case TODAY -> { from = today; toExclusive = today.plusDays(1); }
            case TOMORROW -> { from = today.plusDays(1); toExclusive = today.plusDays(2); }
            case WEEK -> { from = today; toExclusive = today.plusDays(7); }
            default -> {
                int dow = today.getDayOfWeek().getValue(); // Mon=1 … Sun=7
                if (dow == 7) { from = today; toExclusive = today.plusDays(1); }
                else { from = today.plusDays(6 - dow); toExclusive = from.plusDays(2); }
            }
        }
        return new Instant[] {from.atStartOfDay(IST).toInstant(), toExclusive.atStartOfDay(IST).toInstant()};
    }

    static String escapeLike(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private static JdbcClient.StatementSpec bind(JdbcClient.StatementSpec spec, Map<String, Object> params) {
        for (var e : params.entrySet()) spec = spec.param(e.getKey(), e.getValue());
        return spec;
    }

    public static String coverUrl(UUID mediaId, String externalUrl, String categoryImage) {
        if (mediaId != null) return "/api/v1/media/" + mediaId;
        return externalUrl != null ? externalUrl : categoryImage;
    }

    static ActivitySummary summary(ResultSet rs) throws SQLException {
        double distM = rs.getDouble("distance_m");
        Double distanceKm = rs.wasNull() ? null : Math.round(distM / 100.0) / 10.0;
        UUID mediaId = rs.getObject("cover_media_id", UUID.class);
        BigDecimal rating = rs.getBigDecimal("host_rating");
        return new ActivitySummary(
                rs.getObject("id", UUID.class),
                rs.getString("title"),
                new CategoryRef(rs.getObject("cat_id", UUID.class), rs.getString("cat_slug"), rs.getString("cat_name"), rs.getString("cat_img")),
                coverUrl(mediaId, rs.getString("cover_image_url"), rs.getString("cat_img")),
                new CityRef(rs.getObject("city_id", UUID.class), rs.getString("city_slug"), rs.getString("city_name"), rs.getString("city_state")),
                rs.getString("venue_name"),
                new GeoPoint(rs.getDouble("latitude"), rs.getDouble("longitude")),
                rs.getTimestamp("starts_at").toInstant(),
                rs.getTimestamp("ends_at").toInstant(),
                rs.getString("timezone"),
                distanceKm,
                rs.getInt("participant_count"),
                rs.getInt("max_participants"),
                rs.getInt("fee_paise"),
                Activity.JoinMode.valueOf(rs.getString("join_mode")),
                new HostSummary(rs.getObject("host_id", UUID.class), ActivityService.shortName(rs.getString("host_name")), null, rs.getBoolean("host_verified"), rating),
                rs.getObject("community_id", UUID.class),
                rs.getBoolean("is_demo"),
                Activity.Status.valueOf(rs.getString("status")));
    }
}
