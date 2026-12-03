package in.meetnear.users;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, UUID> {

    /** `email` is citext, so this comparison is case-insensitive in the database. */
    @Query("select u from User u where u.email = :email and u.deletedAt is null")
    Optional<User> findLiveByEmail(String email);

    @Query("select count(u) > 0 from User u where u.phone = :phone and u.id <> :excludeId and u.deletedAt is null")
    boolean phoneTakenByOther(String phone, UUID excludeId);
}
