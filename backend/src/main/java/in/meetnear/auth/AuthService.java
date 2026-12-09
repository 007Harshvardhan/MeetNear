package in.meetnear.auth;

import in.meetnear.audit.AuditService;
import in.meetnear.common.Secrets;
import in.meetnear.common.config.AppProperties;
import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import in.meetnear.common.notify.EmailSender;
import in.meetnear.common.notify.SmsSender;
import in.meetnear.common.persistence.Uuid7;
import in.meetnear.common.ratelimit.RateLimiter;
import in.meetnear.users.Profile;
import in.meetnear.users.ProfileRepository;
import in.meetnear.users.User;
import in.meetnear.users.UserRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    static final Duration EMAIL_CODE_TTL = Duration.ofMinutes(15);
    static final Duration PHONE_CODE_TTL = Duration.ofMinutes(10);
    static final Duration RESET_TTL = Duration.ofMinutes(30);
    /** Two tabs refreshing at once: the loser presents a just-rotated token. Within this window that's benign. */
    static final Duration ROTATION_GRACE = Duration.ofSeconds(30);

    private final UserRepository users;
    private final ProfileRepository profiles;
    private final RefreshTokenRepository refreshTokens;
    private final VerificationCodeRepository codes;
    private final PasswordEncoder passwords;
    private final AccessTokenService accessTokens;
    private final RateLimiter rateLimiter;
    private final EmailSender email;
    private final SmsSender sms;
    private final AuditService audit;
    private final AppProperties props;
    private final Clock clock;
    private final TransactionTemplate tx;
    private final EmailVerificationPolicy emailVerification;
    /** Used to spend the same time hashing when the account doesn't exist (prevents user enumeration by timing). */
    private final String dummyHash;

    AuthService(UserRepository users, ProfileRepository profiles, RefreshTokenRepository refreshTokens, VerificationCodeRepository codes,
                PasswordEncoder passwords, AccessTokenService accessTokens, RateLimiter rateLimiter, EmailSender email, SmsSender sms,
                AuditService audit, AppProperties props, Clock clock, TransactionTemplate tx,
                EmailVerificationPolicy emailVerification) {
        this.users = users;
        this.profiles = profiles;
        this.refreshTokens = refreshTokens;
        this.codes = codes;
        this.passwords = passwords;
        this.accessTokens = accessTokens;
        this.rateLimiter = rateLimiter;
        this.email = email;
        this.sms = sms;
        this.audit = audit;
        this.props = props;
        this.clock = clock;
        this.tx = tx;
        this.emailVerification = emailVerification;
        this.dummyHash = passwords.encode("not-a-real-password-" + Secrets.token());
    }

    /** Result of a successful sign-in: the user plus both tokens (the controller turns them into cookies). */
    record Session(UUID userId, String accessToken, String refreshToken) {}

    static String normaliseEmail(String raw) {
        return raw.trim().toLowerCase(Locale.ROOT);
    }

    // ------------------------------------------------------------------ register / login

    public Session register(String fullName, String rawEmail, String password, String ip, String userAgent) {
        rateLimiter.hit("register:" + ip, props.rateLimits().registerPerIpPerHour(), Duration.ofHours(1));
        String violation = PasswordPolicy.violation(password);
        if (violation != null) throw new ApiException(ErrorCode.VALIDATION_FAILED, violation);
        String emailAddr = normaliseEmail(rawEmail);
        String hash = passwords.encode(password); // slow; do it outside the transaction

        try {
            return tx.execute(status -> {
                if (users.findLiveByEmail(emailAddr).isPresent()) throw new ApiException(ErrorCode.EMAIL_TAKEN);
                User user = users.saveAndFlush(new User(emailAddr, hash));
                profiles.save(new Profile(user, fullName.trim()));
                if (emailVerification.required()) issueEmailCode(user);
                audit.record(user.getId(), "USER_REGISTERED", "USER", user.getId(), Map.of(), ip);
                user.recordLogin(clock.instant());
                return startSession(user, Uuid7.next(), userAgent);
            });
        } catch (DataIntegrityViolationException e) {
            // Lost a race with a concurrent registration for the same email.
            throw new ApiException(ErrorCode.EMAIL_TAKEN);
        }
    }

    public Session login(String rawEmail, String password, String ip, String userAgent) {
        String emailAddr = normaliseEmail(rawEmail);
        String failKey = "login-fail:" + emailAddr;
        rateLimiter.hit("login-ip:" + ip, props.rateLimits().loginPerIpPer15Min(), Duration.ofMinutes(15));
        rateLimiter.check(failKey, 5, Duration.ofMinutes(15));

        Optional<User> found = users.findLiveByEmail(emailAddr).filter(u -> !u.isDemo()); // demo accounts never sign in
        boolean ok = passwords.matches(password, found.map(User::getPasswordHash).orElse(dummyHash));
        if (found.isEmpty() || !ok) {
            rateLimiter.tryHit(failKey, Integer.MAX_VALUE, Duration.ofMinutes(15));
            audit.record(found.map(User::getId).orElse(null), "LOGIN_FAILED", "USER", found.map(User::getId).orElse(null), Map.of(), ip);
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS);
        }
        User user = found.get();
        if (!user.isActive()) {
            audit.record(user.getId(), "LOGIN_BLOCKED_SUSPENDED", "USER", user.getId(), Map.of(), ip);
            throw new ApiException(ErrorCode.ACCOUNT_SUSPENDED);
        }
        rateLimiter.reset(failKey);
        return tx.execute(status -> {
            User u = users.findById(user.getId()).orElseThrow();
            if (passwords instanceof org.springframework.security.crypto.password.DelegatingPasswordEncoder d && d.upgradeEncoding(u.getPasswordHash())) {
                u.changePassword(passwords.encode(password));
            }
            u.recordLogin(clock.instant());
            audit.record(u.getId(), "LOGIN_SUCCEEDED", "USER", u.getId(), Map.of(), ip);
            return startSession(u, Uuid7.next(), userAgent);
        });
    }

    // ------------------------------------------------------------------ refresh / logout

    /**
     * Rotates a refresh token. Presenting an already-rotated token outside the grace window is treated as
     * theft: the whole token family is revoked and the user must log in again everywhere it was used.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public Session refresh(String rawRefreshToken, String userAgent) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) throw new ApiException(ErrorCode.SESSION_EXPIRED);
        Instant now = clock.instant();
        RefreshToken current = refreshTokens.findForUpdateByHash(Secrets.sha256(rawRefreshToken))
                .orElseThrow(() -> new ApiException(ErrorCode.SESSION_EXPIRED));

        if (current.isRevoked()) {
            boolean benignRace = current.getReplacedAt() != null && current.getReplacedAt().plus(ROTATION_GRACE).isAfter(now);
            if (!benignRace) {
                refreshTokens.revokeFamily(current.getFamilyId(), now);
                audit.record(current.getUserId(), "REFRESH_TOKEN_REUSE_DETECTED", "USER", current.getUserId(), Map.of("family", current.getFamilyId().toString()), null);
                log.warn("Refresh token reuse detected for user {}; family revoked", current.getUserId());
            }
            throw new ApiException(ErrorCode.SESSION_EXPIRED);
        }
        if (current.isExpired(now)) throw new ApiException(ErrorCode.SESSION_EXPIRED);

        User user = users.findById(current.getUserId()).filter(User::isActive)
                .orElseThrow(() -> new ApiException(ErrorCode.SESSION_EXPIRED));
        current.rotate(now);
        return startSession(user, current.getFamilyId(), userAgent);
    }

    @Transactional
    public void logout(String rawRefreshToken, String ip) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
        refreshTokens.findByTokenHash(Secrets.sha256(rawRefreshToken)).ifPresent(t -> {
            refreshTokens.revokeFamily(t.getFamilyId(), clock.instant());
            audit.record(t.getUserId(), "LOGOUT", "USER", t.getUserId(), Map.of(), ip);
        });
    }

    private Session startSession(User user, UUID familyId, String userAgent) {
        String raw = Secrets.token();
        refreshTokens.save(new RefreshToken(user.getId(), Secrets.sha256(raw), familyId,
                clock.instant().plus(props.jwt().refreshTokenTtl()), userAgent));
        return new Session(user.getId(), accessTokens.issue(user), raw);
    }

    // ------------------------------------------------------------------ email verification

    @Transactional
    public void resendEmailCode(UUID userId) {
        rateLimiter.hit("email-code:" + userId, 5, Duration.ofHours(1));
        User user = users.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
        if (user.isEmailVerified()) throw new ApiException(ErrorCode.ALREADY_VERIFIED, "Your email is already verified");
        if (!emailVerification.required()) return; // no codes are sent while verification is switched off
        issueEmailCode(user);
    }

    /** Returns a fresh session so the access token's `ev` claim reflects the verification immediately. */
    @Transactional(noRollbackFor = ApiException.class)
    public User verifyEmail(UUID userId, String code) {
        User user = users.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
        if (user.isEmailVerified()) return user;
        consumeCode(userId, VerificationCode.Purpose.EMAIL_VERIFY, code, null);
        user.markEmailVerified(clock.instant());
        audit.record(userId, "EMAIL_VERIFIED", "USER", userId, Map.of(), null);
        return user;
    }

    String accessTokenFor(User user) {
        return accessTokens.issue(user);
    }

    private void issueEmailCode(User user) {
        Instant now = clock.instant();
        codes.invalidateOpen(user.getId(), VerificationCode.Purpose.EMAIL_VERIFY, now);
        String code = Secrets.numericCode();
        codes.save(new VerificationCode(user.getId(), VerificationCode.Purpose.EMAIL_VERIFY, Secrets.sha256(code), user.getEmail(), now.plus(EMAIL_CODE_TTL)));
        email.send(user.getEmail(), "Your MeetNear verification code: " + code,
                "Welcome to MeetNear!\n\nYour verification code is " + code + "\n\nIt expires in 15 minutes. "
                        + "If you didn't create a MeetNear account, you can ignore this email.\n\n— MeetNear");
    }

    // ------------------------------------------------------------------ phone verification

    @Transactional
    public void sendPhoneOtp(UUID userId, String phone) {
        rateLimiter.hit("phone-otp:" + userId, 5, Duration.ofHours(1));
        rateLimiter.hit("phone-otp-number:" + phone, 5, Duration.ofHours(1));
        if (users.phoneTakenByOther(phone, userId)) throw new ApiException(ErrorCode.PHONE_TAKEN);
        Instant now = clock.instant();
        codes.invalidateOpen(userId, VerificationCode.Purpose.PHONE_VERIFY, now);
        String code = Secrets.numericCode();
        codes.save(new VerificationCode(userId, VerificationCode.Purpose.PHONE_VERIFY, Secrets.sha256(code), phone, now.plus(PHONE_CODE_TTL)));
        sms.send(phone, "Your MeetNear code is " + code + ". It expires in 10 minutes. Never share it with anyone.");
    }

    @Transactional(noRollbackFor = ApiException.class)
    public void verifyPhone(UUID userId, String phone, String code) {
        consumeCode(userId, VerificationCode.Purpose.PHONE_VERIFY, code, phone);
        if (users.phoneTakenByOther(phone, userId)) throw new ApiException(ErrorCode.PHONE_TAKEN);
        User user = users.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
        user.verifyPhone(phone, clock.instant());
        try {
            users.flush();
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(ErrorCode.PHONE_TAKEN);
        }
        audit.record(userId, "PHONE_VERIFIED", "USER", userId, Map.of(), null);
    }

    private void consumeCode(UUID userId, VerificationCode.Purpose purpose, String code, String expectedTarget) {
        Instant now = clock.instant();
        VerificationCode vc = codes.findFirstByUserIdAndPurposeOrderByCreatedAtDesc(userId, purpose)
                .filter(c -> c.isUsable(now))
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_CODE));
        vc.recordAttempt();
        boolean targetOk = expectedTarget == null || expectedTarget.equals(vc.getTarget());
        if (!targetOk || !Secrets.constantTimeEquals(vc.getCodeHash(), Secrets.sha256(code))) {
            throw new ApiException(ErrorCode.INVALID_CODE);
        }
        vc.consume(now);
    }

    // ------------------------------------------------------------------ password reset

    /** Always succeeds from the caller's point of view, so it can't be used to discover accounts. */
    @Transactional
    public void forgotPassword(String rawEmail, String ip) {
        String emailAddr = normaliseEmail(rawEmail);
        if (!rateLimiter.tryHit("forgot:" + ip, props.rateLimits().forgotPerIpPerHour(), Duration.ofHours(1))) return;
        if (!rateLimiter.tryHit("forgot-email:" + emailAddr, 3, Duration.ofHours(1))) return;
        users.findLiveByEmail(emailAddr).filter(User::isActive).ifPresent(user -> {
            Instant now = clock.instant();
            codes.invalidateOpen(user.getId(), VerificationCode.Purpose.PASSWORD_RESET, now);
            String token = Secrets.token();
            codes.save(new VerificationCode(user.getId(), VerificationCode.Purpose.PASSWORD_RESET, Secrets.sha256(token), null, now.plus(RESET_TTL)));
            String link = props.frontendUrl() + "/reset-password?token=" + token;
            email.send(user.getEmail(), "Reset your MeetNear password",
                    "We received a request to reset your MeetNear password.\n\nSet a new password here (valid for 30 minutes):\n"
                            + link + "\n\nIf you didn't ask for this, you can ignore this email — your password won't change.\n\n— MeetNear");
            audit.record(user.getId(), "PASSWORD_RESET_REQUESTED", "USER", user.getId(), Map.of(), ip);
        });
    }

    @Transactional
    public void resetPassword(String token, String newPassword, String ip) {
        rateLimiter.hit("reset:" + ip, 20, Duration.ofHours(1));
        String violation = PasswordPolicy.violation(newPassword);
        if (violation != null) throw new ApiException(ErrorCode.VALIDATION_FAILED, violation);
        Instant now = clock.instant();
        VerificationCode vc = codes.findByCodeHashAndPurpose(Secrets.sha256(token), VerificationCode.Purpose.PASSWORD_RESET)
                .filter(c -> c.isUsable(now))
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_TOKEN));
        User user = users.findById(vc.getUserId()).filter(User::isActive).orElseThrow(() -> new ApiException(ErrorCode.INVALID_TOKEN));
        vc.consume(now);
        user.changePassword(passwords.encode(newPassword));
        // Sign out every device: a reset usually means the old password may be compromised.
        refreshTokens.revokeAllForUser(user.getId(), now);
        audit.record(user.getId(), "PASSWORD_RESET_COMPLETED", "USER", user.getId(), Map.of(), ip);
    }

    // ------------------------------------------------------------------ housekeeping

    @Scheduled(cron = "0 17 3 * * *")
    @Transactional
    public void purgeExpiredTokens() {
        int n = refreshTokens.deleteExpiredBefore(clock.instant().minus(Duration.ofDays(7)));
        if (n > 0) log.info("Purged {} expired refresh tokens", n);
    }
}
