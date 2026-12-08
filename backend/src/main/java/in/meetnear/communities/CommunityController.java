package in.meetnear.communities;

import in.meetnear.common.web.CurrentUser;
import in.meetnear.common.web.PageResponse;
import in.meetnear.communities.CommunityDtos.CommunityDetail;
import in.meetnear.communities.CommunityDtos.CommunitySummary;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/communities")
@Tag(name = "Communities")
class CommunityController {

    private final CommunityService communities;

    CommunityController(CommunityService communities) {
        this.communities = communities;
    }

    @GetMapping
    @Operation(summary = "Public communities, most members first")
    PageResponse<CommunitySummary> list(@RequestParam(required = false) String q, @RequestParam(required = false) String citySlug,
                                        @RequestParam(required = false) String categorySlug,
                                        @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        return communities.list(blank(q), blank(citySlug), blank(categorySlug), page, size);
    }

    @GetMapping("/{idOrSlug}")
    @Operation(summary = "Community detail (id or slug)")
    CommunityDetail get(@PathVariable String idOrSlug) {
        return communities.get(idOrSlug, CurrentUser.id());
    }

    @PostMapping("/{idOrSlug}/join")
    @Operation(summary = "Join a community")
    CommunityDetail join(@PathVariable String idOrSlug) {
        return communities.join(idOrSlug, CurrentUser.require());
    }

    @PostMapping("/{idOrSlug}/leave")
    @Operation(summary = "Leave a community")
    CommunityDetail leave(@PathVariable String idOrSlug) {
        return communities.leave(idOrSlug, CurrentUser.require());
    }

    @PostMapping
    @Operation(summary = "Start a community (verified email required); you become its organiser")
    org.springframework.http.ResponseEntity<CommunityDetail> create(@jakarta.validation.Valid @org.springframework.web.bind.annotation.RequestBody CommunityDtos.CommunityInput body) {
        return org.springframework.http.ResponseEntity.status(org.springframework.http.HttpStatus.CREATED).body(communities.create(CurrentUser.require(), body));
    }

    @org.springframework.web.bind.annotation.PutMapping("/{idOrSlug}")
    @Operation(summary = "Edit a community (organiser only)")
    CommunityDetail update(@PathVariable String idOrSlug, @jakarta.validation.Valid @org.springframework.web.bind.annotation.RequestBody CommunityDtos.CommunityInput body) {
        return communities.update(idOrSlug, CurrentUser.require(), body);
    }

    @GetMapping("/{idOrSlug}/edit")
    @Operation(summary = "The organiser's editable fields")
    CommunityDtos.CommunityInput editable(@PathVariable String idOrSlug) {
        return communities.editable(idOrSlug, CurrentUser.require());
    }

    private static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
