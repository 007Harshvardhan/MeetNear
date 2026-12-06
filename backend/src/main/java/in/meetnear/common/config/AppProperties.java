package in.meetnear.common.config;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "meetnear")
public record AppProperties(
        String frontendUrl,
        List<String> allowedOrigins,
        String mailFrom,
        Jwt jwt,
        Cookies cookies,
        RateLimits rateLimits) {

    public record Jwt(String issuer, Duration accessTokenTtl, Duration refreshTokenTtl, String secret, String privateKeyPath, String publicKeyPath) {}

    public record Cookies(boolean secure, String domain) {}

    /**
     * Per-IP limits. Keep them generous: many Indian mobile users share one public IP (carrier-grade NAT),
     * so per-account limits (login failures, OTP sends) do most of the protecting.
     */
    public record RateLimits(int registerPerIpPerHour, int loginPerIpPer15Min, int forgotPerIpPerHour) {}
}
