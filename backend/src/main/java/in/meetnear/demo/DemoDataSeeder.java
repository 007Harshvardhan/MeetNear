package in.meetnear.demo;

import in.meetnear.common.Secrets;
import in.meetnear.common.persistence.Uuid7;
import java.io.IOException;
import java.io.InputStream;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/**
 * Seeds clearly-labelled demo content (is_demo = true) for local development and previews.
 * Enabled only with DEMO_DATA=true. Demo accounts can't sign in and demo activities can't be joined.
 * Keeps a rolling set of upcoming activities: ended demo activities are removed and re-created relative to today.
 */
@Component
@ConditionalOnProperty(name = "meetnear.demo-data.enabled", havingValue = "true")
class DemoDataSeeder {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final String DOMAIN = "@demo.meetnear.invalid";

    record Person(String key, String name, boolean verified) {}
    record Recurring(String title, String schedule) {}
    record DemoCommunity(String key, String name, String tagline, String description, String coverImageUrl, String citySlug,
                         String categorySlug, int memberCount, List<String> interests, List<String> guidelines,
                         List<Recurring> recurring, String createdAt, Person owner) {}
    record DemoActivity(String key, String title, String categorySlug, String citySlug, String coverImageUrl, String venueName,
                        String venueAddress, String meetingPoint, double lat, double lng, int startOffsetMinutes, int durationMinutes,
                        int minParticipants, int maxParticipants, int joined, int feePaise, String joinMode, String description,
                        List<String> rules, String cancellationPolicy, Person host, String communityKey, List<String> memberNames) {}
    record DemoData(List<DemoActivity> activities, List<DemoCommunity> communities) {}

    private final JdbcClient jdbc;
    private final JsonMapper json;
    private final PasswordEncoder passwords;
    private final Clock clock;

