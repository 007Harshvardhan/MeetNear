package in.meetnear.users;

import in.meetnear.common.web.CurrentUser;
import in.meetnear.users.UserDtos.PublicProfile;
import in.meetnear.users.UserDtos.UpdateProfileRequest;
import in.meetnear.users.UserDtos.UserMe;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users")
class UserController {

    private final UserService users;

    UserController(UserService users) {
        this.users = users;
    }

    @GetMapping("/me")
    @Operation(summary = "The signed-in user's account and profile")
    ResponseEntity<UserMe> me() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(users.me(CurrentUser.require()));
    }

    @PutMapping("/me")
    @Operation(summary = "Update profile, interests and privacy settings")
    ResponseEntity<UserMe> update(@Valid @RequestBody UpdateProfileRequest body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(users.update(CurrentUser.require(), body));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Public profile, filtered by the owner's privacy settings")
    ResponseEntity<PublicProfile> profile(@PathVariable UUID id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(users.publicProfile(id, CurrentUser.id()));
    }
}
