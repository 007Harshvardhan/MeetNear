package in.meetnear.activities;

import in.meetnear.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "activity_members")
class ActivityMember extends BaseEntity {
    enum Role { HOST, MEMBER }
    enum Status { JOINED, LEFT, REMOVED }

    @Column(name = "activity_id", nullable = false) private UUID activityId;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Enumerated(EnumType.STRING) private Role role;
    @Enumerated(EnumType.STRING) private Status status = Status.JOINED;
    @Column(name = "joined_at") private Instant joinedAt;
    @Column(name = "left_at") private Instant leftAt;

    protected ActivityMember() {}

    ActivityMember(UUID activityId, UUID userId, Role role, Instant now) {
        this.activityId = activityId;
        this.userId = userId;
        this.role = role;
        this.joinedAt = now;
    }

    boolean isJoined() { return status == Status.JOINED; }
    void rejoin(Instant now) { status = Status.JOINED; joinedAt = now; leftAt = null; }
    void leave(Instant now) { status = Status.LEFT; leftAt = now; }
    Role getRole() { return role; }
    UUID getUserId() { return userId; }
}
