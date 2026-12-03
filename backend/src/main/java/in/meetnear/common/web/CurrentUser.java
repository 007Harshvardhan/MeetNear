package in.meetnear.common.web;

import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import java.util.Optional;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

public final class CurrentUser {
    private CurrentUser() {}

    public static Optional<UUID> id() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a instanceof JwtAuthenticationToken jwt) return Optional.of(UUID.fromString(jwt.getToken().getSubject()));
        return Optional.empty();
    }

    public static UUID require() {
        return id().orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
    }
}
