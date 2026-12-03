package in.meetnear.catalog;

import in.meetnear.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Read-only reference entity. The PostGIS `centroid` column is used by SQL queries, not mapped here. */
@Entity
@Table(name = "cities")
public class City extends BaseEntity {
    private String slug;
    private String name;
    private String state;
    private double latitude;
    private double longitude;
    @Column(name = "is_featured")
    private boolean featured;

    protected City() {}

    public String getSlug() { return slug; }
    public String getName() { return name; }
    public String getState() { return state; }
    public double getLatitude() { return latitude; }
    public double getLongitude() { return longitude; }
    public boolean isFeatured() { return featured; }
}
