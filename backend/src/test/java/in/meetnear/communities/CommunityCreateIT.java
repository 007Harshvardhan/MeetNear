package in.meetnear.communities;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import in.meetnear.catalog.CategoryRepository;
import in.meetnear.catalog.CityRepository;
import in.meetnear.common.notify.EmailSender;
import in.meetnear.common.notify.SmsSender;
import in.meetnear.common.ratelimit.RateLimiter;
import in.meetnear.support.TestBrowser;
import in.meetnear.support.TestInfraConfig;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.UUID;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = "meetnear.rate-limits.register-per-ip-per-hour=10000")
@AutoConfigureMockMvc
@Import(TestInfraConfig.class)
class CommunityCreateIT {

    @Autowired MockMvc mvc;
    @Autowired RateLimiter rateLimiter;
    @Autowired CityRepository cities;
    @Autowired CategoryRepository categories;
    @MockitoBean EmailSender email;
    @MockitoBean SmsSender sms;

    String patna;
    String trekking;

    @BeforeEach
    void setUp() {
        rateLimiter.clear();
        patna = cities.findBySlug("patna").orElseThrow().getId().toString();
        trekking = categories.findByActiveTrueOrderBySortOrderAsc().stream().filter(c -> c.getSlug().equals("trekking")).findFirst().orElseThrow().getId().toString();
    }

