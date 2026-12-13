package com.sukhamphysio.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RateLimiterService {

    private final int maxLoginAttempts;
    private final long loginWindowSeconds;
    private final int maxPublicLookupPerMinute;

    private final Map<String, Deque<Instant>> loginFailures = new ConcurrentHashMap<>();
    private final Map<String, Deque<Instant>> publicLookups = new ConcurrentHashMap<>();

    public RateLimiterService(
            @Value("${app.security.login-rate-limit-attempts:5}") int maxLoginAttempts,
            @Value("${app.security.login-rate-limit-window-minutes:15}") long loginWindowMinutes,
            @Value("${app.security.public-lookup-rate-limit-per-minute:20}") int maxPublicLookupPerMinute
    ) {
        this.maxLoginAttempts = maxLoginAttempts;
        this.loginWindowSeconds = loginWindowMinutes * 60;
        this.maxPublicLookupPerMinute = maxPublicLookupPerMinute;
    }

    public boolean isLoginBlocked(String key) {
        return countRecent(loginFailures, key, loginWindowSeconds) >= maxLoginAttempts;
    }

    public void recordLoginFailure(String key) {
        recordEvent(loginFailures, key, loginWindowSeconds);
    }

    public void clearLoginFailures(String key) {
        loginFailures.remove(key);
    }

    public boolean allowPublicLookup(String key) {
        Deque<Instant> bucket = publicLookups.computeIfAbsent(key, k -> new ArrayDeque<>());
        Instant cutoff = Instant.now().minusSeconds(60);
        synchronized (bucket) {
            while (!bucket.isEmpty() && bucket.peekFirst().isBefore(cutoff)) {
                bucket.pollFirst();
            }
            if (bucket.size() >= maxPublicLookupPerMinute) {
                return false;
            }
            bucket.addLast(Instant.now());
            return true;
        }
    }

    private int countRecent(Map<String, Deque<Instant>> map, String key, long windowSeconds) {
        Deque<Instant> bucket = map.get(key);
        if (bucket == null) {
            return 0;
        }
        Instant cutoff = Instant.now().minusSeconds(windowSeconds);
        synchronized (bucket) {
            while (!bucket.isEmpty() && bucket.peekFirst().isBefore(cutoff)) {
                bucket.pollFirst();
            }
            return bucket.size();
        }
    }

    private void recordEvent(Map<String, Deque<Instant>> map, String key, long windowSeconds) {
        Deque<Instant> bucket = map.computeIfAbsent(key, k -> new ArrayDeque<>());
        Instant cutoff = Instant.now().minusSeconds(windowSeconds);
        synchronized (bucket) {
            while (!bucket.isEmpty() && bucket.peekFirst().isBefore(cutoff)) {
                bucket.pollFirst();
            }
            bucket.addLast(Instant.now());
        }
    }
}
