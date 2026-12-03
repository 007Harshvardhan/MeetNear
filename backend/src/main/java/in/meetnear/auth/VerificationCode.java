package in.meetnear.auth;

import in.meetnear.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "verification_codes")
class VerificationCode extends BaseEntity {

    enum Purpose { EMAIL_VERIFY, PHONE_VERIFY, PASSWORD_RESET }

    static final int MAX_ATTEMPTS = 5;

    @Column(name = "user_id", nullable = false)
    private UUID userId;
    @Enumerated(EnumType.STRING)
    private Purpose purpose;
    @Column(name = "code_hash", nullable = false)
    private String codeHash;
    private String target;
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;
    private short attempts;
    @Column(name = "consumed_at")
    private Instant consumedAt;

    protected VerificationCode() {}

    VerificationCode(UUID userId, Purpose purpose, String codeHash, String target, Instant expiresAt) {
        this.userId = userId;
        this.purpose = purpose;
        this.codeHash = codeHash;
        this.target = target;
        this.expiresAt = expiresAt;
    }

    boolean isUsable(Instant now) {
        return consumedAt == null && expiresAt.isAfter(now) && attempts < MAX_ATTEMPTS;
    }

    void recordAttempt() { attempts++; }
    void consume(Instant now) { consumedAt = now; }

    UUID getUserId() { return userId; }
    String getCodeHash() { return codeHash; }
    String getTarget() { return target; }
}
