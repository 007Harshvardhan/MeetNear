package in.meetnear.communities;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import in.meetnear.activities.ActivityDtos.CategoryRef;
import in.meetnear.activities.ActivityDtos.HostSummary;
import in.meetnear.catalog.CatalogDtos.CityRef;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CommunityDtos {
    private CommunityDtos() {}

    public record CommunitySummary(
            UUID id, String slug, String name, String tagline, String coverImageUrl, CityRef city, CategoryRef category,
            int memberCount, List<String> interests, @JsonProperty("isDemo") boolean isDemo) {}

    public record Recurring(String title, String schedule) {}

    public record Viewer(boolean signedIn, boolean isMember, boolean isOwner) {}

    public record CommunityDetail(
            @JsonUnwrapped CommunitySummary summary, String description, List<String> guidelines, Instant createdAt,
            HostSummary organiser, List<Recurring> recurring, Viewer viewer) {}
}
