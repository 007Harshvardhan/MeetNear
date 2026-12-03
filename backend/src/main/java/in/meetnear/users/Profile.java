package in.meetnear.users;

import in.meetnear.catalog.City;
import in.meetnear.catalog.Interest;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "profiles")
public class Profile {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    private String bio;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "city_id")
    private City city;

    @Column(name = "preferred_language")
    private String preferredLanguage = "en";

    @Enumerated(EnumType.STRING)
    @Column(name = "profile_visibility")
    private Visibility profileVisibility = Visibility.PUBLIC;

    @Enumerated(EnumType.STRING)
    @Column(name = "activity_history_visibility")
    private Visibility activityHistoryVisibility = Visibility.MEMBERS;

    @Enumerated(EnumType.STRING)
    @Column(name = "location_sharing")
    private LocationSharing locationSharing = LocationSharing.CITY;

    @Column(name = "hosted_count")
    private int hostedCount;

    @Column(name = "attended_count")
    private int attendedCount;

    @Column(name = "rating_avg")
    private BigDecimal ratingAvg;

    @Column(name = "rating_count")
    private int ratingCount;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "user_interests", joinColumns = @JoinColumn(name = "user_id"), inverseJoinColumns = @JoinColumn(name = "interest_id"))
    private Set<Interest> interests = new LinkedHashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Profile() {}

    public Profile(User user, String fullName) {
        this.user = user;
        this.fullName = fullName;
    }

    @PrePersist
    void prePersist() {
        createdAt = updatedAt = Instant.now();
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }

    public void update(String fullName, String bio, City city, String preferredLanguage) {
        this.fullName = fullName;
        this.bio = bio;
        this.city = city;
        this.preferredLanguage = preferredLanguage;
    }

    public void updatePrivacy(Visibility profile, Visibility history, LocationSharing location) {
        this.profileVisibility = profile;
        this.activityHistoryVisibility = history;
        this.locationSharing = location;
        if (location == LocationSharing.OFF) this.city = null; // no location kept at all
    }

    public void replaceInterests(Set<Interest> next) {
        interests.clear();
        interests.addAll(next);
    }

    public UUID getUserId() { return userId; }
    public User getUser() { return user; }
    public String getFullName() { return fullName; }
    public String getBio() { return bio; }
    public City getCity() { return city; }
    public String getPreferredLanguage() { return preferredLanguage; }
    public Visibility getProfileVisibility() { return profileVisibility; }
    public Visibility getActivityHistoryVisibility() { return activityHistoryVisibility; }
    public LocationSharing getLocationSharing() { return locationSharing; }
    public int getHostedCount() { return hostedCount; }
    public int getAttendedCount() { return attendedCount; }
    public BigDecimal getRatingAvg() { return ratingAvg; }
    public int getRatingCount() { return ratingCount; }
    public Set<Interest> getInterests() { return interests; }
    public Instant getCreatedAt() { return createdAt; }
}
