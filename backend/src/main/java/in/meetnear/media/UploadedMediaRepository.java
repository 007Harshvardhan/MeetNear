package in.meetnear.media;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface UploadedMediaRepository extends JpaRepository<UploadedMedia, UUID> {}
