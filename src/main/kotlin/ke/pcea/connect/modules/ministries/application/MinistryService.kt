package ke.pcea.connect.modules.ministries.application
import ke.pcea.connect.modules.ministries.domain.*
import ke.pcea.connect.modules.ministries.infrastructure.*
import ke.pcea.connect.shared.api.BusinessRuleException
import ke.pcea.connect.shared.security.MinistryAuthorizationService
import ke.pcea.connect.shared.security.TenantGuard
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class MinistryService(
    private val ministryRepo: MinistryRepository,
    private val memberRepo: MinistryMemberRepository,
    private val eventRepo: MinistryEventRepository,
    private val projectRepo: MinistryProjectRepository,
    private val announcementRepo: MinistryAnnouncementRepository,
    private val joinRequestRepo: MinistryJoinRequestRepository,
    private val tenantGuard: TenantGuard,
    private val authz: MinistryAuthorizationService
) {
    fun createMinistry(name: String, type: MinistryType, description: String, congregationId: String): Ministry {
        val ministry = Ministry(name = name, type = type, description = description, congregationId = congregationId)
        return ministryRepo.save(ministry)
    }

    fun getAllMinistries() = ministryRepo.findAll()
    fun getMinistriesByCongregation(congregationId: String) = ministryRepo.findByCongregationId(congregationId)

    /** Returns all ministries a user is a member of — enables the "My Ministries" dashboard. */
    fun getMyMinistries(userId: String): List<Ministry> {
        val memberships = memberRepo.findByUserId(userId)
        return memberships.mapNotNull { it.ministry }
    }

    /** Returns ministries the user is NOT a member of — powers the "Explore Ministries" section. */
    fun getExploreMinistries(userId: String): List<Ministry> {
        val myMinistryIds = memberRepo.findByUserId(userId).mapNotNull { it.ministry?.id }.toSet()
        return ministryRepo.findAll().filter { it.id !in myMinistryIds && it.active }
    }

    fun addMember(ministryId: String, userId: String, role: MinistryRole): MinistryMember {
        val ministry = ministryRepo.findById(ministryId).orElseThrow { BusinessRuleException("Ministry not found") }
        val existing = memberRepo.findByMinistryIdAndUserId(ministryId, userId)
        if (existing != null) throw BusinessRuleException("User already a member")
        val member = MinistryMember(ministry = ministry, userId = userId, role = role)
        return memberRepo.save(member)
    }

    fun getMembers(ministryId: String) = memberRepo.findByMinistryId(ministryId)

    fun createEvent(ministryId: String, title: String, description: String, startTime: java.time.LocalDateTime,
                    endTime: java.time.LocalDateTime?, location: String): MinistryEvent {
        val ministry = ministryRepo.findById(ministryId).orElseThrow { BusinessRuleException("Ministry not found") }
        val event = MinistryEvent(title = title, description = description, ministry = ministry,
            startTime = startTime, endTime = endTime, location = location)
        return eventRepo.save(event)
    }

    fun getEvents(ministryId: String) = eventRepo.findByMinistryId(ministryId)

    fun createProject(ministryId: String, name: String, description: String, startDate: java.time.LocalDateTime,
                      endDate: java.time.LocalDateTime?): MinistryProject {
        val ministry = ministryRepo.findById(ministryId).orElseThrow { BusinessRuleException("Ministry not found") }
        val project = MinistryProject(name = name, description = description, ministry = ministry,
            startDate = startDate, endDate = endDate)
        return projectRepo.save(project)
    }

    fun getProjects(ministryId: String) = projectRepo.findByMinistryId(ministryId)

    fun createAnnouncement(ministryId: String, title: String, content: String, authorId: String): MinistryAnnouncement {
        val ministry = ministryRepo.findById(ministryId).orElseThrow { BusinessRuleException("Ministry not found") }
        return announcementRepo.save(MinistryAnnouncement(ministry = ministry, title = title, content = content, authorId = authorId))
    }

    fun getAnnouncements(ministryId: String) = announcementRepo.findByMinistryIdOrderByCreatedAtDesc(ministryId)

    fun getMinistryName(ministryId: String): String =
        ministryRepo.findById(ministryId).map { it.name }.orElse("")

    /**
     * Member-initiated request to join a ministry. The request is only accepted for
     * ministries in the caller's own congregation, and is decided later by a ministry
     * leader or congregation staff — never auto-joined.
     */
    fun requestJoin(userId: String, ministryId: String, message: String): MinistryJoinRequest {
        val ministry = ministryRepo.findById(ministryId).orElseThrow { BusinessRuleException("Ministry not found") }
        if (!ministry.active) throw BusinessRuleException("This ministry is not accepting new members")
        tenantGuard.requireMember(userId, ministry.congregationId)
        if (memberRepo.findByMinistryIdAndUserId(ministryId, userId) != null)
            throw BusinessRuleException("You are already a member of this ministry")
        joinRequestRepo.findByMinistryIdAndUserIdAndStatus(ministryId, userId, JoinRequestStatus.PENDING)
            ?.let { throw BusinessRuleException("You already have a pending request for this ministry") }
        return joinRequestRepo.save(MinistryJoinRequest(ministryId = ministryId, userId = userId, message = message))
    }

    fun getMyJoinRequests(userId: String) = joinRequestRepo.findByUserIdOrderByCreatedAtDesc(userId)

    fun getPendingJoinRequests(ministryId: String) =
        joinRequestRepo.findByMinistryIdAndStatusOrderByCreatedAtAsc(ministryId, JoinRequestStatus.PENDING)

    /**
     * Approves or declines a join request. Only someone who can manage THAT ministry
     * (its leader/coordinator or congregation-wide admin) may decide it. Approval
     * creates an ordinary MEMBER membership.
     */
    fun decideJoinRequest(deciderId: String, requestId: String, approve: Boolean): MinistryJoinRequest {
        val request = joinRequestRepo.findById(requestId).orElseThrow { BusinessRuleException("Request not found") }
        if (request.status != JoinRequestStatus.PENDING)
            throw BusinessRuleException("This request has already been decided")
        if (!authz.canManageMinistry(deciderId, request.ministryId))
            throw org.springframework.security.access.AccessDeniedException("You do not have leadership access to this ministry")
        request.status = if (approve) JoinRequestStatus.APPROVED else JoinRequestStatus.DECLINED
        request.decidedBy = deciderId
        request.decidedAt = java.time.LocalDateTime.now()
        if (approve && memberRepo.findByMinistryIdAndUserId(request.ministryId, request.userId) == null) {
            val ministry = ministryRepo.findById(request.ministryId).orElseThrow { BusinessRuleException("Ministry not found") }
            memberRepo.save(MinistryMember(ministry = ministry, userId = request.userId, role = MinistryRole.MEMBER))
        }
        return request
    }
}
