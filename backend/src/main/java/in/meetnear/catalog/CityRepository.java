package in.meetnear.catalog;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CityRepository extends JpaRepository<City, UUID> {
    List<City> findAllByOrderByNameAsc();
    Optional<City> findBySlug(String slug);
}
