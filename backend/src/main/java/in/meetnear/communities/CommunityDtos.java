package in.meetnear.communities;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import in.meetnear.activities.ActivityDtos.CategoryRef;
import in.meetnear.activities.ActivityDtos.HostSummary;
import in.meetnear.catalog.CatalogDtos.CityRef;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CommunityDtos {
    private CommunityDtos() {}

    public record CommunitySummary(
            UUID id, String slug, String name, String tagline, String coverImageUrl, CityRef city, CategoryRef category,
            int memberCount, List<String> interests, @JsonProperty("isDemo") boolean isDemo) {}

    public record Recurring(
            @NotBlank(message = "Name the meetup") @Size(max = 80, message = "Keep it under 80 characters") String title,
            @NotBlank(message = "Say when it happens") @Size(max = 80, message = "Keep it under 80 characters") String schedule) {}

    /** What the create/edit form sends. */
    public record CommunityInput(
            @NotBlank(message = "Name your community") @Size(min = 3, max = 80, message = "Name must be 3–80 characters") String name,
            @NotBlank(message = "Add a one-line tagline") @Size(min = 10, max = 160, message = "Tagline must be 10–160 characters") String tagline,
            @NotBlank(message = "Describe your community") @Size(min = 30, max = 3000, message = "Description must be 30–3,000 characters") String description,
            @NotNull(message = "Choose a city") UUID cityId,
            @NotNull(message = "Choose an activity type") UUID categoryId,
            UUID coverMediaId,
            @NotNull @Size(max = 8, message = "Up to 8 interests") List<@NotBlank @Size(max = 40, message = "Keep interests short") String> interests,
            @NotNull @Size(max = 10, message = "Up to 10 guidelines") List<@NotBlank @Size(max = 200, message = "Keep each guideline under 200 characters") String> guidelines,
            @NotNull @Size(max = 5, message = "Up to 5 regular meetups") List<@Valid Recurring> recurring) {}

    public record MyCommunity(@JsonUnwrapped CommunitySummary community, String myRole) {}

    public record Viewer(boolean signedIn, boolean isMember, boolean isOwner) {}

    public record CommunityDetail(
            @JsonUnwrapped CommunitySummary summary, String description, List<String> guidelines, Instant createdAt,
            HostSummary organiser, List<Recurring> recurring, Viewer viewer) {}
}
