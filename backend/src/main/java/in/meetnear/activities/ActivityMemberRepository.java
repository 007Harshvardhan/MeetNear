package in.meetnear.activities;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ActivityMemberRepository extends JpaRepository<ActivityMember, UUID> {
    Optional<ActivityMember> findByActivityIdAndUserId(UUID activityId, UUID userId);
}
