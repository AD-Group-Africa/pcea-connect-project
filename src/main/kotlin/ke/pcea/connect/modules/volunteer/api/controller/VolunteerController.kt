package ke.pcea.connect.modules.volunteer.api.controller
import ke.pcea.connect.modules.volunteer.application.VolunteerService
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.security.Roles
import ke.pcea.connect.shared.security.TenantGuard
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*
import java.time.LocalDateTime

/**
 * Volunteer teams, schedules and signups. Tenancy is derived from the authenticated
 * principal via [TenantGuard] - the same congregation-scoped model as congregation-ops.
 */
@RestController
@RequestMapping("/api/volunteer")
class VolunteerController(
    private val service: VolunteerService,
    private val tenant: TenantGuard
) {

    /** Teams of a congregation in the caller's own church (explicit id form). */
    @GetMapping("/teams/{congregationId}")
    fun getTeams(auth: Authentication, @PathVariable congregationId: String) = ResponseEntity.ok(ApiResponse.success(
        run {
            tenant.requireMember(auth.name, congregationId)
            service.getTeams(congregationId).map { mapOf("id" to it.id, "name" to it.name) }
        }))

    /** Convenience alias resolving the caller's own congregation (used by the volunteer page). */
    @GetMapping("/teams")
    fun getMyTeams(auth: Authentication) = ResponseEntity.ok(ApiResponse.success(
        run {
            val congregationId = tenant.requireCongregationContext(auth.name)
            service.getTeams(congregationId).map { mapOf("id" to it.id, "name" to it.name) }
        }))

    @PreAuthorize(Roles.STAFF_SPEL)
    @PostMapping("/teams")
    fun createTeam(auth: Authentication, @RequestBody req: Map<String, String>): ResponseEntity<ApiResponse<Map<String, Any?>>> {
        // congregationId is always the caller's own - client-supplied values are ignored.
        val congregationId = tenant.requireCongregationContext(auth.name)
        val team = service.createTeam(req["name"] ?: "", req["description"] ?: "", congregationId)
        return ResponseEntity.ok(ApiResponse.success(mapOf("id" to team.id, "name" to team.name)))
    }

    /** Schedules of a team in the caller's congregation (members may browse). */
    @GetMapping("/schedules/{teamId}")
    fun getSchedules(auth: Authentication, @PathVariable teamId: String) = ResponseEntity.ok(ApiResponse.success(
        run {
            tenant.requireMemberOfTeam(auth.name, teamId) { id -> service.getTeam(id).congregationId }
            service.getSchedules(teamId).map { mapOf("id" to it.id, "eventName" to it.eventName) }
        }))

    @PreAuthorize(Roles.STAFF_SPEL)
    @PostMapping("/schedules")
    fun createSchedule(auth: Authentication, @RequestBody req: Map<String, String>) = ResponseEntity.ok(ApiResponse.success(
        run {
            val teamId = req["teamId"] ?: ""
            val teamCongregation = service.getTeam(teamId).congregationId
            tenant.requireStaffOf(auth.name, teamCongregation)
            val created = service.createSchedule(teamId, req["eventName"] ?: "",
                LocalDateTime.parse(req["scheduledAt"] ?: LocalDateTime.now().toString()),
                (req["durationMinutes"] ?: "60").toInt())
            mapOf("id" to created.id, "eventName" to created.eventName)
        }))

    /** Members may sign themselves up only; legacy body userId is ignored. */
    @PostMapping("/signups")
    fun signUp(auth: Authentication, @RequestParam scheduleId: String, @RequestBody req: Map<String, String>) =
        ResponseEntity.ok(ApiResponse.success(
            run {
                val schedule = service.getSchedule(scheduleId)
                val teamCongregation = service.getTeam(schedule.teamId).congregationId
                tenant.requireMember(auth.name, teamCongregation)
                val signup = service.signUp(scheduleId, auth.name, req["role"] ?: "Volunteer")
                mapOf("id" to signup.id, "userId" to signup.userId)
            }))

    /** Attendance marking is a staff action on their own congregation's schedule. */
    @PreAuthorize(Roles.STAFF_SPEL)
    @PutMapping("/signups/{signupId}/attend")
    fun markAttended(auth: Authentication, @PathVariable signupId: String) = ResponseEntity.ok(ApiResponse.success(
        run {
            val signup = service.getSignup(signupId)
            val schedule = service.getSchedule(signup.scheduleId)
            val teamCongregation = service.getTeam(schedule.teamId).congregationId
            tenant.requireStaffOf(auth.name, teamCongregation)
            val updated = service.markAttended(signupId)
            mapOf("id" to updated.id, "attended" to updated.attended)
        }))
}
