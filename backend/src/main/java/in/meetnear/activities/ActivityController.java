package in.meetnear.activities;

import in.meetnear.activities.ActivityDtos.ActivityDetail;
import in.meetnear.activities.ActivityDtos.ActivityInput;
import in.meetnear.activities.ActivityDtos.ActivitySummary;
import in.meetnear.activities.ActivityDtos.GroupDetail;
import in.meetnear.activities.ActivityDtos.JoinRequestDto;
import in.meetnear.activities.ActivityDtos.JoinResult;
import in.meetnear.activities.ActivityDtos.MyActivity;
import in.meetnear.common.error.ApiException;
import in.meetnear.common.web.CurrentUser;
import in.meetnear.common.web.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Activities")
class ActivityController {

    private final ActivityService activities;
    private final MembershipService membership;
    private final ActivityQueries queries;

    ActivityController(ActivityService activities, MembershipService membership, ActivityQueries queries) {
        this.activities = activities;
        this.membership = membership;
        this.queries = queries;
    }

    @GetMapping("/activities")
    @Operation(summary = "Search upcoming public activities",
            description = "Distance is measured from lat/lng if given, otherwise from the city's centre. date: today|tomorrow|weekend|week. sort: date|distance|price|popular.")
    PageResponse<ActivitySummary> search(
            @RequestParam(required = false) String q, @RequestParam(required = false) String categorySlug,
            @RequestParam(required = false) String citySlug, @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng, @RequestParam(required = false) Double radiusKm,
            @RequestParam(required = false) String date, @RequestParam(required = false) String priceType,
            @RequestParam(required = false) Integer maxFeePaise, @RequestParam(defaultValue = "false") boolean hasSlots,
            @RequestParam(required = false) UUID communityId, @RequestParam(defaultValue = "date") String sort,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        if ((lat == null) != (lng == null)) throw ApiException.invalid("lat", "Send both lat and lng");
        if (lat != null && (lat < -90 || lat > 90 || lng < -180 || lng > 180)) throw ApiException.invalid("lat", "Invalid coordinates");
        if (radiusKm != null && (radiusKm <= 0 || radiusKm > 500)) throw ApiException.invalid("radiusKm", "Radius must be between 0 and 500 km");
        return queries.search(new ActivityQueries.Filters(blank(q), blank(categorySlug), blank(citySlug), lat, lng, radiusKm,
                parse(date, ActivityQueries.DateRange.class, "date"), blank(priceType) == null ? null : priceType.toUpperCase(Locale.ROOT),
                maxFeePaise, hasSlots, communityId, parse(sort, ActivityQueries.Sort.class, "sort"), page, size));
    }

    @GetMapping("/activities/{id}")
    @Operation(summary = "Activity detail. meetingPoint is only included for the host and members.")
    ResponseEntity<ActivityDetail> detail(@PathVariable UUID id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(activities.detail(id, CurrentUser.id()));
    }

    @PostMapping("/activities")
    @Operation(summary = "Create and publish an activity (verified email required). Send Idempotency-Key to make retries safe.")
    ResponseEntity<ActivityDetail> create(@Valid @RequestBody ActivityInput body,
                                          @RequestHeader(name = "Idempotency-Key", required = false) UUID idempotencyKey) {
        UUID host = CurrentUser.require();
        UUID id = activities.create(host, body, idempotencyKey);
        return ResponseEntity.status(HttpStatus.CREATED).body(activities.detail(id, Optional.of(host)));
    }

    @GetMapping("/activities/{id}/edit")
    @Operation(summary = "The host's editable fields")
    ActivityInput editable(@PathVariable UUID id) {
        return activities.editable(id, CurrentUser.require());
    }

    @PutMapping("/activities/{id}")
    @Operation(summary = "Edit an activity (host only, before it starts)")
    ActivityDetail update(@PathVariable UUID id, @Valid @RequestBody ActivityInput body) {
        UUID host = CurrentUser.require();
        activities.update(host, id, body);
        return activities.detail(id, Optional.of(host));
    }

    @DeleteMapping("/activities/{id}")
    @Operation(summary = "Cancel an activity (host only)")
    ResponseEntity<Void> cancel(@PathVariable UUID id) {
        activities.cancel(CurrentUser.require(), id);
        return ResponseEntity.noContent().build();
    }

    record JoinBody(@Size(max = 300, message = "Keep your message under 300 characters") String message) {}

    @PostMapping("/activities/{id}/join")
    @Operation(summary = "Join (AUTO → JOINED) or request to join (APPROVAL → PENDING)")
    ResponseEntity<JoinResult> join(@PathVariable UUID id, @Valid @RequestBody(required = false) JoinBody body) {
        JoinResult r = membership.join(id, CurrentUser.require(), body == null ? null : body.message());
        return ResponseEntity.status("PENDING".equals(r.status()) ? HttpStatus.ACCEPTED : HttpStatus.OK).body(r);
    }

    @PostMapping("/activities/{id}/leave")
    @Operation(summary = "Leave the group, or withdraw a pending request")
    JoinResult leave(@PathVariable UUID id) {
        return membership.leave(id, CurrentUser.require());
    }

    @GetMapping("/activities/{id}/join-requests")
    @Operation(summary = "Pending join requests (host only)")
    List<JoinRequestDto> requests(@PathVariable UUID id) {
        return membership.pendingRequests(id, CurrentUser.require());
    }

    @PostMapping("/activities/{id}/join-requests/{requestId}/approve")
    JoinResult approve(@PathVariable UUID id, @PathVariable UUID requestId) {
        return membership.decide(id, requestId, CurrentUser.require(), true);
    }

    @PostMapping("/activities/{id}/join-requests/{requestId}/decline")
    JoinResult decline(@PathVariable UUID id, @PathVariable UUID requestId) {
        return membership.decide(id, requestId, CurrentUser.require(), false);
    }

    @GetMapping("/me/activities")
    @Operation(summary = "Activities I host, joined or requested. when: upcoming|past")
    List<MyActivity> mine(@RequestParam(defaultValue = "upcoming") String when) {
        return queries.forUser(CurrentUser.require(), !"past".equalsIgnoreCase(when));
    }

    @GetMapping("/groups/{id}")
    @Operation(summary = "Activity group (members only): details, meeting point and full member list")
    GroupDetail group(@PathVariable UUID id) {
        return activities.group(id, CurrentUser.require());
    }

    private static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static <E extends Enum<E>> E parse(String v, Class<E> type, String field) {
        if (v == null || v.isBlank()) return null;
        try {
            return Enum.valueOf(type, v.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw ApiException.invalid(field, "Invalid " + field);
        }
    }
}
