package in.meetnear.users;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProfileRepository extends JpaRepository<Profile, UUID> {
    @EntityGraph(attributePaths = {"user", "city", "interests", "interests.category"})
    Optional<Profile> findWithDetailsByUserId(UUID userId);
}
