package in.meetnear.auth;

import in.meetnear.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "refresh_tokens")
class RefreshToken extends BaseEntity {
    @Column(name = "user_id", nullable = false)
    private UUID userId;
    @Column(name = "token_hash", nullable = false)
    private String tokenHash;
    @Column(name = "family_id", nullable = false)
    private UUID familyId;
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;
    @Column(name = "revoked_at")
    private Instant revokedAt;
    /** Set when this token was rotated (as opposed to revoked by logout / reuse detection). */
    @Column(name = "replaced_at")
    private Instant replacedAt;
    @Column(name = "user_agent")
    private String userAgent;

    protected RefreshToken() {}

    RefreshToken(UUID userId, String tokenHash, UUID familyId, Instant expiresAt, String userAgent) {
        this.userId = userId;
        this.tokenHash = tokenHash;
        this.familyId = familyId;
        this.expiresAt = expiresAt;
        this.userAgent = userAgent == null ? null : userAgent.substring(0, Math.min(300, userAgent.length()));
    }

    boolean isRevoked() { return revokedAt != null; }
    boolean isExpired(Instant now) { return !expiresAt.isAfter(now); }

    void rotate(Instant now) {
        revokedAt = now;
        replacedAt = now;
    }

    UUID getUserId() { return userId; }
    UUID getFamilyId() { return familyId; }
    Instant getReplacedAt() { return replacedAt; }
}
