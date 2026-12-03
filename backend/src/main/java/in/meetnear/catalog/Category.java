package in.meetnear.catalog;

import in.meetnear.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "activity_categories")
public class Category extends BaseEntity {
    private String slug;
    private String name;
    @Column(name = "name_hi")
    private String nameHi;
    @Column(name = "image_url")
    private String imageUrl;
    @Column(name = "sort_order")
    private short sortOrder;
    @Column(name = "is_active")
    private boolean active;

    protected Category() {}

    public String getSlug() { return slug; }
    public String getName() { return name; }
    public String getNameHi() { return nameHi; }
    public String getImageUrl() { return imageUrl; }
    public boolean isActive() { return active; }
}
