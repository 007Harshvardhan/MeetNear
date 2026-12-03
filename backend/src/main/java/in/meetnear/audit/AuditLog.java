package in.meetnear.audit;

import in.meetnear.common.persistence.Uuid7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Append-only (enforced by a database trigger). */
@Entity
@Table(name = "audit_logs")
class AuditLog {
    @Id
    private UUID id = Uuid7.next();
    @Column(name = "actor_id")
    private UUID actorId;
    private String action;
    @Column(name = "target_type")
    private String targetType;
    @Column(name = "target_id")
    private UUID targetId;
    @JdbcTypeCode(SqlTypes.JSON)
    private String metadata;
    private String ip;
    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    protected AuditLog() {}

    AuditLog(UUID actorId, String action, String targetType, UUID targetId, String metadataJson, String ip) {
        this.actorId = actorId;
        this.action = action;
        this.targetType = targetType;
        this.targetId = targetId;
        this.metadata = metadataJson;
        this.ip = ip;
    }

    String getAction() { return action; }
    UUID getActorId() { return actorId; }
}
