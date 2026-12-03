package in.meetnear.catalog;

import java.util.UUID;

public final class CatalogDtos {
    private CatalogDtos() {}

    public record GeoPoint(double lat, double lng) {}

    public record CityDto(UUID id, String slug, String name, String state, GeoPoint centroid, boolean featured) {
        public static CityDto of(City c) {
            return new CityDto(c.getId(), c.getSlug(), c.getName(), c.getState(), new GeoPoint(c.getLatitude(), c.getLongitude()), c.isFeatured());
        }
    }

    public record CityWithStats(UUID id, String slug, String name, String state, GeoPoint centroid, boolean featured,
                                int upcomingActivities, int communities) {}

    public record CityRef(UUID id, String slug, String name, String state) {
        public static CityRef of(City c) {
            return c == null ? null : new CityRef(c.getId(), c.getSlug(), c.getName(), c.getState());
        }
    }

    public record CategoryDto(UUID id, String slug, String name, String nameHi, String imageUrl) {
        public static CategoryDto of(Category c) {
            return new CategoryDto(c.getId(), c.getSlug(), c.getName(), c.getNameHi(), c.getImageUrl());
        }
    }

    public record InterestDto(UUID id, String slug, String name, String categorySlug) {
        public static InterestDto of(Interest i) {
            return new InterestDto(i.getId(), i.getSlug(), i.getName(), i.getCategory() == null ? null : i.getCategory().getSlug());
        }
    }
}
