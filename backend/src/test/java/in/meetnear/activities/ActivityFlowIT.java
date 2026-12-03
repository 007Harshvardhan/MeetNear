package in.meetnear.activities;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import in.meetnear.catalog.CategoryRepository;
import in.meetnear.catalog.CityRepository;
import in.meetnear.common.notify.EmailSender;
import in.meetnear.common.notify.SmsSender;
import in.meetnear.common.ratelimit.RateLimiter;
import in.meetnear.support.MutableClock;
import in.meetnear.support.TestBrowser;
import in.meetnear.support.TestInfraConfig;
import jakarta.servlet.http.Cookie;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = "meetnear.rate-limits.register-per-ip-per-hour=10000")
@AutoConfigureMockMvc
@Import(TestInfraConfig.class)
class ActivityFlowIT {

    static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    static final String PASSWORD = "trail" + UUID.randomUUID().toString().substring(0, 6) + "9";

    @Autowired MockMvc mvc;
    @Autowired MutableClock clock;
    @Autowired RateLimiter rateLimiter;
    @Autowired CityRepository cities;
    @Autowired CategoryRepository categories;
    @Autowired JdbcClient jdbc;
    @MockitoBean EmailSender email;
    @MockitoBean SmsSender sms;

    UUID patna;
    UUID cricket;

    @BeforeEach
    void setUp() {
        clock.reset();
        rateLimiter.clear();
        patna = cities.findBySlug("patna").orElseThrow().getId();
        cricket = categories.findByActiveTrueOrderBySortOrderAsc().stream().filter(c -> c.getSlug().equals("cricket")).findFirst().orElseThrow().getId();
    }

    // ------------------------------------------------------------------ helpers

