package in.meetnear.auth;

import in.meetnear.common.config.AppProperties;
import in.meetnear.users.User;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

/** Short-lived signed access tokens (HS256 or RS256, see JwtKeyConfig). Claims: sub = user id, roles, ev = email verified. */
@Service
class AccessTokenService {

    private final JwtEncoder encoder;
    private final JwtKeyConfig.Signing signing;
    private final AppProperties props;
    private final Clock clock;

    AccessTokenService(JwtEncoder encoder, JwtKeyConfig.Signing signing, AppProperties props, Clock clock) {
        this.encoder = encoder;
        this.signing = signing;
        this.props = props;
        this.clock = clock;
    }

    String issue(User user) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(props.jwt().issuer())
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(props.jwt().accessTokenTtl()))
                .claim("roles", List.of(user.getRole().name()))
                .claim("ev", user.isEmailVerified())
                .build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(signing.algorithm()).build(), claims)).getTokenValue();
    }
}
