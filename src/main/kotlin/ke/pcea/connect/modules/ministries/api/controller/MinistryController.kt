package ke.pcea.connect.modules.ministries.api.controller
import ke.pcea.connect.modules.ministries.api.dto.*
import ke.pcea.connect.modules.ministries.application.MinistryService
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.security.MinistryAuthorizationService
import ke.pcea.connect.shared.security.Roles
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*
import java.time.LocalDateTime

@RestController
@RequestMapping("/api/ministries")
class MinistryController(
    private val service: MinistryService,
    private val authz: MinistryAuthorizationService,
    private val users: UserRepository
) {

    @GetMapping
    fun getAll() = ResponseEntity.ok(ApiResponse.success(service.getAllMinistries().map {
        MinistryResponse(it.id, it.name, it.type.name, it.description, it.congregationId)
    }))

    /** Returns all ministries the current user is a member of - powers the "My Ministries" hub. */
    @GetMapping("/me")
    fun getMyMinistries(auth: Authentication) = ResponseEntity.ok(ApiResponse.success(
        service.getMyMinistries(auth.name).map {
            MinistryResponse(it.id, it.name, it.type.name, it.description, it.congregationId)
        }))

    /** Returns ministries the user is NOT a member of - powers the "Explore Ministries" section. */
    @GetMapping("/explore")
    fun getExploreMinistries(auth: Authentication) = ResponseEntity.ok(ApiResponse.success(
        service.getExploreMinistries(auth.name).map {
            MinistryResponse(it.id, it.name, it.type.name, it.description, it.congregationId)
        }))

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'ELDER')")
    @PostMapping
    fun create(@RequestBody req: CreateMinistryRequest) = ResponseEntity.ok(ApiResponse.success(
        service.createMinistry(req.name, req.type, req.description, req.congregationId).let {
            MinistryResponse(it.id, it.name, it.type.name, it.description, it.congregationId)
        }))

    @GetMapping("/congregation/{congregationId}")
    fun getByCongregation(@PathVariable congregationId: String) = ResponseEntity.ok(ApiResponse.success(
        service.getMinistriesByCongregation(congregationId).map {
            MinistryResponse(it.id, it.name, it.type.name, it.description, it.congregationId)
        }))

    /** Names are resolved server-side so the UI never shows raw user ids. */
    private fun toMemberResponse(m: ke.pcea.connect.modules.ministries.domain.MinistryMember) =
        MinistryMemberResponse(m.id, m.userId, users.findById(m.userId).map { it.fullName }.orElse(""), m.role.name, m.joinedAt.toString())

    /**
     * Adding a member (with their position) is a leadership action - same authority
     * as approving a join request. Without this guard any authenticated user could
     * add themselves as LEADER of any committee (privilege escalation).
     */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{ministryId}/members")
    fun addMember(auth: Authentication, @PathVariable ministryId: String, @RequestBody req: AddMemberRequest): ResponseEntity<ApiResponse<MinistryMemberResponse>> {
        authz.requireCanManageMinistry(auth.name, ministryId)
        return ResponseEntity.ok(ApiResponse.success(
            service.addMember(ministryId, req.userId, req.role).let { toMemberResponse(it) }))
    }

    /** Roster visibility: members of the committee, or a congregation office in the same congregation. */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{ministryId}/members")
    fun getMembers(auth: Authentication, @PathVariable ministryId: String): ResponseEntity<ApiResponse<List<MinistryMemberResponse>>> {
        if (!authz.isMemberOrStaff(auth.name, ministryId)) {
            throw org.springframework.security.access.AccessDeniedException("You are not a member of this ministry")
        }
        return ResponseEntity.ok(ApiResponse.success(
            service.getMembers(ministryId).map { toMemberResponse(it) }))
    }

    /**
     * Meetings are created by committee leadership - a chairperson/secretary of THIS
     * committee, or a congregation office in their OWN congregation. The scoped check
     * runs BEFORE any write; broad staff @PreAuthorize would wrongly exclude
     * committee chairs who hold no office.
     */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{ministryId}/events")
    fun createEvent(auth: Authentication, @PathVariable ministryId: String, @RequestBody req: CreateEventRequest): ResponseEntity<ApiResponse<MinistryEventResponse>> {
        authz.requireCanManageMinistry(auth.name, ministryId)
        val event = service.createEvent(ministryId, req.title, req.description, LocalDateTime.parse(req.startTime),
            req.endTime?.let { LocalDateTime.parse(it) }, req.location)
        return ResponseEntity.ok(ApiResponse.success(
            MinistryEventResponse(event.id, event.title, event.description, event.startTime.toString(), event.endTime?.toString(), event.location)))
    }

    @GetMapping("/{ministryId}/events")
    fun getEvents(auth: Authentication, @PathVariable ministryId: String) = ResponseEntity.ok(ApiResponse.success(
        service.getEvents(ministryId.also { authz.requireCanView(auth.name, it) }).map {
            MinistryEventResponse(it.id, it.title, it.description, it.startTime.toString(), it.endTime?.toString(), it.location)
        }))

    /** Activities - same leadership rule as meetings: scoped check BEFORE the write. */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{ministryId}/projects")
    fun createProject(auth: Authentication, @PathVariable ministryId: String, @RequestBody req: CreateProjectRequest): ResponseEntity<ApiResponse<MinistryProjectResponse>> {
        authz.requireCanManageMinistry(auth.name, ministryId)
        val project = service.createProject(ministryId, req.name, req.description, LocalDateTime.parse(req.startDate),
            req.endDate?.let { LocalDateTime.parse(it) })
        return ResponseEntity.ok(ApiResponse.success(
            MinistryProjectResponse(project.id, project.name, project.description, project.startDate.toString(), project.endDate?.toString(), project.status)))
    }

    @GetMapping("/{ministryId}/projects")
    fun getProjects(auth: Authentication, @PathVariable ministryId: String) = ResponseEntity.ok(ApiResponse.success(
        service.getProjects(ministryId.also { authz.requireCanView(auth.name, it) }).map {
            MinistryProjectResponse(it.id, it.name, it.description, it.startDate.toString(), it.endDate?.toString(), it.status)
        }))

    @GetMapping("/{ministryId}/announcements")
    fun getAnnouncements(auth: Authentication, @PathVariable ministryId: String) = ResponseEntity.ok(ApiResponse.success(
        service.getAnnouncements(ministryId.also { authz.requireCanView(auth.name, it) }).map {
            MinistryAnnouncementResponse(it.id, it.ministry?.id ?: "", it.title, it.content, it.authorId, it.createdAt.toString(), it.pinned)
        }))

    /** Records - same leadership rule: scoped check (already) BEFORE the write. */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{ministryId}/announcements")
    fun createAnnouncement(auth: Authentication, @PathVariable ministryId: String, @RequestBody req: CreateAnnouncementRequest): ResponseEntity<ApiResponse<MinistryAnnouncementResponse>> {
        authz.requireCanManageMinistry(auth.name, ministryId)
        val announcement = service.createAnnouncement(ministryId, req.title, req.content, auth.name)
        return ResponseEntity.ok(ApiResponse.success(
            MinistryAnnouncementResponse(announcement.id, announcement.ministry?.id ?: "", announcement.title,
                announcement.content, announcement.authorId, announcement.createdAt.toString(), announcement.pinned)))
    }

    /** Names are resolved server-side so the UI never shows raw ids. */
    private fun toJoinRequestResponse(r: ke.pcea.connect.modules.ministries.domain.MinistryJoinRequest) =
        JoinRequestResponse(
            r.id, r.ministryId, service.getMinistryName(r.ministryId), r.userId,
            users.findById(r.userId).map { it.fullName }.orElse(""),
            r.status.name, r.message, r.createdAt.toString(), r.decidedAt?.toString()
        )

    /** Member-initiated request to join a ministry (their own congregation only). */
    @PostMapping("/{ministryId}/join-requests")
    fun requestJoin(auth: Authentication, @PathVariable ministryId: String, @RequestBody req: CreateJoinRequestRequest) =
        ResponseEntity.ok(ApiResponse.success(toJoinRequestResponse(service.requestJoin(auth.name, ministryId, req.message))))

    /** The caller's own join requests and their statuses. */
    @GetMapping("/me/requests")
    fun myJoinRequests(auth: Authentication) = ResponseEntity.ok(ApiResponse.success(
        service.getMyJoinRequests(auth.name).map { toJoinRequestResponse(it) }))

    /** Pending join requests for a ministry - ministry leaders/staff only. */
    @GetMapping("/{ministryId}/join-requests")
    fun pendingJoinRequests(auth: Authentication, @PathVariable ministryId: String): ResponseEntity<ApiResponse<List<JoinRequestResponse>>> {
        authz.requireCanManageMinistry(auth.name, ministryId)
        return ResponseEntity.ok(ApiResponse.success(service.getPendingJoinRequests(ministryId).map { toJoinRequestResponse(it) }))
    }

    /** Approve a join request - ministry leaders/staff only. Approval creates the membership. */
    @PostMapping("/join-requests/{requestId}/approve")
    fun approveJoinRequest(auth: Authentication, @PathVariable requestId: String) =
        ResponseEntity.ok(ApiResponse.success(toJoinRequestResponse(service.decideJoinRequest(auth.name, requestId, approve = true))))

    /** Decline a join request - ministry leaders/staff only. */
    @PostMapping("/join-requests/{requestId}/decline")
    fun declineJoinRequest(auth: Authentication, @PathVariable requestId: String) =
        ResponseEntity.ok(ApiResponse.success(toJoinRequestResponse(service.decideJoinRequest(auth.name, requestId, approve = false))))
}
