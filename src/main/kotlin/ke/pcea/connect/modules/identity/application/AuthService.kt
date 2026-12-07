package ke.pcea.connect.modules.identity.application
import ke.pcea.connect.modules.identity.domain.RefreshToken
import ke.pcea.connect.modules.identity.domain.User
import ke.pcea.connect.modules.identity.infrastructure.RefreshTokenRepository
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.shared.api.BusinessRuleException
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant

@Service
@Transactional
class AuthService(
    private val userRepo: UserRepository,
    private val refreshTokenRepo: RefreshTokenRepository,
    private val passwordEncoder: PasswordEncoder,
    private val tokenService: TokenService,
    private val emailVerificationService: EmailVerificationService,
    @org.springframework.beans.factory.annotation.Value("\${app.bootstrap-admin-email:}") private val bootstrapAdminEmail: String = ""
) {
    fun register(email: String, password: String, fullName: String, phone: String, termsAccepted: Boolean = false): User {
        if (userRepo.findByEmail(email).isPresent) throw BusinessRuleException("Email already registered")
        // First-account SUPER_ADMIN inheritance is OFF by default. The secure bootstrap
        // admin is configured via app.bootstrap-admin-email (env APP_BOOTSTRAP_ADMIN_EMAIL):
        // exactly one designated email receives SUPER_ADMIN at registration; everyone else,
        // including any other first account, registers as a plain MEMBER.
        val isDesignatedBootstrapAdmin =
            bootstrapAdminEmail.isNotBlank() && bootstrapAdminEmail.equals(email.trim(), ignoreCase = true)
        val roles = if (isDesignatedBootstrapAdmin) mutableSetOf("MEMBER", "SUPER_ADMIN") else mutableSetOf("MEMBER")
        val user = User(
            email = email,
            password = passwordEncoder.encode(password),
            fullName = fullName,
            phone = phone,
            roles = roles,
            termsAcceptedAt = if (termsAccepted) java.time.LocalDateTime.now() else null
        )
        val saved = userRepo.save(user)
        // Send verification email — in dev mode the link is returned, not emailed
        emailVerificationService.sendVerificationEmail(saved.id, saved.email, saved.fullName)
        return saved
    }

    /**
     * Creates a guardian-managed CHILD account. Children never self-register: an
     * authenticated guardian creates the account, and it cannot sign in until the
     * guardian approves it. Child accounts get only the MEMBER role.
     */
    fun registerChild(guardianId: String, email: String, password: String, fullName: String): User {
        if (userRepo.findByEmail(email).isPresent) throw BusinessRuleException("Email already registered")
        if (password.length < 8) throw BusinessRuleException("Password must be at least 8 characters")
        val guardian = userRepo.findById(guardianId).orElseThrow { BusinessRuleException("Guardian account not found") }
        if (guardian.accountType == ke.pcea.connect.modules.identity.domain.AccountType.CHILD)
            throw BusinessRuleException("Child accounts cannot create child accounts")
        val user = User(
            email = email,
            password = passwordEncoder.encode(password),
            fullName = fullName,
            phone = "",
            roles = mutableSetOf("MEMBER"),
            accountType = ke.pcea.connect.modules.identity.domain.AccountType.CHILD,
            guardianId = guardianId,
            guardianApproved = false,
            congregation = guardian.congregation
        )
        return userRepo.save(user)
    }

    fun getChildren(guardianId: String): List<User> = userRepo.findByGuardianId(guardianId)

    /** Guardian approval of their own child's account. */
    fun approveChild(guardianId: String, childId: String): User {
        val child = userRepo.findById(childId).orElseThrow { BusinessRuleException("Child account not found") }
        if (child.guardianId != guardianId) throw org.springframework.security.access.AccessDeniedException("This child account belongs to another guardian")
        val approved = child.copy(guardianApproved = true)
        return userRepo.save(approved)
    }

    fun login(email: String, password: String): LoginResult {
        val user = userRepo.findByEmail(email)
            .orElseThrow { BusinessRuleException("Invalid credentials") }
        if (!passwordEncoder.matches(password, user.password))
            throw BusinessRuleException("Invalid credentials")
        // Child accounts cannot sign in until their guardian approves them.
        if (user.accountType == ke.pcea.connect.modules.identity.domain.AccountType.CHILD && !user.guardianApproved)
            throw BusinessRuleException("This account is waiting for guardian approval — ask your parent or guardian to approve it in their app")

        val roles = user.roles.toList()
        val accessToken = tokenService.createAccessToken(user.id, roles)
        val refreshTokenStr = tokenService.createRefreshToken(user.id)

        // Delete previous refresh tokens for this user and insert the new one
        refreshTokenRepo.deleteByUserId(user.id)
        val refreshToken = RefreshToken(token = refreshTokenStr, userId = user.id, expiryDate = Instant.now().plusSeconds(604800))
        refreshTokenRepo.save(refreshToken)

        return LoginResult(accessToken, refreshTokenStr, user.id, user.fullName)
    }

    fun refreshAccessToken(refreshToken: String): String {
        val stored = refreshTokenRepo.findByToken(refreshToken)
            ?: throw BusinessRuleException("Invalid refresh token")
        if (stored.expiryDate.isBefore(Instant.now()))
            throw BusinessRuleException("Refresh token expired")
        val user = userRepo.findById(stored.userId).orElseThrow { BusinessRuleException("User not found") }
        return tokenService.createAccessToken(user.id, user.roles.toList())
    }
}
data class LoginResult(val accessToken: String, val refreshToken: String, val userId: String, val fullName: String)
