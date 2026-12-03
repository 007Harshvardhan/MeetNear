package in.meetnear.users;

import in.meetnear.catalog.CatalogDtos.CityRef;
import in.meetnear.catalog.CatalogDtos.InterestDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class UserDtos {
    private UserDtos() {}

    public record Privacy(Visibility profileVisibility, Visibility activityHistoryVisibility, LocationSharing locationSharing) {}

    public record Stats(int hosted, int attended, BigDecimal rating, int ratingCount) {}

    /** The signed-in user's own view. Contains private fields — never return it for anyone else. */
    public record UserMe(
            UUID id, String email, boolean emailVerified, String phoneMasked, boolean phoneVerified, Role role,
            String fullName, String bio, CityRef city, List<InterestDto> interests, String preferredLanguage,
            String avatarUrl, Privacy privacy, Stats stats, Instant memberSince) {}

    /** What other people may see. No email, phone, or exact location — ever. */
    public record PublicProfile(
            UUID id, String fullName, String avatarUrl, String bio, CityRef city, List<InterestDto> interests,
            boolean emailVerified, boolean phoneVerified, Stats stats, Instant memberSince, boolean limited) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Enter your full name") @Size(min = 2, max = 80, message = "Name must be 2–80 characters") String fullName,
            @Size(max = 500, message = "Keep your bio under 500 characters") String bio,
            UUID cityId,
            @NotNull @Pattern(regexp = "en|hi", message = "Choose English or Hindi") String preferredLanguage,
            @NotNull @Size(max = 20, message = "Pick up to 20 interests") List<UUID> interestIds,
            @NotNull Visibility profileVisibility,
            @NotNull Visibility activityHistoryVisibility,
            @NotNull LocationSharing locationSharing) {}

    static String maskPhone(String phone) {
        if (phone == null || phone.length() < 4) return null;
        // +91 •••••• 3210
        return phone.substring(0, 3) + " •••••• " + phone.substring(phone.length() - 4);
    }
}
