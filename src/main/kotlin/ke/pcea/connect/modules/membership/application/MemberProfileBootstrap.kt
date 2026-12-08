package ke.pcea.connect.modules.membership.application

import jakarta.persistence.EntityManager
import jakarta.persistence.PersistenceContext
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.modules.membership.domain.MemberProfile
import ke.pcea.connect.modules.membership.infrastructure.MemberProfileRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

/**
 * Members registered before a congregation published a directory still deserve to appear
 * in it. This service creates a default MemberProfile on first staff lookup so the member
 * directory reflects the whole congregation, not only members who edited their profile.
 *
 * Implementation note: MemberProfile uses an ASSIGNED identifier (@MapsId to the users
 * table). Spring Data's save() cannot tell "new" from "detached" for assigned ids and
 * falls back to merge(), which crashes on this @MapsId mapping (HHH000099 null identifier
 * during one-to-one resolution). New rows are therefore inserted with EntityManager.persist
 * - the semantically correct operation for a brand-new entity - and each row is isolated
 * so one bad record can never fail the whole directory listing.
 */
@Service
class MemberProfileBootstrap(
    private val profileRepo: MemberProfileRepository,
    private val userRepo: UserRepository
) {
    @PersistenceContext
    private lateinit var em: EntityManager

    /** Creates a default profile if the user has none; no-op when one already exists. */
    @Transactional
    fun ensureProfile(userId: String) {
        if (profileRepo.existsById(userId)) return
        val user = userRepo.findById(userId).orElse(null) ?: return
        em.persist(MemberProfile(userId = user.id, user = user, memberStatus = "ACTIVE"))
    }

    /** Creates default profiles for every user that has none (directory bootstrap). */
    @Transactional
    fun ensureProfilesForAll(): Int {
        var created = 0
        userRepo.findAll().forEach { user ->
            if (profileRepo.existsById(user.id)) return@forEach
            try {
                em.persist(MemberProfile(userId = user.id, user = user, memberStatus = "ACTIVE"))
                em.flush()
                created++
            } catch (e: Exception) {
                // Isolated: a single un-persistable row must not break the directory.
                org.slf4j.LoggerFactory.getLogger(MemberProfileBootstrap::class.java)
                    .warn("Profile bootstrap skipped for user {}: {}", user.id, e.message)
            }
        }
        return created
    }
}
