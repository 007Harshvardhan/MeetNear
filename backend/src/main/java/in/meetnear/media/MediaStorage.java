package in.meetnear.media;

import java.io.IOException;
import java.io.InputStream;
import java.util.Optional;

/** Where media bytes live. Filesystem in development; an S3 implementation is added for deployment (Phase 7). */
public interface MediaStorage {
    void put(String key, byte[] bytes, String contentType) throws IOException;

    Optional<InputStream> get(String key) throws IOException;
}
