package in.meetnear.media;

import in.meetnear.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "uploaded_media")
class UploadedMedia extends BaseEntity {
    enum Status { PENDING, READY, REJECTED }
    enum Purpose { ACTIVITY_COVER, COMMUNITY_COVER, AVATAR, CHAT }

    @Column(name = "owner_id", nullable = false) private UUID ownerId;
    @Column(name = "s3_key", nullable = false) private String storageKey;
    @Column(name = "content_type", nullable = false) private String contentType;
    @Column(name = "size_bytes", nullable = false) private int sizeBytes;
    private Integer width;
    private Integer height;
    @Enumerated(EnumType.STRING) private Status status = Status.READY;
    @Enumerated(EnumType.STRING) private Purpose purpose;

    protected UploadedMedia() {}

    UploadedMedia(UUID ownerId, String storageKey, String contentType, int sizeBytes, Integer width, Integer height, Purpose purpose) {
        this.ownerId = ownerId;
        this.storageKey = storageKey;
        this.contentType = contentType;
        this.sizeBytes = sizeBytes;
        this.width = width;
        this.height = height;
        this.purpose = purpose;
    }

    UUID getOwnerId() { return ownerId; }
    String getStorageKey() { return storageKey; }
    String getContentType() { return contentType; }
    Status getStatus() { return status; }
    Purpose getPurpose() { return purpose; }
    Integer getWidth() { return width; }
    Integer getHeight() { return height; }
}
