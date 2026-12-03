package in.meetnear.auth;

import in.meetnear.common.config.AppProperties;
import java.time.Duration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * Session cookies:
 * <ul>
 *   <li>{@code mn_at} — access JWT, httpOnly, lifetime = access-token TTL.</li>
 *   <li>{@code mn_rt} — opaque refresh token, httpOnly.</li>
 *   <li>{@code mn_session} — non-secret "1" hint (not httpOnly) so the web app knows a session may exist
 *       without calling the API on every page. Never trusted for authorisation.</li>
 * </ul>
 * All are SameSite=Lax; Secure in production. The web app proxies /api/v1 so cookies are first-party.
 */
@Component
public class AuthCookies {

    public static final String ACCESS = "mn_at";
    public static final String REFRESH = "mn_rt";
    public static final String HINT = "mn_session";

    private final AppProperties props;

    AuthCookies(AppProperties props) {
        this.props = props;
    }

    void write(HttpHeaders headers, String accessToken, String refreshToken) {
        headers.add(HttpHeaders.SET_COOKIE, cookie(ACCESS, accessToken, props.jwt().accessTokenTtl(), true).toString());
        headers.add(HttpHeaders.SET_COOKIE, cookie(REFRESH, refreshToken, props.jwt().refreshTokenTtl(), true).toString());
        headers.add(HttpHeaders.SET_COOKIE, cookie(HINT, "1", props.jwt().refreshTokenTtl(), false).toString());
    }

    /** Replaces only the access token (e.g. after email verification changes its claims). */
    void writeAccess(HttpHeaders headers, String accessToken) {
        headers.add(HttpHeaders.SET_COOKIE, cookie(ACCESS, accessToken, props.jwt().accessTokenTtl(), true).toString());
    }

    void clear(HttpHeaders headers) {
        for (String name : new String[] {ACCESS, REFRESH}) headers.add(HttpHeaders.SET_COOKIE, cookie(name, "", Duration.ZERO, true).toString());
        headers.add(HttpHeaders.SET_COOKIE, cookie(HINT, "", Duration.ZERO, false).toString());
    }

    private ResponseCookie cookie(String name, String value, Duration maxAge, boolean httpOnly) {
        ResponseCookie.ResponseCookieBuilder b = ResponseCookie.from(name, value)
                .httpOnly(httpOnly)
                .secure(props.cookies().secure())
                .sameSite("Lax")
                .path("/")
                .maxAge(maxAge);
        if (props.cookies().domain() != null && !props.cookies().domain().isBlank()) b.domain(props.cookies().domain());
        return b.build();
    }
}
