package in.meetnear.auth;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface VerificationCodeRepository extends JpaRepository<VerificationCode, UUID> {

    Optional<VerificationCode> findFirstByUserIdAndPurposeOrderByCreatedAtDesc(UUID userId, VerificationCode.Purpose purpose);

    Optional<VerificationCode> findByCodeHashAndPurpose(String codeHash, VerificationCode.Purpose purpose);

    /** Issuing a new code invalidates older unused ones for the same purpose. */
    @Modifying
    @Query("update VerificationCode v set v.consumedAt = :now where v.userId = :userId and v.purpose = :purpose and v.consumedAt is null")
    int invalidateOpen(UUID userId, VerificationCode.Purpose purpose, Instant now);
}
