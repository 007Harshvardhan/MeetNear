package in.meetnear.support;

import jakarta.servlet.http.Cookie;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;

/** A cookie jar around MockMvc so a test user behaves like a browser session. */
public final class TestBrowser {
    private final MockMvc mvc;
    private final Map<String, Cookie> jar = new ConcurrentHashMap<>();

    public TestBrowser(MockMvc mvc) {
        this.mvc = mvc;
    }

    public <B extends AbstractMockHttpServletRequestBuilder<B>> ResultActions perform(B req) throws Exception {
        if (!jar.isEmpty()) req = req.cookie(jar.values().toArray(Cookie[]::new));
        ResultActions r = mvc.perform(req);
        MockHttpServletResponse res = r.andReturn().getResponse();
        for (Cookie c : res.getCookies()) {
            if (c.getMaxAge() == 0) jar.remove(c.getName());
            else jar.put(c.getName(), c);
        }
        return r;
    }

    public <B extends AbstractMockHttpServletRequestBuilder<B>> String body(B req) throws Exception {
        return perform(req).andReturn().getResponse().getContentAsString();
    }
}
