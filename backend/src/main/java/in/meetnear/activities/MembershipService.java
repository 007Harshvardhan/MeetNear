package in.meetnear.activities;

import in.meetnear.activities.ActivityDtos.JoinRequestDto;
import in.meetnear.activities.ActivityDtos.JoinResult;
import in.meetnear.activities.ActivityDtos.MemberPreview;
import in.meetnear.audit.AuditService;
import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import in.meetnear.common.ratelimit.RateLimiter;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Joining, leaving and join requests. Every capacity-changing operation locks the activity row
 * (SELECT … FOR UPDATE) for the duration of the transaction, and the database CHECK
 * participant_count ≤ max_participants is the final guard — so concurrent joins can never overbook.
 */
@Service
public class MembershipService {

    private final ActivityRepository activities;
    private final ActivityMemberRepository members;
    private final JoinRequestRepository requests;
    private final RateLimiter rateLimiter;
    private final AuditService audit;
    private final JdbcClient jdbc;
    private final Clock clock;

    MembershipService(ActivityRepository activities, ActivityMemberRepository members, JoinRequestRepository requests,
                      RateLimiter rateLimiter, AuditService audit, JdbcClient jdbc, Clock clock) {
        this.activities = activities;
        this.members = members;
        this.requests = requests;
        this.rateLimiter = rateLimiter;
        this.audit = audit;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional
    public JoinResult join(UUID activityId, UUID userId, String message) {
        rateLimiter.hit("join:" + userId, 60, Duration.ofHours(1));
        Instant now = clock.instant();
        Activity a = activities.lockById(activityId).filter(x -> !x.isDeleted()).orElseThrow(ActivityService::notFound);
        if (a.isDemo()) throw new ApiException(ErrorCode.ACTIVITY_CLOSED, "Demo activities can't be joined");
        if (a.getHostId().equals(userId)) throw new ApiException(ErrorCode.ALREADY_MEMBER, "You're hosting this activity");
        if (!a.isOpenForJoining(now)) throw new ApiException(ErrorCode.ACTIVITY_CLOSED);

        var membership = members.findByActivityIdAndUserId(activityId, userId);
        if (membership.isPresent() && membership.get().isJoined()) throw new ApiException(ErrorCode.ALREADY_MEMBER);
        if (a.isFull()) throw new ApiException(ErrorCode.ACTIVITY_FULL, "All " + a.getMaxParticipants() + " spots are taken");

        if (a.getJoinMode() == Activity.JoinMode.APPROVAL) {
            if (requests.findByActivityIdAndUserIdAndStatus(activityId, userId, JoinRequest.Status.PENDING).isPresent()) {
                throw new ApiException(ErrorCode.REQUEST_PENDING);
            }
            requests.save(new JoinRequest(activityId, userId, message));
            audit.record(userId, "JOIN_REQUESTED", "ACTIVITY", activityId, Map.of(), null);
            return new JoinResult("PENDING");
        }
        addMember(a, userId, membership.orElse(null), now);
        audit.record(userId, "ACTIVITY_JOINED", "ACTIVITY", activityId, Map.of(), null);
        return new JoinResult("JOINED");
    }

    /** Leaves the group, or withdraws a pending request. Hosts cancel instead of leaving. */
    @Transactional
    public JoinResult leave(UUID activityId, UUID userId) {
        Instant now = clock.instant();
        Activity a = activities.lockById(activityId).filter(x -> !x.isDeleted()).orElseThrow(ActivityService::notFound);
        if (a.getHostId().equals(userId)) throw new ApiException(ErrorCode.INVALID_STATE, "Hosts can't leave — cancel the activity instead");
        var pending = requests.findByActivityIdAndUserIdAndStatus(activityId, userId, JoinRequest.Status.PENDING);
        if (pending.isPresent()) {
            pending.get().decide(JoinRequest.Status.CANCELLED, userId, now);
            return new JoinResult("WITHDRAWN");
        }
        ActivityMember m = members.findByActivityIdAndUserId(activityId, userId).filter(ActivityMember::isJoined)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_MEMBER));
        if (!a.getEndsAt().isAfter(now)) throw new ApiException(ErrorCode.ACTIVITY_CLOSED, "This activity has already ended");
        m.leave(now);
        a.removeParticipant();
        audit.record(userId, "ACTIVITY_LEFT", "ACTIVITY", activityId, Map.of(), null);
        return new JoinResult("LEFT");
    }

    @Transactional(readOnly = true)
    public List<JoinRequestDto> pendingRequests(UUID activityId, UUID hostId) {
        Activity a = activities.findById(activityId).filter(x -> !x.isDeleted()).orElseThrow(ActivityService::notFound);
        if (!a.getHostId().equals(hostId)) throw new ApiException(ErrorCode.FORBIDDEN, "Only the host can see join requests");
        return jdbc.sql("""
                SELECT r.id, r.user_id, p.full_name, (u.phone_verified_at IS NOT NULL) AS verified, r.message, r.created_at, r.status
                FROM join_requests r JOIN profiles p ON p.user_id = r.user_id JOIN users u ON u.id = r.user_id
                WHERE r.activity_id = :id AND r.status = 'PENDING' ORDER BY r.created_at""")
                .param("id", activityId)
                .query((rs, n) -> new JoinRequestDto(rs.getObject("id", UUID.class),
                        new MemberPreview(rs.getObject("user_id", UUID.class), ActivityService.shortName(rs.getString("full_name")), null),
                        rs.getBoolean("verified"), rs.getString("message"), rs.getTimestamp("created_at").toInstant(), rs.getString("status")))
                .list();
    }

    @Transactional
    public JoinResult decide(UUID activityId, UUID requestId, UUID hostId, boolean approve) {
        Instant now = clock.instant();
        Activity a = activities.lockById(activityId).filter(x -> !x.isDeleted()).orElseThrow(ActivityService::notFound);
        if (!a.getHostId().equals(hostId)) throw new ApiException(ErrorCode.FORBIDDEN, "Only the host can respond to requests");
        JoinRequest r = requests.findById(requestId).filter(x -> x.getActivityId().equals(activityId))
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Request not found"));
        if (r.getStatus() != JoinRequest.Status.PENDING) throw new ApiException(ErrorCode.INVALID_STATE, "This request was already handled");
        if (!approve) {
            r.decide(JoinRequest.Status.DECLINED, hostId, now);
            audit.record(hostId, "JOIN_REQUEST_DECLINED", "ACTIVITY", activityId, Map.of("user", r.getUserId().toString()), null);
            return new JoinResult("DECLINED");
        }
        if (!a.isOpenForJoining(now)) throw new ApiException(ErrorCode.ACTIVITY_CLOSED);
        if (a.isFull()) throw new ApiException(ErrorCode.ACTIVITY_FULL, "The activity is full — raise the limit or decline");
        addMember(a, r.getUserId(), members.findByActivityIdAndUserId(activityId, r.getUserId()).orElse(null), now);
        r.decide(JoinRequest.Status.APPROVED, hostId, now);
        audit.record(hostId, "JOIN_REQUEST_APPROVED", "ACTIVITY", activityId, Map.of("user", r.getUserId().toString()), null);
        return new JoinResult("APPROVED");
    }

    private void addMember(Activity a, UUID userId, ActivityMember existing, Instant now) {
        if (existing != null) existing.rejoin(now);
        else members.save(new ActivityMember(a.getId(), userId, ActivityMember.Role.MEMBER, now));
        a.addParticipant();
    }
}
