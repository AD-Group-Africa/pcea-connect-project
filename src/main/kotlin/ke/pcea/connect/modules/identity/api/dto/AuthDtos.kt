package ke.pcea.connect.modules.identity.api.dto
data class RegisterRequest(val email: String, val password: String, val fullName: String, val phone: String, val termsAccepted: Boolean = false)
data class LoginRequest(val email: String, val password: String)
data class RefreshTokenRequest(val refreshToken: String)
data class AuthResponse(val accessToken: String, val refreshToken: String, val userId: String, val fullName: String)
data class UserResponse(val id: String, val email: String, val fullName: String, val phone: String, val roles: List<String>, val emailVerified: Boolean = false)
data class UpdateMyDetailsRequest(val fullName: String, val phone: String = "")
data class VerifyEmailRequest(val token: String)
data class ResendVerificationRequest(val email: String)

data class ChildRegistrationRequest(val email: String, val password: String, val fullName: String)
data class ChildAccountResponse(val id: String, val fullName: String, val email: String, val approved: Boolean)

/** One concrete responsibility the person holds (office or committee position). */
data class ResponsibilityDto(
    val kind: String,          // OFFICE | COMMITTEE
    val name: String,          // "Elder", "Development Committee"
    val position: String,      // "Member", "Chairperson", "Secretary", "Treasurer"
    val refId: String          // ministry id for committees, empty for offices
)

/** Everything this person is, for role-derived UI. Roles stay the security truth; this is presentation. */
data class ResponsibilitiesResponse(
    val offices: List<String>,
    val responsibilities: List<ResponsibilityDto>
)
