package in.meetnear.activities;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import in.meetnear.catalog.CatalogDtos.CityRef;
import in.meetnear.catalog.CatalogDtos.GeoPoint;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Shapes mirror frontend/types/domain.ts. */
public final class ActivityDtos {
    private ActivityDtos() {}

    public record CategoryRef(UUID id, String slug, String name, String imageUrl) {}

    public record HostSummary(UUID id, String name, String avatarUrl, boolean verified, BigDecimal rating) {}

    public record ActivitySummary(
            UUID id, String title, CategoryRef category, String coverImageUrl, CityRef city, String venueName,
            GeoPoint venueLocation, Instant startsAt, Instant endsAt, String timezone, Double distanceKm,
            int participantCount, int maxParticipants, int feePaise, Activity.JoinMode joinMode, HostSummary host,
            UUID communityId, @JsonProperty("isDemo") boolean isDemo, Activity.Status status) {}

    public record MemberPreview(UUID id, String name, String avatarUrl) {}

    public record CommunityRef(UUID id, String slug, String name) {}

    /** What the current viewer may do. `meetingPoint` on the detail is null unless isHost or isMember. */
    public record Viewer(boolean signedIn, boolean isHost, boolean isMember, String joinRequestStatus, boolean canJoin, String reason) {}

    public record ActivityDetail(
            @JsonUnwrapped ActivitySummary summary, String description, String venueAddress, String meetingPoint,
            int minParticipants, Activity.Visibility visibility, List<String> rules, String cancellationPolicy,
            List<MemberPreview> members, CommunityRef community, Viewer viewer) {}

    public record ActivityInput(
            @NotBlank(message = "Give your activity a title") @Size(min = 5, max = 120, message = "Title must be 5–120 characters") String title,
            @NotBlank(message = "Describe the activity") @Size(min = 20, max = 5000, message = "Description must be 20–5,000 characters") String description,
            @NotNull(message = "Choose a category") UUID categoryId,
            @NotNull(message = "Choose a city") UUID cityId,
            UUID communityId,
            UUID coverMediaId,
            @NotBlank(message = "Enter the venue name") @Size(max = 160) String venueName,
            @NotBlank(message = "Enter the venue address") @Size(max = 300) String venueAddress,
            @NotBlank(message = "Describe where to meet") @Size(max = 300) String meetingPoint,
            @NotNull(message = "Pick the location on the map") @Valid GeoPoint location,
            @NotNull(message = "Choose a start time") Instant startsAt,
            @NotNull(message = "Choose an end time") Instant endsAt,
            @Size(max = 40) String timezone,
            @NotNull @Min(value = 1, message = "At least 1") @Max(500) Integer minParticipants,
            @NotNull @Min(value = 2, message = "At least 2 people, including you") @Max(value = 500, message = "At most 500 people") Integer maxParticipants,
            @NotNull @Min(value = 0, message = "Fee can't be negative") @Max(value = 10_000_000, message = "Fee is too high") Integer feePaise,
            @NotNull Activity.Visibility visibility,
            @NotNull Activity.JoinMode joinMode,
            @NotNull @Size(max = 10, message = "Up to 10 rules") List<@Size(max = 200, message = "Keep each rule under 200 characters") String> rules,
            @NotBlank(message = "Add a cancellation policy") @Size(max = 1000) String cancellationPolicy) {}

    public record JoinResult(String status) {}

    public record JoinRequestDto(UUID id, MemberPreview user, boolean userVerified, String message, Instant createdAt, String status) {}

    public record MyActivity(@JsonUnwrapped ActivitySummary activity, String myRole) {}

    public record GroupDetail(ActivityDetail activity, List<GroupMember> members) {}

    public record GroupMember(UUID id, String name, String avatarUrl, String role, boolean verified, Instant joinedAt) {}
}
