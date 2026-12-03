package in.meetnear.geo;

import in.meetnear.catalog.CityRepository;
import in.meetnear.common.web.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/geo")
@Tag(name = "Places")
class GeoController {

    private final GeoService geo;
    private final CityRepository cities;

    GeoController(GeoService geo, CityRepository cities) {
        this.geo = geo;
        this.cities = cities;
    }

    @GetMapping("/search")
    @Operation(summary = "Find a venue in India (signed-in hosts)")
    List<GeoService.Place> search(@RequestParam String q, @RequestParam(required = false) String citySlug) {
        String cityName = citySlug == null ? null : cities.findBySlug(citySlug).map(c -> c.getName()).orElse(null);
        return geo.search(q, cityName, CurrentUser.require());
    }
}
