package in.meetnear.activities;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface ActivityRepository extends JpaRepository<Activity, UUID> {

    /** SELECT … FOR UPDATE: serialises joins/approvals on one activity so capacity can't be exceeded. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Activity a where a.id = :id")
    Optional<Activity> lockById(UUID id);

    Optional<Activity> findByHostIdAndIdempotencyKey(UUID hostId, UUID idempotencyKey);

    boolean existsByDemoTrue();
}
