package in.meetnear.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import in.meetnear.audit.AuditService;
import in.meetnear.catalog.CityRepository;
import in.meetnear.catalog.InterestRepository;
import in.meetnear.common.notify.EmailSender;
import in.meetnear.common.notify.SmsSender;
import in.meetnear.support.MutableClock;
import in.meetnear.support.TestInfraConfig;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestInfraConfig.class)
class AuthFlowIT {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final String PASSWORD = "trail" + UUID.randomUUID().toString().substring(0, 6) + "9";

    @Autowired MockMvc mvc;
    @Autowired MutableClock clock;
    @Autowired AuditService audit;
    @Autowired CityRepository cities;
    @Autowired InterestRepository interests;
    @MockitoBean EmailSender email;
    @MockitoBean SmsSender sms;

    /** Minimal cookie-jar so requests behave like a browser session. */
    static final class Browser {
        final Map<String, Cookie> jar = new HashMap<>();

        void absorb(MockHttpServletResponse res) {
            for (Cookie c : res.getCookies()) {
                if (c.getMaxAge() == 0) jar.remove(c.getName());
                else jar.put(c.getName(), c);
            }
        }

        MockHttpServletRequestBuilder with(MockHttpServletRequestBuilder b) {
            return jar.isEmpty() ? b : b.cookie(jar.values().toArray(Cookie[]::new));
        }

        String value(String name) {
            return jar.containsKey(name) ? jar.get(name).getValue() : null;
        }
    }

    @Autowired in.meetnear.common.ratelimit.RateLimiter rateLimiter;

    @org.junit.jupiter.api.BeforeEach
    void isolate() {
        clock.reset();
        rateLimiter.clear(); // every MockMvc request comes from 127.0.0.1
    }

    @AfterEach
    void resetClock() {
        clock.reset();
    }

    private static String uniqueEmail() {
        return "user" + SEQ.incrementAndGet() + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.test";
    }

