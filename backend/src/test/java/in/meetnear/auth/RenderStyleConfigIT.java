package in.meetnear.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import in.meetnear.support.TestBrowser;
import in.meetnear.support.TestInfraConfig;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** The configuration a single-instance host like Render uses: HS256 secret + emails written to the log. */
@SpringBootTest(properties = {
        "meetnear.jwt.secret=test-secret-that-is-definitely-longer-than-32-bytes",
        "meetnear.mail-mode=log",
})
@AutoConfigureMockMvc
@Import(TestInfraConfig.class)
@ExtendWith(OutputCaptureExtension.class)
class RenderStyleConfigIT {

    @Autowired MockMvc mvc;

    @Test
    void signUpVerifyWithLoggedEmailAndHs256Tokens(CapturedOutput output) throws Exception {
        String email = "render-" + UUID.randomUUID().toString().substring(0, 8) + "@example.test";
        TestBrowser b = new TestBrowser(mvc);
        b.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Render Check\",\"email\":\"%s\",\"password\":\"preview2026x\"}".formatted(email)))
                .andExpect(status().isCreated());

        // The verification email is in the log instead of being sent.
        Matcher m = Pattern.compile("\\[EMAIL — not sent\\] to=" + Pattern.quote(email) + " subject=\"Your MeetNear verification code: (\\d{6})\"").matcher(output.getAll());
        assertThat(m.find()).as("verification email written to the log").isTrue();
        b.perform(post("/api/v1/auth/verify-email").contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"" + m.group(1) + "\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.emailVerified").value(true));

        // Tokens are HS256 and accepted.
        String token = b.perform(get("/api/v1/users/me")).andExpect(status().isOk()).andReturn().getRequest().getCookies()[0].getValue();
        String header = new String(Base64.getUrlDecoder().decode(token.split("\\.")[0]), StandardCharsets.UTF_8);
        assertThat(header).contains("\"alg\":\"HS256\"");
        b.perform(post("/api/v1/auth/refresh")).andExpect(status().isNoContent());
        mvc.perform(get("/actuator/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
    }
}
