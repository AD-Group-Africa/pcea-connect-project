package ke.pcea.connect.modules.congregation.api.controller
import ke.pcea.connect.modules.congregation.api.dto.*
import ke.pcea.connect.modules.congregation.application.CongregationOpsService
import ke.pcea.connect.modules.congregation.domain.Committee
import ke.pcea.connect.modules.congregation.domain.SmallGroup
import ke.pcea.connect.modules.congregation.domain.Visitor
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.security.Roles
import ke.pcea.connect.shared.security.TenantGuard
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

/**
 * Congregation operational data: small groups, committees, visitors, admin dashboard.
 *
 * All tenancy is derived from the authenticated principal via [TenantGuard] —
 * the congregationId in request bodies and path variables is only ever used AFTER the
 * tenant check, so a member of church A cannot read or mutate church B's data.
 */
@RestController
@RequestMapping("/api/congregation-ops")
class CongregationOpsController(
    private val service: CongregationOpsService,
    private val tenant: TenantGuard
) {

    // ── Mutations: staff of the owning congregation only ──────────────────

    @PreAuthorize(Roles.STAFF_SPEL)
    @PostMapping("/small-groups")
    fun createSmallGroup(auth: Authentication, @RequestBody req: SmallGroupRequest): ResponseEntity<ApiResponse<SmallGroup>> {
        val congregationId = tenant.requireCongregationContext(auth.name)
        tenant.requireStaffOf(auth.name, congregationId)
        return ResponseEntity.ok(ApiResponse.success(
            service.createSmallGroup(req.name, req.description, congregationId, req.leaderId, req.meetingDay, req.meetingTime, req.location)))
    }

    @PreAuthorize(Roles.STAFF_SPEL)
    @PostMapping("/committees")
    fun createCommittee(auth: Authentication, @RequestBody req: CommitteeRequest): ResponseEntity<ApiResponse<Committee>> {
        val congregationId = tenant.requireCongregationContext(auth.name)
        tenant.requireStaffOf(auth.name, congregationId)
        return ResponseEntity.ok(ApiResponse.success(
            service.createCommittee(req.name, req.description, congregationId, req.chairpersonId, req.meetingFrequency)))
    }

    @PreAuthorize(Roles.STAFF_SPEL)
    @PostMapping("/visitors")
    fun registerVisitor(auth: Authentication, @RequestBody req: VisitorRequest): ResponseEntity<ApiResponse<Visitor>> {
        val congregationId = tenant.requireCongregationContext(auth.name)
        tenant.requireStaffOf(auth.name, congregationId)
        return ResponseEntity.ok(ApiResponse.success(
            service.registerVisitor(req.fullName, req.phone, req.email, req.purpose, congregationId)))
    }

    @PreAuthorize(Roles.STAFF_SPEL)
    @PutMapping("/visitors/{visitorId}/follow-up")
    fun markVisitorFollowedUp(auth: Authentication, @PathVariable visitorId: String): ResponseEntity<ApiResponse<Visitor>> {
        val visitor = service.getVisitor(visitorId)
        tenant.requireStaffOf(auth.name, visitor.congregationId)
        return ResponseEntity.ok(ApiResponse.success(service.markVisitorFollowedUp(visitorId)))
    }

    // ── Reads: tenant-scoped; admin dashboard stays staff-only ────────────

    @GetMapping("/small-groups/{congregationId}")
    fun getSmallGroups(auth: Authentication, @PathVariable congregationId: String) = ResponseEntity.ok(ApiResponse.success(
        run { tenant.requireMember(auth.name, congregationId); service.getSmallGroups(congregationId) }))

    @GetMapping("/committees/{congregationId}")
    fun getCommittees(auth: Authentication, @PathVariable congregationId: String) = ResponseEntity.ok(ApiResponse.success(
        run { tenant.requireMember(auth.name, congregationId); service.getCommittees(congregationId) }))

    /** Visitor rosters contain personal contact data — staff of the owning congregation only. */
    @PreAuthorize(Roles.STAFF_SPEL)
    @GetMapping("/visitors/{congregationId}")
    fun getVisitors(auth: Authentication, @PathVariable congregationId: String) = ResponseEntity.ok(ApiResponse.success(
        run { tenant.requireStaffOf(auth.name, congregationId); service.getVisitors(congregationId) }))

    @PreAuthorize(Roles.STAFF_SPEL)
    @GetMapping("/admin-dashboard/{congregationId}")
    fun getAdminDashboard(auth: Authentication, @PathVariable congregationId: String): ResponseEntity<ApiResponse<Map<String, Any>>> {
        tenant.requireStaffOf(auth.name, congregationId)
        return ResponseEntity.ok(ApiResponse.success(service.getAdminDashboard(congregationId)))
    }
}
