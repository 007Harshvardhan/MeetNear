package in.meetnear.common;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import in.meetnear.common.config.AppProperties;
import java.lang.reflect.Constructor;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

class BrevoEmailSenderTest {

    @Test
    void postsToBrevoWithKeySenderAndHtml() throws Exception {
        AtomicReference<String> body = new AtomicReference<>();
        AtomicReference<String> key = new AtomicReference<>();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v3/smtp/email", ex -> {
            key.set(ex.getRequestHeaders().getFirst("api-key"));
            body.set(new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] ok = "{\"messageId\":\"x\"}".getBytes();
            ex.sendResponseHeaders(201, ok.length);
            ex.getResponseBody().write(ok);
            ex.close();
        });
        server.start();
        try {
            var props = new AppProperties("http://localhost:3000", java.util.List.of(), "MeetNear Team <hello@example.test>", null, null, null);
            Class<?> cls = Class.forName("in.meetnear.common.notify.BrevoEmailSender");
            Constructor<?> c = cls.getDeclaredConstructor(AppProperties.class, String.class, String.class);
            c.setAccessible(true);
            Object sender = c.newInstance(props, "test-key", "http://127.0.0.1:" + server.getAddress().getPort());
            ((in.meetnear.common.notify.EmailSender) sender).send("asha@example.test", "Your MeetNear verification code: 123456", "Your code is 123456\nhttps://meetnear.test/x");
        } finally {
            server.stop(0);
        }
        assertThat(key.get()).isEqualTo("test-key");
        assertThat(body.get()).contains("\"email\":\"hello@example.test\"").contains("\"name\":\"MeetNear Team\"")
                .contains("asha@example.test").contains("htmlContent").contains("123456");
    }
}
