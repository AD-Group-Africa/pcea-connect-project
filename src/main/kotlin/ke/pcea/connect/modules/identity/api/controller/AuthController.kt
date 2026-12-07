package ke.pcea.connect.modules.identity.api.controller
import ke.pcea.connect.modules.identity.api.dto.*
import ke.pcea.connect.modules.identity.api.dto.ResponsibilitiesResponse
import ke.pcea.connect.modules.identity.api.dto.ResponsibilityDto
import ke.pcea.connect.modules.identity.application.AuthService
import ke.pcea.connect.modules.identity.application.EmailVerificationService
import ke.pcea.connect.shared.api.ApiResponse
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/auth")
class ChildAccountController(
    private val authService: AuthService
) {
    /** Creates a guardian-managed child account (authenticated adult only). */
    @PostMapping("/children")
    @PreAuthorize("isAuthenticated()")
    fun createChild(auth: Authentication, @RequestBody req: ChildRegistrationRequest): ResponseEntity<ApiResponse<ChildAccountResponse>> {
        val child = authService.registerChild(auth.name, req.email, req.password, req.fullName)
        return ResponseEntity.ok(ApiResponse.success(
            ChildAccountResponse(child.id, child.fullName, child.email, child.guardianApproved),
            "Child account created. Approve it below to let them sign in."
        ))
    }

    /** The authenticated guardian's child accounts. */
    @GetMapping("/children")
    @PreAuthorize("isAuthenticated()")
    fun myChildren(auth: Authentication): ResponseEntity<ApiResponse<List<ChildAccountResponse>>> {
        val children = authService.getChildren(auth.name).map {
            ChildAccountResponse(it.id, it.fullName, it.email, it.guardianApproved)
        }
        return ResponseEntity.ok(ApiResponse.success(children))
    }

    /** Guardian approval — lets the child sign in. */
    @PostMapping("/children/{childId}/approve")
    @PreAuthorize("isAuthenticated()")
    fun approveChild(auth: Authentication, @PathVariable childId: String): ResponseEntity<ApiResponse<ChildAccountResponse>> {
        val child = authService.approveChild(auth.name, childId)
        return ResponseEntity.ok(ApiResponse.success(
            ChildAccountResponse(child.id, child.fullName, child.email, child.guardianApproved),
            "Child account approved"
        ))
    }
}
@RestController
@RequestMapping("/api/auth")
class AuthController(
    private val authService: AuthService,
    private val emailVerificationService: EmailVerificationService
) {
    @PostMapping("/register")
    fun register(@RequestBody req: RegisterRequest): ResponseEntity<ApiResponse<UserResponse>> {
        val user = authService.register(req.email, req.password, req.fullName, req.phone, req.termsAccepted)
        return ResponseEntity.ok(ApiResponse.success(
            UserResponse(user.id, user.email, user.fullName, user.phone, user.roles.toList(), user.emailVerified),
            "Registration successful. Please verify your email."
        ))
    }

    @PostMapping("/verify-email")
    fun verifyEmail(@RequestBody req: VerifyEmailRequest): ResponseEntity<ApiResponse<String>> {
        val success = emailVerificationService.verifyEmail(req.token)
        return if (success) ResponseEntity.ok(ApiResponse.success("Email verified successfully"))
        else ResponseEntity.badRequest().body(ApiResponse.error("Invalid or expired token") as ApiResponse<String>)
    }

    @PostMapping("/resend-verification")
    fun resendVerification(@RequestBody req: ResendVerificationRequest): ResponseEntity<ApiResponse<String>> {
        emailVerificationService.resendVerification(req.email)
        return ResponseEntity.ok(ApiResponse.success("If the email exists, a verification link has been sent"))
    }
    @PostMapping("/login")
    fun login(@RequestBody req: LoginRequest): ResponseEntity<ApiResponse<AuthResponse>> {
        val result = authService.login(req.email, req.password)
        return ResponseEntity.ok(ApiResponse.success(AuthResponse(result.accessToken, result.refreshToken, result.userId, result.fullName)))
    }
    @PostMapping("/refresh")
    fun refresh(@RequestBody req: RefreshTokenRequest): ResponseEntity<ApiResponse<AuthResponse>> {
        val newAccess = authService.refreshAccessToken(req.refreshToken)
        return ResponseEntity.ok(ApiResponse.success(AuthResponse(newAccess, req.refreshToken, "", "")))
    }
}
@RestController
@RequestMapping("/api/auth")
class LogoutController(
    private val refreshTokenRepo: ke.pcea.connect.modules.identity.infrastructure.RefreshTokenRepository,
    private val userRepo: ke.pcea.connect.modules.identity.infrastructure.UserRepository,
    private val ministryMemberRepo: ke.pcea.connect.modules.ministries.infrastructure.MinistryMemberRepository,
    private val ministryRepo: ke.pcea.connect.modules.ministries.infrastructure.MinistryRepository
) {
    /**
     * The caller's combined responsibilities: person-level offices (MEMBER, ELDER,
     * PASTOR…) plus committee positions (LEADER=Chairperson, COORDINATOR=Secretary).
     * Security still comes from roles on the token; this endpoint shapes the UI.
     */
    /**
     * A member updates their own name and phone. Email is not changed here because
     * it is the sign-in identity and would need verifying again.
     */
    @PutMapping("/me")
    @PreAuthorize("isAuthenticated()")
    fun updateMyDetails(auth: Authentication, @RequestBody req: UpdateMyDetailsRequest): ResponseEntity<ApiResponse<UserResponse>> {
        val name = req.fullName.trim()
        val phone = req.phone.replace(" ", "").trim()
        if (name.length < 2 || name.length > 120)
            throw ke.pcea.connect.shared.api.BusinessRuleException("Enter your full name")
        if (phone.isNotEmpty() && !Regex("^\\+?[0-9]{9,15}$").matches(phone))
            throw ke.pcea.connect.shared.api.BusinessRuleException("Enter a valid phone number")
        val user = userRepo.findById(auth.name)
            .orElseThrow { ke.pcea.connect.shared.api.BusinessRuleException("User not found") }
        val saved = userRepo.save(user.copy(fullName = name, phone = phone))
        return ResponseEntity.ok(ApiResponse.success(UserResponse(
            saved.id, saved.email, saved.fullName, saved.phone, saved.roles.toList().sorted(), saved.emailVerified
        )))
    }

    @GetMapping("/me/responsibilities")
    @PreAuthorize("isAuthenticated()")
    fun myResponsibilities(auth: Authentication): ResponseEntity<ApiResponse<ResponsibilitiesResponse>> {
        val user = userRepo.findById(auth.name)
            .orElseThrow { ke.pcea.connect.shared.api.BusinessRuleException("User not found") }

        val responsibilities = mutableListOf<ResponsibilityDto>()
        val offices = user.roles.toList().sorted()
        for (role in offices) {
            responsibilities += ResponsibilityDto(
                kind = "OFFICE",
                name = when (role) {
                    "MEMBER" -> "Congregation Member"
                    "ELDER" -> "Elder"
                    "PASTOR" -> "Parish Minister"
                    "MINISTER" -> "Minister"
                    "CLERK" -> "Session Clerk"
                    "TREASURER" -> "Treasurer"
                    "EXECUTIVE_MEMBER" -> "Congregational Executive"
                    else -> role.lowercase().split("_").joinToString(" ") { w -> w.replaceFirstChar { it.uppercase() } }
                },
                position = "Member",
                refId = ""
            )
        }

        val memberships = ministryMemberRepo.findByUserId(user.id)
        for (m in memberships) {
            val ministry = m.ministry ?: continue
            if (ministry.congregationId != "" && ministry.congregationId != user.congregation?.id) continue
            responsibilities += ResponsibilityDto(
                kind = "COMMITTEE",
                name = ministry.name,
                position = when (m.role) {
                    ke.pcea.connect.modules.ministries.domain.MinistryRole.LEADER -> "Chairperson"
                    ke.pcea.connect.modules.ministries.domain.MinistryRole.COORDINATOR -> "Secretary"
                    ke.pcea.connect.modules.ministries.domain.MinistryRole.ADMIN -> "Treasurer"
                    else -> "Member"
                },
                refId = ministry.id
            )
        }

        return ResponseEntity.ok(ApiResponse.success(ResponsibilitiesResponse(offices, responsibilities)))
    }

    @PostMapping("/logout")
    fun logout(@RequestHeader("Authorization") bearer: String): ResponseEntity<ApiResponse<String>> {
        val token = bearer.removePrefix("Bearer ")
        refreshTokenRepo.findByToken(token)?.let { refreshTokenRepo.delete(it) }
        return ResponseEntity.ok(ApiResponse.success("Logged out"))
    }
}

