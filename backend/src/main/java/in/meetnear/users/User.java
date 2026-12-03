package in.meetnear.users;

import in.meetnear.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "users")
public class User extends BaseEntity {

    @Column(nullable = false, columnDefinition = "citext")
    private String email;

    private String phone;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "email_verified_at")
    private Instant emailVerifiedAt;

    @Column(name = "phone_verified_at")
    private Instant phoneVerifiedAt;

    @Enumerated(EnumType.STRING)
    private Role role = Role.USER;

    @Enumerated(EnumType.STRING)
    private UserStatus status = UserStatus.ACTIVE;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    /** Seeded demo account: can host demo content, can never sign in. */
    @Column(name = "is_demo", nullable = false)
    private boolean demo;

    protected User() {}

    public User(String email, String passwordHash) {
        this.email = email;
        this.passwordHash = passwordHash;
    }

    public static User demo(String email, String unusableHash, boolean phoneVerified, Instant now) {
        User u = new User(email, unusableHash);
        u.demo = true;
        u.emailVerifiedAt = now;
        if (phoneVerified) u.phoneVerifiedAt = now;
        return u;
    }

    public boolean isDemo() { return demo; }
    public boolean isActive() { return status == UserStatus.ACTIVE && deletedAt == null; }
    public boolean isEmailVerified() { return emailVerifiedAt != null; }
    public boolean isPhoneVerified() { return phoneVerifiedAt != null; }

    public void markEmailVerified(Instant at) { this.emailVerifiedAt = at; }
    public void verifyPhone(String phoneE164, Instant at) {
        this.phone = phoneE164;
        this.phoneVerifiedAt = at;
    }
    public void changePassword(String newHash) { this.passwordHash = newHash; }
    public void recordLogin(Instant at) { this.lastLoginAt = at; }

    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getPasswordHash() { return passwordHash; }
    public Instant getEmailVerifiedAt() { return emailVerifiedAt; }
    public Role getRole() { return role; }
    public UserStatus getStatus() { return status; }
}
