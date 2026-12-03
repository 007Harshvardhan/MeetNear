package in.meetnear.media;

import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import in.meetnear.common.persistence.Uuid7;
import in.meetnear.common.ratelimit.RateLimiter;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Image uploads. The file type is decided from the bytes (magic numbers), never from the filename or the
 * client's Content-Type, and JPEG/PNG must actually decode. Files are stored under random keys.
 */
@Service
public class MediaService {

    public static final int MAX_BYTES = 5 * 1024 * 1024;
    static final int MAX_DIMENSION = 10_000;

    public record MediaDto(UUID id, String url, String contentType, Integer width, Integer height) {}

    record Stored(InputStream body, String contentType) {}

    private final UploadedMediaRepository repo;
    private final MediaStorage storage;
    private final RateLimiter rateLimiter;

    MediaService(UploadedMediaRepository repo, MediaStorage storage, RateLimiter rateLimiter) {
        this.repo = repo;
        this.storage = storage;
        this.rateLimiter = rateLimiter;
    }

    static String sniff(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        return null;
    }

    @Transactional
    public MediaDto upload(UUID ownerId, byte[] bytes, String purposeName) {
        rateLimiter.hit("upload:" + ownerId, 30, Duration.ofHours(1));
        UploadedMedia.Purpose purpose;
        try {
            purpose = UploadedMedia.Purpose.valueOf(purposeName == null ? "ACTIVITY_COVER" : purposeName);
        } catch (IllegalArgumentException e) {
            throw ApiException.invalid("purpose", "Unknown upload purpose");
        }
        if (bytes.length == 0 || bytes.length > MAX_BYTES) throw new ApiException(ErrorCode.MEDIA_INVALID);
        String type = sniff(bytes);
        if (type == null) throw new ApiException(ErrorCode.MEDIA_INVALID);

        Integer width = null;
        Integer height = null;
        if (!type.equals("image/webp")) { // the JDK has no WebP decoder; WebP is accepted on its signature
            try {
                BufferedImage img = ImageIO.read(new ByteArrayInputStream(bytes));
                if (img == null) throw new ApiException(ErrorCode.MEDIA_INVALID);
                width = img.getWidth();
                height = img.getHeight();
            } catch (IOException e) {
                throw new ApiException(ErrorCode.MEDIA_INVALID);
            }
            if (width < 200 || height < 120) throw new ApiException(ErrorCode.MEDIA_INVALID, "Use an image at least 200 × 120 pixels");
            if (width > MAX_DIMENSION || height > MAX_DIMENSION) throw new ApiException(ErrorCode.MEDIA_INVALID, "That image is too large");
        }

        UUID id = Uuid7.next();
        String key = purpose.name().toLowerCase() + "/" + id + switch (type) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            default -> ".webp";
        };
        try {
            storage.put(key, bytes, type);
        } catch (IOException e) {
            throw new ApiException(ErrorCode.UNAVAILABLE, "We couldn't save that image. Please try again.");
        }
        UploadedMedia m = repo.save(new UploadedMedia(ownerId, key, type, bytes.length, width, height, purpose));
        return new MediaDto(m.getId(), "/api/v1/media/" + m.getId(), type, width, height);
    }

    @Transactional(readOnly = true)
    Optional<Stored> open(UUID id) throws IOException {
        Optional<UploadedMedia> m = repo.findById(id).filter(x -> x.getStatus() == UploadedMedia.Status.READY);
        if (m.isEmpty()) return Optional.empty();
        return storage.get(m.get().getStorageKey()).map(in -> new Stored(in, m.get().getContentType()));
    }

    /** Throws unless the media exists, is ready, belongs to the user and was uploaded for this purpose. */
    @Transactional(readOnly = true)
    public void requireOwned(UUID mediaId, UUID ownerId, String purpose, String field) {
        UploadedMedia m = repo.findById(mediaId).orElseThrow(() -> ApiException.invalid(field, "Upload the image again"));
        if (!m.getOwnerId().equals(ownerId) || m.getStatus() != UploadedMedia.Status.READY || !m.getPurpose().name().equals(purpose)) {
            throw ApiException.invalid(field, "Upload the image again");
        }
    }
}
