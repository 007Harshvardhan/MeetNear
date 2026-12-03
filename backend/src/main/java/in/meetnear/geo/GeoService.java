package in.meetnear.geo;

import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import in.meetnear.common.ratelimit.RateLimiter;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Venue search for hosts, proxied so users' IPs aren't sent to the geocoder and the provider can be swapped.
 * Uses OpenStreetMap Nominatim, whose public instance allows ≤ 1 request/second with an identifying
 * User-Agent — enforced here globally, with an in-memory cache. Production should use a paid geocoder
 * (Mapbox/Google) or a self-hosted Nominatim behind the same interface.
 */
@Service
public class GeoService {

    private static final Logger log = LoggerFactory.getLogger(GeoService.class);

    public record Place(String name, String address, double lat, double lng) {}

    private final RestClient http;
    private final JsonMapper json;
    private final RateLimiter rateLimiter;
    private final Map<String, List<Place>> cache = Collections.synchronizedMap(new LinkedHashMap<>(256, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, List<Place>> e) {
            return size() > 1000;
        }
    });

    GeoService(@Value("${meetnear.geo.nominatim-url}") String baseUrl, @Value("${meetnear.geo.user-agent}") String userAgent,
               JsonMapper json, RateLimiter rateLimiter) {
        this.http = RestClient.builder().baseUrl(baseUrl).defaultHeader("User-Agent", userAgent)
                .defaultHeader("Accept-Language", "en-IN,en").build();
        this.json = json;
        this.rateLimiter = rateLimiter;
    }

    public List<Place> search(String query, String cityName, java.util.UUID userId) {
        String q = query.trim();
        if (q.length() < 3 || q.length() > 120) throw ApiException.invalid("q", "Type at least 3 characters");
        String full = cityName == null || q.toLowerCase().contains(cityName.toLowerCase()) ? q : q + ", " + cityName;
        String key = full.toLowerCase();
        List<Place> hit = cache.get(key);
        if (hit != null) return hit;

        rateLimiter.hit("geo:" + userId, 30, Duration.ofMinutes(1));
        if (!rateLimiter.tryHit("geo:nominatim", 1, Duration.ofSeconds(1))) {
            throw new ApiException(ErrorCode.RATE_LIMITED, "Search is busy — try again in a moment");
        }
        String body;
        try {
            body = http.get().uri(u -> u.path("/search").queryParam("format", "jsonv2").queryParam("countrycodes", "in")
                            .queryParam("limit", 6).queryParam("addressdetails", 0).queryParam("q", full).build())
                    .retrieve().body(String.class);
        } catch (RestClientException e) {
            log.warn("Geocoder unavailable: {}", e.getMessage());
            throw new ApiException(ErrorCode.UNAVAILABLE, "Place search is unavailable right now — drop the pin on the map instead");
        }
        List<Place> places = new ArrayList<>();
        for (JsonNode n : json.readTree(body == null ? "[]" : body)) {
            String display = n.path("display_name").asString("");
            String name = n.path("name").asString("");
            if (name.isBlank()) name = display.contains(",") ? display.substring(0, display.indexOf(',')) : display;
            places.add(new Place(name, display, n.path("lat").asDouble(), n.path("lon").asDouble()));
        }
        cache.put(key, places);
        return places;
    }
}
