package in.meetnear.common.ratelimit;

import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Sliding-window rate limiter.
 * In-memory for the single-instance phase; swap for a Redis-backed implementation (Bucket4j) before
 * running more than one backend instance — the interface used by callers stays the same.
 */
@Component
public class RateLimiter {

    private final Map<String, Deque<Long>> windows = new ConcurrentHashMap<>();
    private final Clock clock;

    public RateLimiter(Clock clock) {
        this.clock = clock;
    }

    /** Records a hit and throws RATE_LIMITED if more than {@code limit} hits happened within {@code window}. */
    public void hit(String key, int limit, Duration window) {
        if (!tryHit(key, limit, window)) throw new ApiException(ErrorCode.RATE_LIMITED);
    }

    public boolean tryHit(String key, int limit, Duration window) {
        long now = clock.millis();
        long cutoff = now - window.toMillis();
        Deque<Long> q = windows.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && q.peekFirst() < cutoff) q.pollFirst();
            if (q.size() >= limit) return false;
            q.addLast(now);
            return true;
        }
    }

    /** Throws if the key is already at its limit, without recording a hit (e.g. check failures before attempting login). */
    public void check(String key, int limit, Duration window) {
        Deque<Long> q = windows.get(key);
        if (q == null) return;
        long cutoff = clock.millis() - window.toMillis();
        synchronized (q) {
            while (!q.isEmpty() && q.peekFirst() < cutoff) q.pollFirst();
            if (q.size() >= limit) throw new ApiException(ErrorCode.RATE_LIMITED);
        }
    }

    public void reset(String key) {
        windows.remove(key);
    }

    /** Clears every window (tests; an admin "unlock" action can use {@link #reset(String)}). */
    public void clear() {
        windows.clear();
    }

    @Scheduled(fixedDelay = 600_000)
    void evictIdle() {
        long cutoff = clock.millis() - Duration.ofHours(2).toMillis();
        windows.entrySet().removeIf(e -> {
            synchronized (e.getValue()) {
                return e.getValue().isEmpty() || e.getValue().peekLast() < cutoff;
            }
        });
    }
}
