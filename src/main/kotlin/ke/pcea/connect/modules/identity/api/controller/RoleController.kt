package ke.pcea.connect.modules.identity.api.controller

import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.api.BusinessRuleException
import ke.pcea.connect.shared.security.Roles
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

// Valid roles for this deployment live in ke.pcea.connect.shared.security.Roles (Roles.ALL).

data class AssignRoleRequest(val role: String)
data class UserRolesResponse(val userId: String, val roles: List<String>)

@RestController
@RequestMapping("/api/admin/users")
class RoleController(
    private val userRepo: UserRepository,
    private val audit: ke.pcea.connect.shared.audit.AuditService
) {

    // SUPER_ADMIN only, deliberately narrower than plain ADMIN - granting roles (including
    // granting ADMIN/SUPER_ADMIN itself) is the highest-privilege action in the system.
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PostMapping("/{userId}/roles")
    fun assignRole(@PathVariable userId: String, @RequestBody req: AssignRoleRequest, auth: Authentication): ResponseEntity<ApiResponse<UserRolesResponse>> {
        if (req.role !in Roles.ALL) throw BusinessRuleException("Unknown role: ${req.role}")
        val user = userRepo.findById(userId).orElseThrow { BusinessRuleException("User not found") }
        user.roles.add(req.role)
        userRepo.save(user)
        // AUDIT: role grants are the highest-privilege action in the system.
        audit.record(actorId = auth.name, action = "ROLE_ASSIGN", entityType = "user", entityId = user.id,
            detail = "role=${req.role}", actorRoles = auth.authorities.map { it.authority.removePrefix("ROLE_") })
        return ResponseEntity.ok(ApiResponse.success(UserRolesResponse(user.id, user.roles.toList())))
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @DeleteMapping("/{userId}/roles/{role}")
    fun removeRole(@PathVariable userId: String, @PathVariable role: String, auth: Authentication): ResponseEntity<ApiResponse<UserRolesResponse>> {
        val user = userRepo.findById(userId).orElseThrow { BusinessRuleException("User not found") }
        if (role == "SUPER_ADMIN" && user.roles.contains("SUPER_ADMIN") &&
            userRepo.findAll().count { it.roles.contains("SUPER_ADMIN") } <= 1) {
            throw BusinessRuleException("Cannot remove the last SUPER_ADMIN")
        }
        user.roles.remove(role)
        userRepo.save(user)
        // AUDIT: revocations matter equally - they are how compromised accounts get contained.
        audit.record(actorId = auth.name, action = "ROLE_REVOKE", entityType = "user", entityId = user.id,
            detail = "role=$role", actorRoles = auth.authorities.map { it.authority.removePrefix("ROLE_") })
        return ResponseEntity.ok(ApiResponse.success(UserRolesResponse(user.id, user.roles.toList())))
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    @GetMapping("/{userId}/roles")
    fun getRoles(@PathVariable userId: String): ResponseEntity<ApiResponse<UserRolesResponse>> {
        val user = userRepo.findById(userId).orElseThrow { BusinessRuleException("User not found") }
        return ResponseEntity.ok(ApiResponse.success(UserRolesResponse(user.id, user.roles.toList())))
    }
}
