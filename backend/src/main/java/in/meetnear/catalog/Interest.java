package in.meetnear.catalog;

import in.meetnear.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "interests")
public class Interest extends BaseEntity {
    private String slug;
    private String name;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    protected Interest() {}

    public String getSlug() { return slug; }
    public String getName() { return name; }
    public Category getCategory() { return category; }
}
