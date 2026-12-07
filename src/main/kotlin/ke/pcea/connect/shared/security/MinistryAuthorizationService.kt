package ke.pcea.connect.shared.security

import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.modules.ministries.domain.MinistryRole
import ke.pcea.connect.modules.ministries.infrastructure.MinistryMemberRepository
import ke.pcea.connect.modules.ministries.infrastructure.MinistryRepository
import ke.pcea.connect.shared.api.BusinessRuleException
import org.springframework.stereotype.Service

/**
 * Reusable scoped authorization for the shared Ministry/Committee framework.
 *
 * Authorization is:
 *
 *     OFFICE / RESPONSIBILITY  +  OBJECT  +  CONGREGATION SCOPE
 *
 * A person may combine several responsibilities at once — church member, elder,
 * committee chairperson (LEADER), committee secretary (COORDINATOR), executive
 * member — and all of them are evaluated together. Every one of them is scoped to
 * the person's OWN congregation: an elder of congregation A does not gain control
 * over congregation B's committees, and an executive member may help run their
 * congregation's committees without holding any office.
 */
@Service
class MinistryAuthorizationService(
    private val userRepo: UserRepository,
    private val memberRepo: MinistryMemberRepository,
    private val ministryRepo: MinistryRepository
) {

    /**
     * Returns true if the user can manage the given ministry/committee (create
     * meetings/events, activities/projects, announcements, manage members). True if:
     *   - the user holds a congregation-wide office AND the ministry belongs to
     *     their own congregation, OR
     *   - the user is an executive member of their own congregation and the
     *     ministry belongs to that congregation, OR
     *   - the user holds a leadership position (LEADER/COORDINATOR/ADMIN) in
     *     THIS specific ministry.
     */
    fun canManageMinistry(userId: String, ministryId: String): Boolean {
        val user = userRepo.findById(userId).orElseThrow { BusinessRuleException("User not found") }
        val roles = user.roles

        // SUPER_ADMIN is the platform operator, deliberately outside the congregational
        // hierarchy: congregation-scoping governs real offices (elder, clerk, pastor…),
        // not the system administration account.
        if ("SUPER_ADMIN" in roles) return true

        // Leadership position in this specific committee always qualifies.
        val membership = memberRepo.findByMinistryIdAndUserId(ministryId, userId)
        if (membership != null && membership.role in LEADERSHIP_POSITIONS) return true

        // Offices and executive responsibility are scoped to the person's own congregation.
        val isOffice = roles.any { it in Roles.CONGREGATION_OFFICES }
        val isExecutive = "EXECUTIVE_MEMBER" in roles
        if (!isOffice && !isExecutive) return false

        val ministry = ministryRepo.findById(ministryId).orElse(null) ?: return false
        val userCongregation = user.congregation?.id
        return userCongregation != null && ministry.congregationId == userCongregation
    }

    /**
     * Returns true if the user is a member of the given ministry (any position).
     * Congregation-wide offices are implicitly members for read purposes within
     * their own congregation.
     */
    fun isMemberOrStaff(userId: String, ministryId: String): Boolean {
        val user = userRepo.findById(userId).orElseThrow { BusinessRuleException("User not found") }
        if ("SUPER_ADMIN" in user.roles) return true
        if (user.roles.any { it in Roles.CONGREGATION_OFFICES }) {
            val ministry = ministryRepo.findById(ministryId).orElse(null)
            val sameCongregation = ministry == null || ministry.congregationId == user.congregation?.id
            if (sameCongregation) return true
        }
        return memberRepo.findByMinistryIdAndUserId(ministryId, userId) != null
    }

    /**
     * Read access to a ministry's events, announcements, projects and feed:
     * anyone in the congregation that owns the ministry. A ministry with no
     * congregation is national and open to every member. Another church's
     * ministry content is refused (403).
     */
    fun requireCanView(userId: String, ministryId: String) {
        val user = userRepo.findById(userId).orElseThrow { BusinessRuleException("User not found") }
        if ("SUPER_ADMIN" in user.roles) return
        val ministry = ministryRepo.findById(ministryId).orElse(null) ?: return
        if (ministry.congregationId.isBlank() || ministry.congregationId == user.congregation?.id) return
        throw org.springframework.security.access.AccessDeniedException(
            "This ministry belongs to another congregation"
        )
    }

    /**
     * Throws AccessDeniedException (mapped to 403) if the user cannot manage the
     * ministry. Convenience for controllers — call BEFORE performing the action.
     */
    fun requireCanManageMinistry(userId: String, ministryId: String) {
        if (!canManageMinistry(userId, ministryId)) {
            throw org.springframework.security.access.AccessDeniedException(
                "You do not have leadership access to this ministry"
            )
        }
    }

    companion object {
        /** Positions within a committee that confer management rights over it. */
        private val LEADERSHIP_POSITIONS = setOf(MinistryRole.LEADER, MinistryRole.COORDINATOR, MinistryRole.ADMIN)
    }
}
