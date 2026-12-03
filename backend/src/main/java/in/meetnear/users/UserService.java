package in.meetnear.users;

import in.meetnear.catalog.CatalogDtos.CityRef;
import in.meetnear.catalog.CatalogDtos.InterestDto;
import in.meetnear.catalog.City;
import in.meetnear.catalog.CityRepository;
import in.meetnear.catalog.Interest;
import in.meetnear.catalog.InterestRepository;
import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import in.meetnear.users.UserDtos.Privacy;
import in.meetnear.users.UserDtos.PublicProfile;
import in.meetnear.users.UserDtos.Stats;
import in.meetnear.users.UserDtos.UpdateProfileRequest;
import in.meetnear.users.UserDtos.UserMe;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final ProfileRepository profiles;
    private final CityRepository cities;
    private final InterestRepository interests;

    UserService(ProfileRepository profiles, CityRepository cities, InterestRepository interests) {
        this.profiles = profiles;
        this.cities = cities;
        this.interests = interests;
    }

    @Transactional(readOnly = true)
    public UserMe me(UUID userId) {
        return toMe(load(userId));
    }

    @Transactional
    public UserMe update(UUID userId, UpdateProfileRequest req) {
        Profile p = load(userId);
        City city = null;
        if (req.cityId() != null && req.locationSharing() != LocationSharing.OFF) {
            city = cities.findById(req.cityId()).orElseThrow(() -> new ApiException(ErrorCode.VALIDATION_FAILED, "Choose a city from the list"));
        }
        List<Interest> chosen = interests.findAllById(new HashSet<>(req.interestIds()));
        if (chosen.size() != new HashSet<>(req.interestIds()).size()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Some interests are no longer available");
        }
        String bio = req.bio() == null || req.bio().isBlank() ? null : req.bio().trim();
        p.update(req.fullName().trim(), bio, city, req.preferredLanguage());
        p.updatePrivacy(req.profileVisibility(), req.activityHistoryVisibility(), req.locationSharing());
        p.replaceInterests(new HashSet<>(chosen));
        return toMe(p);
    }

    /**
     * Another user's profile as {@code viewerId} may see it (viewer is null when signed out).
     * PRIVATE profiles — and MEMBERS profiles viewed while signed out — show only name and verification.
     */
    @Transactional(readOnly = true)
    public PublicProfile publicProfile(UUID userId, Optional<UUID> viewerId) {
        Profile p = profiles.findWithDetailsByUserId(userId)
                .filter(x -> x.getUser().isActive())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Profile not found"));
        boolean self = viewerId.map(userId::equals).orElse(false);
        boolean limited = !self && switch (p.getProfileVisibility()) {
            case PUBLIC -> false;
            case MEMBERS -> viewerId.isEmpty();
            case PRIVATE -> true;
        };
        User u = p.getUser();
        if (limited) {
            return new PublicProfile(userId, p.getFullName(), null, null, null, List.of(), u.isEmailVerified(), u.isPhoneVerified(),
                    null, p.getCreatedAt(), true);
        }
        boolean showCity = p.getLocationSharing() == LocationSharing.CITY;
        return new PublicProfile(userId, p.getFullName(), null, p.getBio(), showCity ? CityRef.of(p.getCity()) : null, interestDtos(p),
                u.isEmailVerified(), u.isPhoneVerified(), stats(p), p.getCreatedAt(), false);
    }

    private Profile load(UUID userId) {
        return profiles.findWithDetailsByUserId(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
    }

    private UserMe toMe(Profile p) {
        User u = p.getUser();
        return new UserMe(u.getId(), u.getEmail(), u.isEmailVerified(), UserDtos.maskPhone(u.getPhone()), u.isPhoneVerified(), u.getRole(),
                p.getFullName(), p.getBio(), CityRef.of(p.getCity()), interestDtos(p), p.getPreferredLanguage(), null,
                new Privacy(p.getProfileVisibility(), p.getActivityHistoryVisibility(), p.getLocationSharing()), stats(p), p.getCreatedAt());
    }

    private static List<InterestDto> interestDtos(Profile p) {
        return p.getInterests().stream().sorted(Comparator.comparing(Interest::getName)).map(InterestDto::of).toList();
    }

    private static Stats stats(Profile p) {
        return new Stats(p.getHostedCount(), p.getAttendedCount(), p.getRatingAvg(), p.getRatingCount());
    }
}
