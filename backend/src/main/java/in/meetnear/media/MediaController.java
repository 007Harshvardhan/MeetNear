package in.meetnear.media;

import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.ErrorCode;
import in.meetnear.common.web.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.IOException;
import java.time.Duration;
import java.util.UUID;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/media")
@Tag(name = "Media")
class MediaController {

    private final MediaService media;

    MediaController(MediaService media) {
        this.media = media;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload an image (JPEG, PNG or WebP, ≤ 5 MB)")
    ResponseEntity<MediaService.MediaDto> upload(@RequestPart("file") MultipartFile file,
                                                 @RequestParam(defaultValue = "ACTIVITY_COVER") String purpose) throws IOException {
        if (file.getSize() > MediaService.MAX_BYTES) throw new ApiException(ErrorCode.MEDIA_INVALID);
        return ResponseEntity.status(HttpStatus.CREATED).body(media.upload(CurrentUser.require(), file.getBytes(), purpose));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Serve an uploaded image")
    ResponseEntity<InputStreamResource> get(@PathVariable UUID id) throws IOException {
        var stored = media.open(id).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Image not found"));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(stored.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .header("Content-Disposition", "inline")
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .body(new InputStreamResource(stored.body()));
    }
}