    DemoDataSeeder(JdbcClient jdbc, JsonMapper json, PasswordEncoder passwords, Clock clock) {
        this.jdbc = jdbc;
        this.json = json;
        this.passwords = passwords;
        this.clock = clock;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(cron = "0 5 0 * * *", zone = "Asia/Kolkata")
    @Transactional
    public void seed() {
        DemoData data;
        try (InputStream in = new ClassPathResource("demo/demo-data.json").getInputStream()) {
            data = json.readValue(in, DemoData.class);
        } catch (IOException e) {
            log.error("Demo data unavailable", e);
            return;
        }
        String unusableHash = passwords.encode(Secrets.token()); // nobody knows this password; login also rejects demo users
        Instant now = clock.instant();
        Map<String, UUID> people = new HashMap<>();

        for (DemoCommunity c : data.communities()) {
            UUID owner = person(people, c.owner().key(), c.owner().name(), c.owner().verified(), unusableHash, now);
            boolean exists = jdbc.sql("SELECT count(*) FROM communities WHERE slug = :s").param("s", c.key()).query(Long.class).single() > 0;
            if (exists) continue;
            UUID id = Uuid7.next();
            jdbc.sql("""
                    INSERT INTO communities (id, slug, name, tagline, description, cover_image_url, city_id, category_id, owner_id,
                                             interests, guidelines, recurring, member_count, is_demo, created_at)
                    VALUES (:id, :slug, :name, :tagline, :description, :cover, (SELECT id FROM cities WHERE slug = :city),
                            (SELECT id FROM activity_categories WHERE slug = :cat), :owner, :interests, :guidelines, CAST(:recurring AS jsonb),
                            :members, true, :created)""")
                    .param("id", id).param("slug", c.key()).param("name", c.name()).param("tagline", c.tagline())
                    .param("description", c.description()).param("cover", c.coverImageUrl()).param("city", c.citySlug())
                    .param("cat", c.categorySlug()).param("owner", owner).param("interests", c.interests().toArray(String[]::new))
                    .param("guidelines", c.guidelines().toArray(String[]::new)).param("recurring", json.writeValueAsString(c.recurring()))
                    .param("members", c.memberCount()).param("created", Timestamp.from(Instant.parse(c.createdAt()))).update();
            jdbc.sql("INSERT INTO community_members (community_id, user_id, role) VALUES (:c, :u, 'OWNER')").param("c", id).param("u", owner).update();
        }

        int removed = jdbc.sql("DELETE FROM activities WHERE is_demo AND ends_at <= :now").param("now", Timestamp.from(now)).update();
        Instant todayMidnight = LocalDate.ofInstant(now, IST).atStartOfDay(IST).toInstant();
        int created = 0;
        for (DemoActivity a : data.activities()) {
            UUID host = person(people, a.host().key(), a.host().name(), a.host().verified(), unusableHash, now);
            boolean live = jdbc.sql("SELECT count(*) FROM activities WHERE is_demo AND host_id = :h AND title = :t AND ends_at > :now")
                    .param("h", host).param("t", a.title()).param("now", Timestamp.from(now)).query(Long.class).single() > 0;
            if (live) continue;
            Instant starts = todayMidnight.plusSeconds(a.startOffsetMinutes() * 60L);
            if (!starts.isAfter(now)) starts = starts.plusSeconds(7 * 86_400L); // today's slot already passed: next week
            UUID id = Uuid7.next();
            jdbc.sql("""
                    INSERT INTO activities (id, host_id, community_id, category_id, city_id, title, description, cover_image_url, venue_name,
                        venue_address, meeting_point, latitude, longitude, starts_at, ends_at, min_participants, max_participants,
                        participant_count, fee_paise, join_mode, rules, cancellation_policy, is_demo)
                    VALUES (:id, :host, (SELECT id FROM communities WHERE slug = :community), (SELECT id FROM activity_categories WHERE slug = :cat),
                        (SELECT id FROM cities WHERE slug = :city), :title, :description, :cover, :venue, :address, :meeting, :lat, :lng,
                        :starts, :ends, :min, :max, :count, :fee, :mode, :rules, :policy, true)""")
                    .param("id", id).param("host", host).param("community", a.communityKey()).param("cat", a.categorySlug())
                    .param("city", a.citySlug()).param("title", a.title()).param("description", a.description()).param("cover", a.coverImageUrl())
                    .param("venue", a.venueName()).param("address", a.venueAddress()).param("meeting", a.meetingPoint())
                    .param("lat", a.lat()).param("lng", a.lng()).param("starts", Timestamp.from(starts))
                    .param("ends", Timestamp.from(starts.plusSeconds(a.durationMinutes() * 60L))).param("min", a.minParticipants())
                    .param("max", a.maxParticipants()).param("count", 1 + a.memberNames().size()).param("fee", a.feePaise())
                    .param("mode", a.joinMode()).param("rules", a.rules().toArray(String[]::new)).param("policy", a.cancellationPolicy()).update();
            addMember(id, host, "HOST", now);
            for (String name : a.memberNames()) {
                addMember(id, person(people, "demo-member-" + slug(name), name, false, unusableHash, now), "MEMBER", now);
            }
            created++;
        }
        log.info("Demo data: {} activities created, {} ended ones removed (all flagged is_demo)", created, removed);
    }

    private void addMember(UUID activity, UUID user, String role, Instant now) {
        jdbc.sql("INSERT INTO activity_members (id, activity_id, user_id, role, joined_at) VALUES (:id, :a, :u, :r, :t) ON CONFLICT DO NOTHING")
                .param("id", Uuid7.next()).param("a", activity).param("u", user).param("r", role).param("t", Timestamp.from(now)).update();
    }

    private UUID person(Map<String, UUID> cache, String key, String name, boolean verified, String hash, Instant now) {
        return cache.computeIfAbsent(key, k -> {
            String email = k + DOMAIN;
            return jdbc.sql("SELECT id FROM users WHERE email = :e").param("e", email).query(UUID.class).optional().orElseGet(() -> {
                UUID id = Uuid7.next();
                jdbc.sql("""
                        INSERT INTO users (id, email, password_hash, email_verified_at, phone_verified_at, is_demo)
                        VALUES (:id, :e, :h, :now, :phone, true)""")
                        .param("id", id).param("e", email).param("h", hash).param("now", Timestamp.from(now))
                        .param("phone", verified ? Timestamp.from(now) : null).update();
                jdbc.sql("INSERT INTO profiles (user_id, full_name) VALUES (:id, :n)").param("id", id).param("n", name).update();
                return id;
            });
        });
    }

    private static String slug(String s) {
        return s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
    }
}
