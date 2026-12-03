package in.meetnear.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import in.meetnear.common.error.ApiException;
import in.meetnear.common.persistence.Uuid7;
import in.meetnear.common.ratelimit.RateLimiter;
import in.meetnear.support.MutableClock;
import java.time.Duration;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CommonUnitTest {

    @Test
    void uuid7IsVersion7AndTimeOrdered() throws InterruptedException {
        UUID a = Uuid7.next();
        Thread.sleep(2);
        UUID b = Uuid7.next();
        assertThat(a.version()).isEqualTo(7);
        assertThat(a.variant()).isEqualTo(2);
        assertThat(a.compareTo(b)).isNegative();
    }

    @Test
    void secretsAreRandomAndHashesStable() {
        Set<String> tokens = new HashSet<>();
        for (int i = 0; i < 1000; i++) tokens.add(Secrets.token());
        assertThat(tokens).hasSize(1000);
        assertThat(Secrets.numericCode()).matches("\\d{6}");
        assertThat(Secrets.sha256("abc")).isEqualTo("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
        assertThat(Secrets.constantTimeEquals("x", "x")).isTrue();
        assertThat(Secrets.constantTimeEquals("x", "y")).isFalse();
    }

    @Test
    void rateLimiterSlidingWindow() {
        MutableClock clock = new MutableClock();
        RateLimiter rl = new RateLimiter(clock);
        for (int i = 0; i < 3; i++) rl.hit("k", 3, Duration.ofMinutes(1));
        assertThatThrownBy(() -> rl.hit("k", 3, Duration.ofMinutes(1))).isInstanceOf(ApiException.class);
        rl.hit("other", 3, Duration.ofMinutes(1)); // keys are independent
        clock.advance(Duration.ofSeconds(61));
        rl.hit("k", 3, Duration.ofMinutes(1)); // window slid
        rl.reset("k");
        rl.check("k", 1, Duration.ofMinutes(1));
    }
}
