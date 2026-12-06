package in.meetnear.auth;

import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.nimbusds.jose.proc.SecurityContext;
import in.meetnear.common.config.AppProperties;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.JwsAlgorithm;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

/**
 * Access-token signing, chosen by configuration:
 * <ol>
 *   <li>{@code JWT_SECRET} (≥ 32 bytes) → HS256. Simple to operate on a single backend (e.g. Render generates it).</li>
 *   <li>{@code JWT_PRIVATE_KEY_PATH} + {@code JWT_PUBLIC_KEY_PATH} → RS256, for when other services must verify tokens.</li>
 *   <li>Neither → an ephemeral RS256 key (development only; tokens die on restart).</li>
 * </ol>
 */
@Configuration
class JwtKeyConfig {

    private static final Logger log = LoggerFactory.getLogger(JwtKeyConfig.class);

    /** The algorithm tokens are signed with; {@link AccessTokenService} puts it in the JWS header. */
    record Signing(JwsAlgorithm algorithm, JwtEncoder encoder, JwtDecoder decoder) {}

    @Bean
    Signing jwtSigning(AppProperties props, Clock clock) throws Exception {
        String secret = props.jwt().secret();
        if (secret != null && !secret.isBlank()) {
            byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
            if (bytes.length < 32) throw new IllegalStateException("JWT_SECRET must be at least 32 bytes");
            SecretKey key = new SecretKeySpec(bytes, "HmacSHA256");
            NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
            decoder.setJwtValidator(validators(props, clock));
            return new Signing(MacAlgorithm.HS256, new NimbusJwtEncoder(new ImmutableSecret<SecurityContext>(key)), decoder);
        }

        String priv = props.jwt().privateKeyPath();
        String pub = props.jwt().publicKeyPath();
        KeyPair pair;
        if (priv != null && !priv.isBlank() && pub != null && !pub.isBlank()) {
            pair = new KeyPair(readPublic(Path.of(pub)), readPrivate(Path.of(priv)));
        } else {
            log.warn("No JWT_SECRET or key paths configured — generating an ephemeral RSA key pair. Access tokens will not survive a restart. Never do this in production.");
            KeyPairGenerator gen = KeyPairGenerator.getInstance("RSA");
            gen.initialize(2048);
            pair = gen.generateKeyPair();
        }
        RSAKey rsa = new RSAKey.Builder((RSAPublicKey) pair.getPublic()).privateKey((RSAPrivateKey) pair.getPrivate()).keyID("meetnear-1").build();
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withPublicKey(rsa.toRSAPublicKey()).signatureAlgorithm(SignatureAlgorithm.RS256).build();
        decoder.setJwtValidator(validators(props, clock));
        return new Signing(SignatureAlgorithm.RS256, new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(rsa))), decoder);
    }

    @Bean
    JwtEncoder jwtEncoder(Signing signing) {
        return signing.encoder();
    }

    @Bean
    JwtDecoder jwtDecoder(Signing signing) {
        return signing.decoder();
    }

    /** Same clock as token issuance, with a small skew allowance. */
    private static DelegatingOAuth2TokenValidator<org.springframework.security.oauth2.jwt.Jwt> validators(AppProperties props, Clock clock) {
        JwtTimestampValidator timestamps = new JwtTimestampValidator(Duration.ofSeconds(30));
        timestamps.setClock(clock);
        return new DelegatingOAuth2TokenValidator<>(timestamps, new JwtIssuerValidator(props.jwt().issuer()));
    }

    private static byte[] pemBody(Path path) throws IOException {
        String pem = Files.readString(path).replaceAll("-----(BEGIN|END) [A-Z ]+-----", "").replaceAll("\\s", "");
        return Base64.getDecoder().decode(pem);
    }

    private static RSAPublicKey readPublic(Path path) throws Exception {
        return (RSAPublicKey) KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(pemBody(path)));
    }

    private static RSAPrivateKey readPrivate(Path path) throws Exception {
        return (RSAPrivateKey) KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(pemBody(path)));
    }
}
