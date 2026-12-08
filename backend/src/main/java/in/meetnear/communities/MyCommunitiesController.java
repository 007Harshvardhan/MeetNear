package in.meetnear.communities;

import in.meetnear.common.web.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Communities")
class MyCommunitiesController {
    private final CommunityService communities;

    MyCommunitiesController(CommunityService communities) {
        this.communities = communities;
    }

    @GetMapping("/api/v1/me/communities")
    @Operation(summary = "Communities I organise or have joined (myRole: OWNER, ADMIN, MEMBER)")
    List<CommunityDtos.MyCommunity> mine() {
        return communities.mine(CurrentUser.require());
    }
}
