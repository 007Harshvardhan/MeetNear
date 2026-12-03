package in.meetnear.catalog;

import in.meetnear.catalog.CatalogDtos.CategoryDto;
import in.meetnear.catalog.CatalogDtos.CityDto;
import in.meetnear.catalog.CatalogDtos.InterestDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Duration;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Reference data")
@Transactional(readOnly = true)
class CatalogController {

    private static final CacheControl CACHE = CacheControl.maxAge(Duration.ofHours(1)).cachePublic();

    private final CityRepository cities;
    private final CategoryRepository categories;
    private final InterestRepository interests;
    private final org.springframework.jdbc.core.simple.JdbcClient jdbc;

    CatalogController(CityRepository cities, CategoryRepository categories, InterestRepository interests,
                      org.springframework.jdbc.core.simple.JdbcClient jdbc) {
        this.cities = cities;
        this.categories = categories;
        this.interests = interests;
        this.jdbc = jdbc;
    }

    @GetMapping("/cities")
    @Operation(summary = "All cities; withStats=true adds upcoming-activity and community counts")
    ResponseEntity<?> cities(@org.springframework.web.bind.annotation.RequestParam(defaultValue = "false") boolean withStats) {
        if (withStats) {
            return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic()).body(jdbc.sql("""
                    SELECT ci.id, ci.slug, ci.name, ci.state, ci.latitude, ci.longitude, ci.is_featured,
                      (SELECT count(*) FROM activities a WHERE a.city_id = ci.id AND a.status = 'PUBLISHED' AND a.visibility = 'PUBLIC'
                         AND a.deleted_at IS NULL AND a.ends_at > now()) AS upcoming,
                      (SELECT count(*) FROM communities co WHERE co.city_id = ci.id AND co.deleted_at IS NULL AND co.visibility = 'PUBLIC') AS communities
                    FROM cities ci ORDER BY ci.name""")
                    .query((rs, n) -> new CatalogDtos.CityWithStats(rs.getObject("id", java.util.UUID.class), rs.getString("slug"), rs.getString("name"),
                            rs.getString("state"), new CatalogDtos.GeoPoint(rs.getDouble("latitude"), rs.getDouble("longitude")), rs.getBoolean("is_featured"),
                            rs.getInt("upcoming"), rs.getInt("communities")))
                    .list());
        }
        return ResponseEntity.ok().cacheControl(CACHE).body(cities.findAllByOrderByNameAsc().stream().map(CityDto::of).toList());
    }

    @GetMapping("/categories")
    @Operation(summary = "Active activity categories")
    ResponseEntity<List<CategoryDto>> categories() {
        return ResponseEntity.ok().cacheControl(CACHE).body(categories.findByActiveTrueOrderBySortOrderAsc().stream().map(CategoryDto::of).toList());
    }

    @GetMapping("/interests")
    @Operation(summary = "Interests users can add to their profile")
    ResponseEntity<List<InterestDto>> interests() {
        return ResponseEntity.ok().cacheControl(CACHE).body(interests.findAllByOrderByNameAsc().stream().map(InterestDto::of).toList());
    }
}