    TestBrowser user(String name, boolean verify) throws Exception {
        String addr = "c-" + UUID.randomUUID().toString().substring(0, 10) + "@example.test";
        TestBrowser b = new TestBrowser(mvc);
        b.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"%s\",\"email\":\"%s\",\"password\":\"walks2026x\"}".formatted(name, addr))).andExpect(status().isCreated());
        if (verify) {
            ArgumentCaptor<String> subject = ArgumentCaptor.forClass(String.class);
            verify(email, atLeastOnce()).send(eq(addr), subject.capture(), anyString());
            Matcher m = Pattern.compile("(\\d{6})").matcher(subject.getValue());
            assertThat(m.find()).isTrue();
            b.perform(post("/api/v1/auth/verify-email").contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"" + m.group(1) + "\"}")).andExpect(status().isOk());
        }
        return b;
    }

    String body(String name, String extra) {
        return """
                {"name":"%s","tagline":"Sunrise treks every weekend near the city","description":"We pick an easy-to-moderate trek every weekend and carpool from the city. Beginners welcome.",
                 "cityId":"%s","categoryId":"%s","coverMediaId":null,"interests":["Day hikes"," Sunrise "],"guidelines":["Leave no trace"],
                 "recurring":[{"title":"Sunday trek","schedule":"Sundays · 5:00 AM"}]%s}""".formatted(name, patna, trekking, extra);
    }

    @Test
    void startEditAndListCommunities() throws Exception {
        mvc.perform(post("/api/v1/communities").contentType(MediaType.APPLICATION_JSON).content(body("Patna Trekkers", ""))).andExpect(status().isUnauthorized());
        user("Not Verified", false).perform(post("/api/v1/communities").contentType(MediaType.APPLICATION_JSON).content(body("Patna Trekkers", "")))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("EMAIL_NOT_VERIFIED"));

        TestBrowser owner = user("Ravi Kumar", true);
        owner.perform(post("/api/v1/communities").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\",\"tagline\":\"short\",\"description\":\"tiny\",\"interests\":[],\"guidelines\":[],\"recurring\":[]}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.length()").value(5));

        String name = "Patna Trekkers " + UUID.randomUUID().toString().substring(0, 4);
        String created = owner.body(post("/api/v1/communities").contentType(MediaType.APPLICATION_JSON).content(body(name, "")));
        String slug = JsonPath.read(created, "$.slug");
        assertThat(slug).startsWith("patna-trekkers-").endsWith("-patna");
        assertThat((Integer) JsonPath.read(created, "$.memberCount")).isEqualTo(1);
        assertThat((Boolean) JsonPath.read(created, "$.viewer.isOwner")).isTrue();
        assertThat((java.util.List<String>) JsonPath.read(created, "$.interests")).containsExactly("Day hikes", "Sunrise");

        // Same name again gets a unique slug.
        String again = JsonPath.read(owner.body(post("/api/v1/communities").contentType(MediaType.APPLICATION_JSON).content(body(name, ""))), "$.slug");
        assertThat(again).isEqualTo(slug + "-2");

        mvc.perform(get("/api/v1/communities").param("q", name)).andExpect(jsonPath("$.totalItems").value(2));

        // Edit: organiser only.
        owner.perform(put("/api/v1/communities/" + slug).contentType(MediaType.APPLICATION_JSON).content(body("Patna Weekend Trekkers", "")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Patna Weekend Trekkers")).andExpect(jsonPath("$.slug").value(slug));
        owner.perform(get("/api/v1/communities/" + slug + "/edit")).andExpect(status().isOk()).andExpect(jsonPath("$.recurring[0].title").value("Sunday trek"));
        TestBrowser member = user("Neha Singh", false);
        member.perform(put("/api/v1/communities/" + slug).contentType(MediaType.APPLICATION_JSON).content(body("Hijacked", ""))).andExpect(status().isForbidden());
        member.perform(get("/api/v1/communities/" + slug + "/edit")).andExpect(status().isForbidden());

        // My communities shows roles.
        member.perform(post("/api/v1/communities/" + slug + "/join")).andExpect(status().isOk());
        member.perform(get("/api/v1/me/communities")).andExpect(jsonPath("$[?(@.slug=='" + slug + "')].myRole").value("MEMBER"));
        owner.perform(get("/api/v1/me/communities")).andExpect(jsonPath("$[?(@.slug=='" + slug + "')].myRole").value("OWNER"));

        // The organiser can host inside the community.
        String communityId = JsonPath.read(created, "$.id");
        String start = java.time.Instant.now().plus(java.time.Duration.ofDays(3)).toString();
        String end = java.time.Instant.now().plus(java.time.Duration.ofDays(3)).plus(java.time.Duration.ofHours(4)).toString();
        owner.perform(post("/api/v1/activities").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"Sunrise trek","description":"An easy sunrise trek for the community, carpool from the city.","categoryId":"%s","cityId":"%s",
                 "communityId":"%s","venueName":"Trailhead","venueAddress":"Near Patna","meetingPoint":"Parking lot","location":{"lat":25.6,"lng":85.14},
                 "startsAt":"%s","endsAt":"%s","timezone":"Asia/Kolkata","minParticipants":2,"maxParticipants":10,"feePaise":0,
                 "visibility":"PUBLIC","joinMode":"AUTO","rules":[],"cancellationPolicy":"Leave two hours before if you can't come."}""".formatted(trekking, patna, communityId, start, end)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.community.slug").value(slug));
    }

    @Test
    void coverMustBeYourOwnCommunityCover() throws Exception {
        TestBrowser owner = user("Ira Das", true);
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(800, 400, BufferedImage.TYPE_INT_RGB), "png", png);
        String activityCover = JsonPath.read(owner.body(multipart("/api/v1/media").file(new MockMultipartFile("file", "c.png", "image/png", png.toByteArray()))), "$.id");
        owner.perform(post("/api/v1/communities").contentType(MediaType.APPLICATION_JSON).content(body("Cover Test", "").replace("\"coverMediaId\":null", "\"coverMediaId\":\"" + activityCover + "\"")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("coverMediaId"));
        String communityCover = JsonPath.read(owner.body(multipart("/api/v1/media").file(new MockMultipartFile("file", "c.png", "image/png", png.toByteArray())).param("purpose", "COMMUNITY_COVER")), "$.id");
        owner.perform(post("/api/v1/communities").contentType(MediaType.APPLICATION_JSON).content(body("Cover Test", "").replace("\"coverMediaId\":null", "\"coverMediaId\":\"" + communityCover + "\"")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.coverImageUrl").value("/api/v1/media/" + communityCover));
    }
}
