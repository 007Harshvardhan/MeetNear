package in.meetnear.audit;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** Records security-relevant events (logins, password changes, moderation). Never log secrets here. */
@Service
public class AuditService {

    private final AuditLogRepository repo;
    private final JsonMapper json;

    AuditService(AuditLogRepository repo, JsonMapper json) {
        this.repo = repo;
        this.json = json;
    }

    /** Joins the caller's transaction (so it rolls back with it) or runs in its own when there is none. */
    @Transactional
    public void record(UUID actorId, String action, String targetType, UUID targetId, Map<String, ?> metadata, String ip) {
        repo.save(new AuditLog(actorId, action, targetType, targetId, json.writeValueAsString(metadata == null ? Map.of() : metadata), ip));
    }

    /** For tests and the admin console (Phase 6). */
    @Transactional(readOnly = true)
    public List<String> actionsFor(UUID actorId) {
        return repo.findByActorIdOrderByCreatedAtAsc(actorId).stream().map(AuditLog::getAction).toList();
    }
}