    private ResultActions call(Browser b, MockHttpServletRequestBuilder req) throws Exception {
        ResultActions r = mvc.perform(b.with(req));
        b.absorb(r.andReturn().getResponse());
        return r;
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder b, String body) {
        return b.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private Browser register(String emailAddr) throws Exception {
        Browser b = new Browser();
        call(b, json(post("/api/v1/auth/register"), """
                {"fullName":"Asha Kumari","email":"%s","password":"%s"}""".formatted(emailAddr, PASSWORD)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(emailAddr.toLowerCase()))
                .andExpect(jsonPath("$.emailVerified").value(false));
        return b;
    }

    private String lastEmailCode(String to) {
        ArgumentCaptor<String> subject = ArgumentCaptor.forClass(String.class);
        verify(email, org.mockito.Mockito.atLeastOnce()).send(eq(to), subject.capture(), anyString());
        Matcher m = Pattern.compile("(\\d{6})").matcher(subject.getValue());
        assertThat(m.find()).isTrue();
        return m.group(1);
    }

    // ------------------------------------------------------------------------------------------

    @Test
    void registerVerifyLoginRefreshLogout() throws Exception {
        String addr = uniqueEmail();
        Browser b = register(addr);
        assertThat(b.jar).containsKeys(AuthCookies.ACCESS, AuthCookies.REFRESH, AuthCookies.HINT);
        assertThat(b.jar.get(AuthCookies.ACCESS).isHttpOnly()).isTrue();
        assertThat(b.jar.get(AuthCookies.REFRESH).isHttpOnly()).isTrue();
        assertThat(b.jar.get(AuthCookies.HINT).isHttpOnly()).isFalse();

        call(b, json(post("/api/v1/auth/verify-email"), "{\"code\":\"000000\"}")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_CODE"));
        call(b, json(post("/api/v1/auth/verify-email"), "{\"code\":\"" + lastEmailCode(addr) + "\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.emailVerified").value(true));

        call(b, get("/api/v1/users/me")).andExpect(status().isOk()).andExpect(jsonPath("$.fullName").value("Asha Kumari"));

        String before = b.value(AuthCookies.REFRESH);
        call(b, post("/api/v1/auth/refresh")).andExpect(status().isNoContent());
        assertThat(b.value(AuthCookies.REFRESH)).isNotEqualTo(before);

        call(b, post("/api/v1/auth/logout")).andExpect(status().isNoContent());
        assertThat(b.jar).doesNotContainKeys(AuthCookies.ACCESS, AuthCookies.REFRESH, AuthCookies.HINT);
        call(b, get("/api/v1/users/me")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));

        Browser again = new Browser();
        call(again, json(post("/api/v1/auth/login"), """
                {"email":"%s","password":"%s"}""".formatted(addr.toUpperCase(), PASSWORD))).andExpect(status().isOk());
        call(again, get("/api/v1/users/me")).andExpect(status().isOk()).andExpect(jsonPath("$.emailVerified").value(true));

        UUID id = UUID.fromString(com.jayway.jsonpath.JsonPath.read(mvc.perform(again.with(get("/api/v1/users/me"))).andReturn().getResponse().getContentAsString(), "$.id"));
        assertThat(audit.actionsFor(id)).contains("USER_REGISTERED", "EMAIL_VERIFIED", "LOGOUT", "LOGIN_SUCCEEDED");
    }

    @Test
    void duplicateEmailIsRejectedCaseInsensitively() throws Exception {
        String addr = uniqueEmail();
        register(addr);
        mvc.perform(json(post("/api/v1/auth/register"), """
                {"fullName":"Someone Else","email":"%s","password":"%s"}""".formatted(addr.toUpperCase(), PASSWORD)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("EMAIL_TAKEN"));
    }

    @Test
    void weakPasswordsAndBadInputAreRejected() throws Exception {
        mvc.perform(json(post("/api/v1/auth/register"), """
                {"fullName":"Asha","email":"%s","password":"lettersonly"}""".formatted(uniqueEmail())))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        mvc.perform(json(post("/api/v1/auth/register"), "{\"fullName\":\"\",\"email\":\"nope\",\"password\":\"\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.length()").value(3));
        mvc.perform(json(post("/api/v1/auth/register"), "not json")).andExpect(status().isBadRequest());
    }

    @Test
    void wrongPasswordIsGenericAndLocksOutAfterFiveFailures() throws Exception {
        String addr = uniqueEmail();
        register(addr);
        String bad = "{\"email\":\"%s\",\"password\":\"wrong-pass-1\"}".formatted(addr);
        for (int i = 0; i < 5; i++) {
            mvc.perform(json(post("/api/v1/auth/login"), bad)).andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
        }
        mvc.perform(json(post("/api/v1/auth/login"), bad)).andExpect(status().isTooManyRequests());
        // Even the right password is refused while locked out.
        mvc.perform(json(post("/api/v1/auth/login"), "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(addr, PASSWORD)))
                .andExpect(status().isTooManyRequests());
        // Unknown accounts get exactly the same answer as wrong passwords.
        mvc.perform(json(post("/api/v1/auth/login"), "{\"email\":\"%s\",\"password\":\"x1234567\"}".formatted(uniqueEmail())))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void reusingARotatedRefreshTokenRevokesTheWholeFamily() throws Exception {
        Browser b = register(uniqueEmail());
        String stolen = b.value(AuthCookies.REFRESH);
        call(b, post("/api/v1/auth/refresh")).andExpect(status().isNoContent());

        // Inside the 30 s grace window a stale token is refused but does not nuke the session (two-tab race).
        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie(AuthCookies.REFRESH, stolen))).andExpect(status().isUnauthorized());
        call(b, post("/api/v1/auth/refresh")).andExpect(status().isNoContent());

        // Later, reuse of the original token is treated as theft: the legitimate session dies too.
        clock.advance(Duration.ofMinutes(2));
        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie(AuthCookies.REFRESH, stolen)))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("SESSION_EXPIRED"));
        call(b, post("/api/v1/auth/refresh")).andExpect(status().isUnauthorized());
        assertThat(b.jar).doesNotContainKey(AuthCookies.REFRESH);
    }

    @Test
    void expiredAccessCookieDoesNotBlockRefreshOrLogin() throws Exception {
        String addr = uniqueEmail();
        Browser b = register(addr);
        clock.advance(Duration.ofMinutes(16)); // access token expired
        call(b, get("/api/v1/users/me")).andExpect(status().isUnauthorized());
        call(b, post("/api/v1/auth/refresh")).andExpect(status().isNoContent());
        call(b, get("/api/v1/users/me")).andExpect(status().isOk());

        clock.advance(Duration.ofMinutes(16));
        call(b, json(post("/api/v1/auth/login"), "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(addr, PASSWORD)))
                .andExpect(status().isOk());
    }

    @Test
    void refreshTokensExpire() throws Exception {
        Browser b = register(uniqueEmail());
        clock.advance(Duration.ofDays(31));
        call(b, post("/api/v1/auth/refresh")).andExpect(status().isUnauthorized());
    }

    @Test
    void passwordResetSignsOutEverywhereAndLinksAreSingleUse() throws Exception {
        String addr = uniqueEmail();
        Browser b = register(addr);
        clearInvocations(email);

        mvc.perform(json(post("/api/v1/auth/password/forgot"), "{\"email\":\"%s\"}".formatted(addr))).andExpect(status().isAccepted());
        // Unknown email: same response, no email sent.
        mvc.perform(json(post("/api/v1/auth/password/forgot"), "{\"email\":\"%s\"}".formatted(uniqueEmail()))).andExpect(status().isAccepted());

        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(email).send(eq(addr), eq("Reset your MeetNear password"), body.capture());
        Matcher m = Pattern.compile("token=([A-Za-z0-9_-]+)").matcher(body.getValue());
        assertThat(m.find()).isTrue();
        String token = m.group(1);

        String newPassword = "newtrail2026x";
        mvc.perform(json(post("/api/v1/auth/password/reset"), "{\"token\":\"%s\",\"newPassword\":\"%s\"}".formatted(token, newPassword)))
                .andExpect(status().isNoContent());
        mvc.perform(json(post("/api/v1/auth/password/reset"), "{\"token\":\"%s\",\"newPassword\":\"%s\"}".formatted(token, newPassword)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_TOKEN"));

        call(b, post("/api/v1/auth/refresh")).andExpect(status().isUnauthorized()); // old session revoked
        mvc.perform(json(post("/api/v1/auth/login"), "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(addr, PASSWORD)))
                .andExpect(status().isUnauthorized());
        mvc.perform(json(post("/api/v1/auth/login"), "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(addr, newPassword)))
                .andExpect(status().isOk());
    }

    @Test
    void resetLinksExpire() throws Exception {
        String addr = uniqueEmail();
        register(addr);
        clearInvocations(email);
        mvc.perform(json(post("/api/v1/auth/password/forgot"), "{\"email\":\"%s\"}".formatted(addr)));
        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(email).send(eq(addr), anyString(), body.capture());
        Matcher m = Pattern.compile("token=([A-Za-z0-9_-]+)").matcher(body.getValue());
        assertThat(m.find()).isTrue();
        clock.advance(Duration.ofMinutes(31));
        mvc.perform(json(post("/api/v1/auth/password/reset"), "{\"token\":\"%s\",\"newPassword\":\"another2026x\"}".formatted(m.group(1))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void phoneVerificationAndUniqueness() throws Exception {
        Browser a = register(uniqueEmail());
        call(a, json(post("/api/v1/auth/phone/send-otp"), "{\"phone\":\"9876543210\"}")).andExpect(status().isBadRequest());
        String phone = "+9198" + String.format("%08d", Math.abs(UUID.randomUUID().hashCode()) % 100_000_000);
        call(a, json(post("/api/v1/auth/phone/send-otp"), "{\"phone\":\"%s\"}".formatted(phone))).andExpect(status().isAccepted());
        ArgumentCaptor<String> msg = ArgumentCaptor.forClass(String.class);
        verify(sms).send(eq(phone), msg.capture());
        Matcher m = Pattern.compile("(\\d{6})").matcher(msg.getValue());
        assertThat(m.find()).isTrue();

        // Code is bound to the number it was sent to.
        call(a, json(post("/api/v1/auth/phone/verify"), "{\"phone\":\"+919999999999\",\"code\":\"%s\"}".formatted(m.group(1))))
                .andExpect(status().isBadRequest());
        call(a, json(post("/api/v1/auth/phone/verify"), "{\"phone\":\"%s\",\"code\":\"%s\"}".formatted(phone, m.group(1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phoneVerified").value(true))
                .andExpect(jsonPath("$.phoneMasked").value("+91 •••••• " + phone.substring(phone.length() - 4)));

        Browser other = register(uniqueEmail());
        call(other, json(post("/api/v1/auth/phone/send-otp"), "{\"phone\":\"%s\"}".formatted(phone)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PHONE_TAKEN"));
    }

    @Test
    void profileUpdateAndPrivacy() throws Exception {
        Browser owner = register(uniqueEmail());
        String id = com.jayway.jsonpath.JsonPath.read(mvc.perform(owner.with(get("/api/v1/users/me"))).andReturn().getResponse().getContentAsString(), "$.id");
        UUID patna = cities.findBySlug("patna").orElseThrow().getId();
        String interestIds = Arrays.toString(interests.findAll().stream().limit(2).map(i -> "\"" + i.getId() + "\"").toArray());

        call(owner, json(put("/api/v1/users/me"), """
                {"fullName":"Asha K","bio":"Weekend cricketer","cityId":"%s","preferredLanguage":"hi","interestIds":%s,
                 "profileVisibility":"MEMBERS","activityHistoryVisibility":"PRIVATE","locationSharing":"CITY"}""".formatted(patna, interestIds)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.city.slug").value("patna"))
                .andExpect(jsonPath("$.interests.length()").value(2))
                .andExpect(jsonPath("$.preferredLanguage").value("hi"));

        // Signed-out visitors see a limited MEMBERS profile; signed-in members see more. Nobody sees email/phone.
        mvc.perform(get("/api/v1/users/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.limited").value(true)).andExpect(jsonPath("$.bio").doesNotExist())
                .andExpect(jsonPath("$.email").doesNotExist());
        Browser member = register(uniqueEmail());
        call(member, get("/api/v1/users/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.limited").value(false)).andExpect(jsonPath("$.bio").value("Weekend cricketer"))
                .andExpect(jsonPath("$.email").doesNotExist()).andExpect(jsonPath("$.phone").doesNotExist());

        // Location sharing OFF removes the stored city entirely.
        call(owner, json(put("/api/v1/users/me"), """
                {"fullName":"Asha K","bio":null,"cityId":"%s","preferredLanguage":"en","interestIds":[],
                 "profileVisibility":"PRIVATE","activityHistoryVisibility":"PRIVATE","locationSharing":"OFF"}""".formatted(patna)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.city").doesNotExist());
        call(member, get("/api/v1/users/" + id)).andExpect(jsonPath("$.limited").value(true));

        call(owner, json(put("/api/v1/users/me"), """
                {"fullName":"A","preferredLanguage":"fr","interestIds":[],"profileVisibility":"PUBLIC","activityHistoryVisibility":"PUBLIC","locationSharing":"CITY"}"""))
                .andExpect(status().isBadRequest());
    }

    @Test
    void securityBoundaries() throws Exception {
        Browser b = register(uniqueEmail());
        // Foreign origins can't make cookie-authenticated state changes.
        call(b, post("/api/v1/auth/logout").header("Origin", "https://evil.example")).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("BAD_ORIGIN"));
        call(b, post("/api/v1/auth/logout").header("Origin", "http://localhost:3000")).andExpect(status().isNoContent());
        // Admin area requires an admin role.
        Browser user = register(uniqueEmail());
        call(user, get("/api/v1/admin/stats")).andExpect(status().isForbidden());
        // Forged tokens are rejected.
        mvc.perform(get("/api/v1/users/me").header("Authorization", "Bearer abc.def.ghi")).andExpect(status().isUnauthorized());
        // Never leak password hashes or tokens in responses.
        String me = mvc.perform(user.with(get("/api/v1/users/me"))).andReturn().getResponse().getContentAsString();
        assertThat(me).doesNotContain("password").doesNotContain("argon2");
        verify(sms, never()).send(anyString(), anyString());
    }

    @Test
    void registrationIsRateLimitedPerIp() throws Exception {
        for (int i = 0; i < 30; i++) register(uniqueEmail()); // default: 30 per IP per hour
        mvc.perform(json(post("/api/v1/auth/register"), """
                {"fullName":"Asha Kumari","email":"%s","password":"%s"}""".formatted(uniqueEmail(), PASSWORD)))
                .andExpect(status().isTooManyRequests()).andExpect(jsonPath("$.code").value("RATE_LIMITED"));
    }

    @Test
    void referenceDataIsPublic() throws Exception {
        mvc.perform(get("/api/v1/cities")).andExpect(status().isOk()).andExpect(jsonPath("$[?(@.slug=='patna')].state").value("Bihar"));
        mvc.perform(get("/api/v1/categories")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(12));
        mvc.perform(get("/api/v1/interests")).andExpect(status().isOk());
    }
}
