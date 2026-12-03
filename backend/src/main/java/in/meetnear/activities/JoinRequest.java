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
@Table(name = "join_requests")
class JoinRequest extends BaseEntity {
    enum Status { PENDING, APPROVED, DECLINED, CANCELLED }

    @Column(name = "activity_id", nullable = false) private UUID activityId;
    @Column(name = "user_id", nullable = false) private UUID userId;
    private String message;
    @Enumerated(EnumType.STRING) private Status status = Status.PENDING;
    @Column(name = "decided_by") private UUID decidedBy;
    @Column(name = "decided_at") private Instant decidedAt;

    protected JoinRequest() {}

    JoinRequest(UUID activityId, UUID userId, String message) {
        this.activityId = activityId;
        this.userId = userId;
        this.message = message == null || message.isBlank() ? null : message.trim();
    }

    void decide(Status outcome, UUID by, Instant now) {
        status = outcome;
        decidedBy = by;
        decidedAt = now;
    }

    UUID getActivityId() { return activityId; }
    UUID getUserId() { return userId; }
    Status getStatus() { return status; }
    String getMessage() { return message; }
}
