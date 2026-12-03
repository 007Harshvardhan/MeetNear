package in.meetnear.activities;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface JoinRequestRepository extends JpaRepository<JoinRequest, UUID> {
    Optional<JoinRequest> findByActivityIdAndUserIdAndStatus(UUID activityId, UUID userId, JoinRequest.Status status);
}
