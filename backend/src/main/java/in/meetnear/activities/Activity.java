package in.meetnear.activities;

import in.meetnear.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Write model. Reads for lists/detail go through {@link ActivityQueries} (PostGIS SQL). `location` is set by a DB trigger. */
@Entity
@Table(name = "activities")
public class Activity extends BaseEntity {

    public enum Status { DRAFT, PUBLISHED, CANCELLED, COMPLETED, REMOVED }
    public enum Visibility { PUBLIC, PRIVATE }
    public enum JoinMode { AUTO, APPROVAL }

    @Column(name = "host_id", nullable = false, updatable = false) private UUID hostId;
    @Column(name = "community_id") private UUID communityId;
    @Column(name = "category_id", nullable = false) private UUID categoryId;
    @Column(name = "city_id", nullable = false) private UUID cityId;
    private String title;
    private String description;
    @Column(name = "cover_image_url") private String coverImageUrl;
    @Column(name = "cover_media_id") private UUID coverMediaId;
    @Column(name = "venue_name") private String venueName;
    @Column(name = "venue_address") private String venueAddress;
    @Column(name = "meeting_point") private String meetingPoint;
    private double latitude;
    private double longitude;
    @Column(name = "starts_at") private Instant startsAt;
    @Column(name = "ends_at") private Instant endsAt;
    private String timezone = "Asia/Kolkata";
    @Column(name = "min_participants") private short minParticipants;
    @Column(name = "max_participants") private short maxParticipants;
    @Column(name = "participant_count") private short participantCount = 1;
    @Column(name = "fee_paise") private int feePaise;
    @Enumerated(EnumType.STRING) private Visibility visibility = Visibility.PUBLIC;
    @Enumerated(EnumType.STRING) @Column(name = "join_mode") private JoinMode joinMode = JoinMode.AUTO;
    @JdbcTypeCode(SqlTypes.ARRAY) private List<String> rules = new ArrayList<>();
    @Column(name = "cancellation_policy") private String cancellationPolicy;
    @Enumerated(EnumType.STRING) private Status status = Status.PUBLISHED;
    @Column(name = "idempotency_key", updatable = false) private UUID idempotencyKey;
    @Column(name = "is_demo", nullable = false, updatable = false) private boolean demo;
    @Column(name = "deleted_at") private Instant deletedAt;

    protected Activity() {}

    public Activity(UUID hostId, UUID idempotencyKey, boolean demo) {
        this.hostId = hostId;
        this.idempotencyKey = idempotencyKey;
        this.demo = demo;
    }

    /** All editable fields at once; validation happens in {@link ActivityService}. */
    public void apply(ActivityDtos.ActivityInput in, UUID cityId, UUID categoryId, UUID communityId) {
        this.title = in.title().trim();
        this.description = in.description().trim();
        this.categoryId = categoryId;
        this.cityId = cityId;
        this.communityId = communityId;
        this.coverMediaId = in.coverMediaId();
        this.venueName = in.venueName().trim();
        this.venueAddress = in.venueAddress().trim();
        this.meetingPoint = in.meetingPoint().trim();
        this.latitude = in.location().lat();
        this.longitude = in.location().lng();
        this.startsAt = in.startsAt();
        this.endsAt = in.endsAt();
        this.timezone = in.timezone() == null || in.timezone().isBlank() ? "Asia/Kolkata" : in.timezone();
        this.minParticipants = in.minParticipants().shortValue();
        this.maxParticipants = in.maxParticipants().shortValue();
        this.feePaise = in.feePaise();
        this.visibility = in.visibility();
        this.joinMode = in.joinMode();
        this.rules = new ArrayList<>(in.rules().stream().map(String::trim).filter(r -> !r.isEmpty()).toList());
        this.cancellationPolicy = in.cancellationPolicy().trim();
    }

    void demoCover(String url) { this.coverImageUrl = url; }

    boolean isOpenForJoining(Instant now) {
        return status == Status.PUBLISHED && deletedAt == null && startsAt.isAfter(now);
    }

    boolean isFull() { return participantCount >= maxParticipants; }
    void addParticipant() { participantCount++; }
    void removeParticipant() { participantCount--; }
    void cancel() { status = Status.CANCELLED; }

    public UUID getHostId() { return hostId; }
    public UUID getCommunityId() { return communityId; }
    public JoinMode getJoinMode() { return joinMode; }
    public Visibility getVisibility() { return visibility; }
    public Status getStatus() { return status; }
    public Instant getStartsAt() { return startsAt; }
    public Instant getEndsAt() { return endsAt; }
    public short getParticipantCount() { return participantCount; }
    public short getMaxParticipants() { return maxParticipants; }
    public String getTitle() { return title; }
    public boolean isDemo() { return demo; }
    public boolean isDeleted() { return deletedAt != null; }
}
