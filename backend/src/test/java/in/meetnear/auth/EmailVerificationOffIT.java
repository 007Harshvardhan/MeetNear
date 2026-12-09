package in.meetnear.auth;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import in.meetnear.catalog.CategoryRepository;
import in.meetnear.catalog.CityRepository;
import in.meetnear.common.notify.EmailSender;
import in.meetnear.common.notify.SmsSender;
import in.meetnear.common.ratelimit.RateLimiter;
import in.meetnear.support.TestBrowser;
import in.meetnear.support.TestInfraConfig;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** EMAIL_VERIFICATION=false: no code is emailed, the account stays "not verified", and hosting still works. */
@SpringBootTest(properties = "meetnear.email-verification=false")
@AutoConfigureMockMvc
@Import(TestInfraConfig.class)
class EmailVerificationOffIT {

    @Autowired MockMvc mvc;
    @Autowired RateLimiter rateLimiter;
    @Autowired CityRepository cities;
    @Autowired CategoryRepository categories;
    @MockitoBean EmailSender email;
    @MockitoBean SmsSender sms;

    @Test
    void signUpSendsNoCodeAndHostingIsAllowed() throws Exception {
        rateLimiter.clear();
        String addr = "nv-" + UUID.randomUUID().toString().substring(0, 10) + "@example.test";
        TestBrowser b = new TestBrowser(mvc);
        b.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Asha Verma\",\"email\":\"%s\",\"password\":\"walks2026x\"}".formatted(addr)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.emailVerified").value(false));
        verify(email, never()).send(anyString(), anyString(), anyString());

        // Resending is a no-op rather than an email nobody can receive.
        b.perform(post("/api/v1/auth/verify-email/resend")).andExpect(status().is2xxSuccessful());
        verify(email, never()).send(anyString(), anyString(), anyString());

        String patna = cities.findBySlug("patna").orElseThrow().getId().toString();
        String trekking = categories.findByActiveTrueOrderBySortOrderAsc().stream().filter(c -> c.getSlug().equals("trekking")).findFirst().orElseThrow().getId().toString();

        b.perform(post("/api/v1/communities").contentType(MediaType.APPLICATION_JSON).content("""
                {"name":"Patna Walkers %s","tagline":"Evening walks along the Ganga every week","description":"A relaxed evening walk along the ghats, all paces welcome. We meet at the same spot each week.",
                 "cityId":"%s","categoryId":"%s","coverMediaId":null,"interests":[],"guidelines":[],"recurring":[]}""".formatted(UUID.randomUUID().toString().substring(0, 4), patna, trekking)))
                .andExpect(status().isCreated());

        String start = Instant.now().plus(Duration.ofDays(3)).toString();
        String end = Instant.now().plus(Duration.ofDays(3)).plus(Duration.ofHours(3)).toString();
        b.perform(post("/api/v1/activities").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"Evening ghat walk","description":"An easy evening walk along the ghats with a chai stop on the way.","categoryId":"%s","cityId":"%s",
                 "venueName":"Gandhi Ghat","venueAddress":"Patna","meetingPoint":"Ghat steps","location":{"lat":25.62,"lng":85.15},
                 "startsAt":"%s","endsAt":"%s","timezone":"Asia/Kolkata","minParticipants":2,"maxParticipants":10,"feePaise":0,
                 "visibility":"PUBLIC","joinMode":"AUTO","rules":[],"cancellationPolicy":"Tell the group two hours before if you can't come."}""".formatted(trekking, patna, start, end)))
                .andExpect(status().isCreated());

        b.perform(get("/api/v1/users/me")).andExpect(jsonPath("$.emailVerified").value(false));
    }
}
