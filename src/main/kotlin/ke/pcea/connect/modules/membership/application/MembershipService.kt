package ke.pcea.connect.modules.membership.application
import ke.pcea.connect.modules.membership.domain.MemberProfile
import ke.pcea.connect.modules.membership.infrastructure.MemberProfileRepository
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.shared.api.BusinessRuleException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate

@Service
@Transactional
class MembershipService(
    private val profileRepo: MemberProfileRepository,
    private val userRepo: UserRepository,
    private val entityManager: jakarta.persistence.EntityManager
) {
    /**
     * A member who has never saved their profile gets an empty one instead of an
     * error, so the profile screen can open and be filled in. Nothing is written
     * until the member saves.
     */
    @Transactional(readOnly = true)
    fun getProfile(userId: String): MemberProfile {
        if (!userRepo.existsById(userId)) throw BusinessRuleException("Member not found")
        return profileRepo.findById(userId).orElseGet { MemberProfile(userId = userId) }
    }

    /**
     * @param canChangeStatus only church staff may change `active` and `memberStatus`;
     * a member editing their own profile keeps the values already on record.
     */
    fun updateProfile(userId: String, updated: MemberProfile, canChangeStatus: Boolean = true): MemberProfile {
        // Upsert: the directory bootstrap creates the row on first staff listing, but a
        // member may also complete their profile before that ever happens (or in a fresh
        // database). First save creates the row, later saves update it.
        val found = profileRepo.findById(userId).orElse(null)
        val isNew = found == null
        val existing = found ?: run {
            // The profile shares its id with the user (@MapsId), so a new row must be
            // linked to the user entity or Hibernate cannot assign the id.
            val user = userRepo.findById(userId).orElseThrow { BusinessRuleException("Member not found") }
            MemberProfile(userId = userId, user = user)
        }
        // Copy all updatable fields
        existing.gender = updated.gender
        existing.dateOfBirth = updated.dateOfBirth
        existing.maritalStatus = updated.maritalStatus
        existing.occupation = updated.occupation
        existing.baptismDate = updated.baptismDate
        existing.confirmationDate = updated.confirmationDate
        existing.marriageDate = updated.marriageDate
        existing.membershipDate = updated.membershipDate
        existing.spiritualGifts = updated.spiritualGifts
        existing.skills = updated.skills
        existing.bio = updated.bio
        existing.spouseName = updated.spouseName
        existing.fatherName = updated.fatherName
        existing.motherName = updated.motherName
        existing.emergencyContact = updated.emergencyContact
        existing.emergencyPhone = updated.emergencyPhone
        existing.address = updated.address
        existing.city = updated.city
        existing.postalCode = updated.postalCode
        existing.country = updated.country
        if (canChangeStatus) {
            existing.active = updated.active
            existing.memberStatus = updated.memberStatus
        }
        // The id is already set, so save() would try to merge a row that does not
        // exist yet and fail with "null identifier". A first save is an insert.
        if (isNew) {
            entityManager.persist(existing)
            return existing
        }
        return profileRepo.save(existing)
    }

    fun searchMembers(query: String): List<MemberProfile> {
        return profileRepo.search(query)
    }

    fun getAllMembers(): List<MemberProfile> {
        return profileRepo.findAll()
    }

    fun getMembersByStatus(status: String): List<MemberProfile> {
        return profileRepo.findByMemberStatus(status)
    }
}