    static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder b, String body) {
        return b.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    TestBrowser user(String name, boolean verifyEmail) throws Exception {
        String addr = "u-" + UUID.randomUUID().toString().substring(0, 12) + "@example.test";
        TestBrowser b = new TestBrowser(mvc);
        b.perform(json(post("/api/v1/auth/register"), "{\"fullName\":\"%s\",\"email\":\"%s\",\"password\":\"%s\"}".formatted(name, addr, PASSWORD)))
                .andExpect(status().isCreated());
        if (verifyEmail) {
            ArgumentCaptor<String> subject = ArgumentCaptor.forClass(String.class);
            verify(email, atLeastOnce()).send(eq(addr), subject.capture(), anyString());
            Matcher m = Pattern.compile("(\\d{6})").matcher(subject.getValue());
            assertThat(m.find()).isTrue();
            b.perform(json(post("/api/v1/auth/verify-email"), "{\"code\":\"" + m.group(1) + "\"}")).andExpect(status().isOk());
        }
        return b;
    }

    TestBrowser host() throws Exception {
        return user("Rahul Kumar", true);
    }

    String input(Map<String, Object> overrides) {
        Instant start = clock.instant().plus(Duration.ofDays(2));
        Map<String, Object> m = new java.util.LinkedHashMap<>();
        m.put("title", "Evening cricket at Moin-ul-Haq");
        m.put("description", "Friendly tennis-ball match after work. All levels welcome, bring water.");
        m.put("categoryId", cricket.toString());
        m.put("cityId", patna.toString());
        m.put("venueName", "Moin-ul-Haq Stadium");
        m.put("venueAddress", "Rajendra Nagar, Patna");
        m.put("meetingPoint", "Main gate, Rajendra Nagar Road");
        m.put("location", Map.of("lat", 25.6062, "lng", 85.1655));
        m.put("startsAt", start.toString());
        m.put("endsAt", start.plus(Duration.ofHours(2)).toString());
        m.put("timezone", "Asia/Kolkata");
        m.put("minParticipants", 2);
        m.put("maxParticipants", 6);
        m.put("feePaise", 10000);
        m.put("visibility", "PUBLIC");
        m.put("joinMode", "AUTO");
        m.put("rules", List.of("Bring water"));
        m.put("cancellationPolicy", "Leave 2 hours before if you can't come.");
        m.putAll(overrides);
        StringBuilder sb = new StringBuilder("{");
        m.forEach((k, v) -> sb.append('"').append(k).append("\":").append(toJson(v)).append(','));
        sb.setLength(sb.length() - 1);
        return sb.append('}').toString();
    }

    static String toJson(Object v) {
        if (v == null) return "null";
        if (v instanceof String s) return "\"" + s.replace("\"", "\\\"") + "\"";
        if (v instanceof Number || v instanceof Boolean) return v.toString();
        if (v instanceof Map<?, ?> m) {
            StringBuilder sb = new StringBuilder("{");
            m.forEach((k, x) -> sb.append('"').append(k).append("\":").append(toJson(x)).append(','));
            if (!m.isEmpty()) sb.setLength(sb.length() - 1);
            return sb.append('}').toString();
        }
        if (v instanceof List<?> l) return "[" + String.join(",", l.stream().map(ActivityFlowIT::toJson).toList()) + "]";
        throw new IllegalArgumentException(v.toString());
    }

    String create(TestBrowser host, Map<String, Object> overrides) throws Exception {
        String body = host.perform(json(post("/api/v1/activities"), input(overrides))).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    // ------------------------------------------------------------------ create & validation

    @Test
    void creatingRequiresSignInAndVerifiedEmail() throws Exception {
        mvc.perform(json(post("/api/v1/activities"), input(Map.of()))).andExpect(status().isUnauthorized());
        TestBrowser unverified = user("Unverified Host", false);
        unverified.perform(json(post("/api/v1/activities"), input(Map.of())))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("EMAIL_NOT_VERIFIED"));
    }

    @Test
    void validationPointsAtTheRightField() throws Exception {
        TestBrowser h = host();
        Instant now = clock.instant();
        h.perform(json(post("/api/v1/activities"), input(Map.of("startsAt", now.plusSeconds(60).toString(), "endsAt", now.plusSeconds(3600).toString()))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("startsAt"));
        h.perform(json(post("/api/v1/activities"), input(Map.of("location", Map.of("lat", 28.61, "lng", 77.21))))) // Delhi pin, Patna city
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("location"));
        h.perform(json(post("/api/v1/activities"), input(Map.of("minParticipants", 8, "maxParticipants", 6))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("minParticipants"));
        Instant s = now.plus(Duration.ofDays(2));
        h.perform(json(post("/api/v1/activities"), input(Map.of("startsAt", s.toString(), "endsAt", s.minusSeconds(60).toString()))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("endsAt"));
        h.perform(json(post("/api/v1/activities"), input(Map.of("title", "Hi", "maxParticipants", 1))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.length()").value(2));
    }

    @Test
    void createIsIdempotentAndHostSeesEverything() throws Exception {
        TestBrowser h = host();
        String key = UUID.randomUUID().toString();
        String first = JsonPath.read(h.body(json(post("/api/v1/activities"), input(Map.of())).header("Idempotency-Key", key)), "$.id");
        String second = JsonPath.read(h.body(json(post("/api/v1/activities"), input(Map.of())).header("Idempotency-Key", key)), "$.id");
        assertThat(second).isEqualTo(first);

        h.perform(get("/api/v1/activities/" + first)).andExpect(status().isOk())
                .andExpect(jsonPath("$.viewer.isHost").value(true))
                .andExpect(jsonPath("$.meetingPoint").value("Main gate, Rajendra Nagar Road"))
                .andExpect(jsonPath("$.participantCount").value(1))
                .andExpect(jsonPath("$.host.name").value("Rahul K."))
                .andExpect(jsonPath("$.isDemo").value(false));
        // Strangers don't get the exact meeting point.
        mvc.perform(get("/api/v1/activities/" + first)).andExpect(status().isOk())
                .andExpect(jsonPath("$.meetingPoint").doesNotExist())
                .andExpect(jsonPath("$.viewer.canJoin").value(true));
    }

    // ------------------------------------------------------------------ discovery

    @Test
    void searchFiltersWork() throws Exception {
        TestBrowser h = host();
        String tag = "Zq" + UUID.randomUUID().toString().substring(0, 6);
        LocalDate tomorrow = LocalDate.ofInstant(clock.instant(), IST).plusDays(1);
        Instant tomorrowTen = tomorrow.atTime(10, 0).atZone(IST).toInstant();
        String free = create(h, Map.of("title", "Free " + tag + " walk", "feePaise", 0, "startsAt", tomorrowTen.toString(),
                "endsAt", tomorrowTen.plus(Duration.ofHours(1)).toString(), "location", Map.of("lat", 25.6216, "lng", 85.1003)));
        String paid = create(h, Map.of("title", "Paid " + tag + " match"));
        create(h, Map.of("title", "Private " + tag + " game", "visibility", "PRIVATE"));

        String all = mvc.perform(get("/api/v1/activities").param("q", tag)).andReturn().getResponse().getContentAsString();
        assertThat((List<String>) JsonPath.read(all, "$.items[*].id")).containsExactlyInAnyOrder(free, paid); // private excluded

        mvc.perform(get("/api/v1/activities").param("q", tag).param("priceType", "free")).andExpect(jsonPath("$.items[*].id").value(org.hamcrest.Matchers.contains(free)));
        mvc.perform(get("/api/v1/activities").param("q", tag).param("maxFeePaise", "5000")).andExpect(jsonPath("$.totalItems").value(1));
        mvc.perform(get("/api/v1/activities").param("q", tag).param("date", "tomorrow")).andExpect(jsonPath("$.items[*].id").value(org.hamcrest.Matchers.contains(free)));
        mvc.perform(get("/api/v1/activities").param("q", tag + " patna")).andExpect(jsonPath("$.totalItems").value(2));
        mvc.perform(get("/api/v1/activities").param("q", tag + " delhi")).andExpect(jsonPath("$.totalItems").value(0));

        // Distance from a point near the stadium; radius excludes the venue ~7 km away.
        String near = mvc.perform(get("/api/v1/activities").param("q", tag).param("lat", "25.6062").param("lng", "85.1655").param("sort", "distance"))
                .andReturn().getResponse().getContentAsString();
        assertThat((List<String>) JsonPath.read(near, "$.items[*].id")).containsExactly(paid, free);
        assertThat(((Number) JsonPath.read(near, "$.items[0].distanceKm")).doubleValue()).isEqualTo(0.0);
        mvc.perform(get("/api/v1/activities").param("q", tag).param("lat", "25.6062").param("lng", "85.1655").param("radiusKm", "2"))
                .andExpect(jsonPath("$.items[*].id").value(org.hamcrest.Matchers.contains(paid)));
        mvc.perform(get("/api/v1/activities").param("q", tag).param("citySlug", "patna").param("sort", "price"))
                .andExpect(jsonPath("$.items[0].id").value(free)).andExpect(jsonPath("$.items[0].distanceKm").isNumber());
        mvc.perform(get("/api/v1/activities").param("q", tag).param("size", "1").param("page", "99"))
                .andExpect(jsonPath("$.page").value(1)).andExpect(jsonPath("$.totalPages").value(2));
        mvc.perform(get("/api/v1/activities").param("q", "%_%")).andExpect(status().isOk());
    }

    // ------------------------------------------------------------------ joining

    @Test
    void autoJoinLeaveAndRejoin() throws Exception {
        TestBrowser h = host();
        String id = create(h, Map.of());
        TestBrowser asha = user("Asha Verma", false); // joining doesn't need a verified email

        asha.perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("JOINED"));
        asha.perform(get("/api/v1/activities/" + id)).andExpect(jsonPath("$.participantCount").value(2))
                .andExpect(jsonPath("$.viewer.isMember").value(true)).andExpect(jsonPath("$.meetingPoint").exists())
                .andExpect(jsonPath("$.members[0].name").value("Asha V."));
        asha.perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ALREADY_MEMBER"));
        h.perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isConflict());
        h.perform(post("/api/v1/activities/" + id + "/leave")).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_STATE"));

        asha.perform(post("/api/v1/activities/" + id + "/leave")).andExpect(jsonPath("$.status").value("LEFT"));
        mvc.perform(get("/api/v1/activities/" + id)).andExpect(jsonPath("$.participantCount").value(1));
        asha.perform(post("/api/v1/activities/" + id + "/leave")).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("NOT_MEMBER"));
        asha.perform(post("/api/v1/activities/" + id + "/join")).andExpect(jsonPath("$.status").value("JOINED"));

        // Group page: members only, full list with host first.
        asha.perform(get("/api/v1/groups/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.members[0].role").value("HOST")).andExpect(jsonPath("$.members.length()").value(2));
        user("Stranger", false).perform(get("/api/v1/groups/" + id)).andExpect(status().isForbidden());

        asha.perform(get("/api/v1/me/activities")).andExpect(jsonPath("$[?(@.id=='" + id + "')].myRole").value("MEMBER"));
        h.perform(get("/api/v1/me/activities")).andExpect(jsonPath("$[?(@.id=='" + id + "')].myRole").value("HOST"));
    }

    @Test
    void approvalFlow() throws Exception {
        TestBrowser h = host();
        String id = create(h, Map.of("joinMode", "APPROVAL"));
        TestBrowser a = user("Neha Singh", false);
        TestBrowser b = user("Kabir Rao", false);

        a.perform(json(post("/api/v1/activities/" + id + "/join"), "{\"message\":\"I play every weekend\"}"))
                .andExpect(status().isAccepted()).andExpect(jsonPath("$.status").value("PENDING"));
        a.perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("REQUEST_PENDING"));
        a.perform(get("/api/v1/activities/" + id)).andExpect(jsonPath("$.viewer.joinRequestStatus").value("PENDING")).andExpect(jsonPath("$.meetingPoint").doesNotExist());
        a.perform(get("/api/v1/me/activities")).andExpect(jsonPath("$[?(@.id=='" + id + "')].myRole").value("PENDING"));
        b.perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isAccepted());

        a.perform(get("/api/v1/activities/" + id + "/join-requests")).andExpect(status().isForbidden());
        String reqs = h.body(get("/api/v1/activities/" + id + "/join-requests"));
        List<String> ids = JsonPath.read(reqs, "$[*].id");
        assertThat(ids).hasSize(2);
        assertThat((String) JsonPath.read(reqs, "$[0].message")).isEqualTo("I play every weekend");

        h.perform(post("/api/v1/activities/" + id + "/join-requests/" + ids.get(0) + "/approve")).andExpect(jsonPath("$.status").value("APPROVED"));
        h.perform(post("/api/v1/activities/" + id + "/join-requests/" + ids.get(0) + "/approve")).andExpect(status().isConflict());
        h.perform(post("/api/v1/activities/" + id + "/join-requests/" + ids.get(1) + "/decline")).andExpect(jsonPath("$.status").value("DECLINED"));
        a.perform(get("/api/v1/activities/" + id)).andExpect(jsonPath("$.viewer.isMember").value(true)).andExpect(jsonPath("$.participantCount").value(2));
        b.perform(get("/api/v1/activities/" + id)).andExpect(jsonPath("$.viewer.isMember").value(false)).andExpect(jsonPath("$.viewer.joinRequestStatus").doesNotExist());

        // Withdrawing a pending request.
        TestBrowser c = user("Ira Das", false);
        c.perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isAccepted());
        c.perform(post("/api/v1/activities/" + id + "/leave")).andExpect(jsonPath("$.status").value("WITHDRAWN"));
    }

    /** Phase 4 exit criterion: 50 simultaneous joins never exceed capacity. */
    @Test
    void fiftyParallelJoinsNeverOverbook() throws Exception {
        TestBrowser h = host();
        String id = create(h, Map.of("maxParticipants", 10)); // host + 9 spots
        List<TestBrowser> joiners = new ArrayList<>();
        for (int i = 0; i < 50; i++) joiners.add(user("Joiner " + i, false));

        ExecutorService pool = Executors.newFixedThreadPool(50);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (TestBrowser j : joiners) {
            results.add(pool.submit((Callable<Integer>) () -> {
                start.await();
                return j.perform(post("/api/v1/activities/" + id + "/join")).andReturn().getResponse().getStatus();
            }));
        }
        start.countDown();
        int ok = 0, full = 0, other = 0;
        for (Future<Integer> f : results) {
            int s = f.get();
            if (s == 200) ok++;
            else if (s == 409) full++;
            else other++;
        }
        pool.shutdown();

        assertThat(ok).isEqualTo(9);
        assertThat(full).isEqualTo(41);
        assertThat(other).isZero();
        assertThat(jdbc.sql("SELECT participant_count FROM activities WHERE id = :id").param("id", UUID.fromString(id)).query(Integer.class).single()).isEqualTo(10);
        assertThat(jdbc.sql("SELECT count(*) FROM activity_members WHERE activity_id = :id AND status = 'JOINED'").param("id", UUID.fromString(id)).query(Long.class).single()).isEqualTo(10);
        mvc.perform(get("/api/v1/activities").param("q", "Moin").param("hasSlots", "true"))
                .andExpect(jsonPath("$.items[?(@.id=='" + id + "')]").isEmpty());
    }

    @Test
    void hostEditsAndCancels() throws Exception {
        TestBrowser h = host();
        String id = create(h, Map.of());
        TestBrowser m = user("Member One", false);
        m.perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isOk());

        h.perform(json(put("/api/v1/activities/" + id), input(Map.of("title", "Updated cricket evening", "maxParticipants", 8))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Updated cricket evening"));
        h.perform(json(put("/api/v1/activities/" + id), input(Map.of("maxParticipants", 2, "minParticipants", 1)))).andExpect(status().isOk());
        TestBrowser late = user("Late Comer", false);
        late.perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ACTIVITY_FULL"));
        h.perform(json(put("/api/v1/activities/" + id), input(Map.of("maxParticipants", 2, "minParticipants", 1, "title", "x")))).andExpect(status().isBadRequest());
        m.perform(json(put("/api/v1/activities/" + id), input(Map.of()))).andExpect(status().isForbidden());
        h.perform(get("/api/v1/activities/" + id + "/edit")).andExpect(status().isOk()).andExpect(jsonPath("$.maxParticipants").value(2));
        m.perform(get("/api/v1/activities/" + id + "/edit")).andExpect(status().isForbidden());

        m.perform(delete("/api/v1/activities/" + id)).andExpect(status().isForbidden());
        h.perform(delete("/api/v1/activities/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/activities/" + id)).andExpect(jsonPath("$.status").value("CANCELLED")).andExpect(jsonPath("$.viewer.reason").value("CANCELLED"));
        late.perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ACTIVITY_CLOSED"));
    }

    @Test
    void startedActivitiesCloseAndPrivateOnesStayHidden() throws Exception {
        TestBrowser h = host();
        String id = create(h, Map.of());
        String priv = create(h, Map.of("visibility", "PRIVATE"));
        mvc.perform(get("/api/v1/activities/" + priv)).andExpect(status().isNotFound());
        h.perform(get("/api/v1/activities/" + priv)).andExpect(status().isOk());

        clock.advance(Duration.ofDays(2).plusMinutes(5)); // started
        user("Too Late", false).perform(post("/api/v1/activities/" + id + "/join")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ACTIVITY_CLOSED"));
        clock.advance(Duration.ofHours(3)); // ended
        h.perform(post("/api/v1/auth/refresh")).andExpect(status().isNoContent()); // access token expired while time moved on
        h.perform(get("/api/v1/me/activities").param("when", "past")).andExpect(jsonPath("$[?(@.id=='" + id + "')]").isNotEmpty());
    }

    // ------------------------------------------------------------------ media

    static byte[] png(int w, int h) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB), "png", out);
        return out.toByteArray();
    }

    @Test
    void imageUploadsAreValidatedByContentAndOwnership() throws Exception {
        TestBrowser h = host();
        String body = h.body(multipart("/api/v1/media").file(new MockMultipartFile("file", "cover.png", "image/png", png(800, 500))));
        String mediaId = JsonPath.read(body, "$.id");
        mvc.perform(get("/api/v1/media/" + mediaId)).andExpect(status().isOk()).andExpect(content().contentType("image/png"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("immutable")));

        // A text file pretending to be an image, and a too-small image.
        h.perform(multipart("/api/v1/media").file(new MockMultipartFile("file", "evil.png", "image/png", "<script>alert(1)</script>".getBytes())))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MEDIA_INVALID"));
        h.perform(multipart("/api/v1/media").file(new MockMultipartFile("file", "tiny.png", "image/png", png(50, 50)))).andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/v1/media").file(new MockMultipartFile("file", "cover.png", "image/png", png(800, 500)))).andExpect(status().isUnauthorized());

        String id = create(h, Map.of("coverMediaId", mediaId));
        mvc.perform(get("/api/v1/activities/" + id)).andExpect(jsonPath("$.coverImageUrl").value("/api/v1/media/" + mediaId));
        // Someone else can't attach my upload.
        user("Other Host", true).perform(json(post("/api/v1/activities"), input(Map.of("coverMediaId", mediaId))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("coverMediaId"));
    }

    // ------------------------------------------------------------------ communities & public access

    @Test
    void communitiesJoinAndLeave() throws Exception {
        TestBrowser owner = host();
        UUID ownerId = UUID.fromString(JsonPath.read(owner.body(get("/api/v1/users/me")), "$.id"));
        String slug = "test-community-" + UUID.randomUUID().toString().substring(0, 6);
        UUID cid = in.meetnear.common.persistence.Uuid7.next();
        jdbc.sql("""
                INSERT INTO communities (id, slug, name, tagline, description, city_id, category_id, owner_id, member_count)
                VALUES (:id, :slug, 'Test Cricketers', 'Weekend games', 'A test community for cricket.', :city, :cat, :owner, 1)""")
                .param("id", cid).param("slug", slug).param("city", patna).param("cat", cricket).param("owner", ownerId).update();
        jdbc.sql("INSERT INTO community_members (community_id, user_id, role) VALUES (:c, :u, 'OWNER')").param("c", cid).param("u", ownerId).update();

        mvc.perform(get("/api/v1/communities/" + slug)).andExpect(status().isOk()).andExpect(jsonPath("$.viewer.signedIn").value(false));
        mvc.perform(get("/api/v1/communities").param("citySlug", "patna").param("q", "test cricketers")).andExpect(jsonPath("$.items[0].slug").value(slug));
        TestBrowser m = user("Community Member", false);
        m.perform(post("/api/v1/communities/" + slug + "/join")).andExpect(jsonPath("$.memberCount").value(2)).andExpect(jsonPath("$.viewer.isMember").value(true));
        m.perform(post("/api/v1/communities/" + slug + "/join")).andExpect(status().isConflict());
        m.perform(post("/api/v1/communities/" + cid + "/leave")).andExpect(jsonPath("$.memberCount").value(1));
        owner.perform(post("/api/v1/communities/" + slug + "/leave")).andExpect(status().isConflict());

        // Hosting inside a community requires membership.
        user("Outsider Host", true).perform(json(post("/api/v1/activities"), input(Map.of("communityId", cid.toString()))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("communityId"));
        String act = create(owner, Map.of("communityId", cid.toString()));
        mvc.perform(get("/api/v1/activities").param("communityId", cid.toString())).andExpect(jsonPath("$.items[0].id").value(act));
        mvc.perform(get("/api/v1/activities/" + act)).andExpect(jsonPath("$.community.slug").value(slug));
    }

    @Test
    void invalidTokensDontBreakPublicPages() throws Exception {
        mvc.perform(get("/api/v1/activities").cookie(new Cookie("mn_at", "garbage.token.value"))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/me/activities").cookie(new Cookie("mn_at", "garbage.token.value"))).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/activities/" + UUID.randomUUID())).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(get("/api/v1/activities/not-a-uuid")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/cities").param("withStats", "true")).andExpect(jsonPath("$[?(@.slug=='patna')].upcomingActivities").isNotEmpty());
    }
}
