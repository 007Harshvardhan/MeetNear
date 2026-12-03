package in.meetnear.catalog;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InterestRepository extends JpaRepository<Interest, UUID> {
    @EntityGraph(attributePaths = "category")
    List<Interest> findAllByOrderByNameAsc();
}
