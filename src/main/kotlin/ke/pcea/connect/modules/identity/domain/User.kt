package ke.pcea.connect.modules.identity.domain
import jakarta.persistence.*
import ke.pcea.connect.modules.church.domain.Congregation

enum class AccountType { ADULT, CHILD }

@Entity
@Table(name = "users")
data class User(
    @Id @GeneratedValue(strategy = GenerationType.UUID) val id: String = "",
    @Column(unique = true) val email: String = "",
    @get:com.fasterxml.jackson.annotation.JsonIgnore
    var password: String = "",
    val fullName: String = "",
    val phone: String = "",
    val enabled: Boolean = true,
    val emailVerified: Boolean = false,
    @ElementCollection(fetch = FetchType.EAGER) val roles: MutableSet<String> = mutableSetOf(),

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "congregation_id")
    var congregation: Congregation? = null,

    /** When the user accepted the current Terms/Privacy policy. Null = not yet accepted. */
    val termsAcceptedAt: java.time.LocalDateTime? = null,

    /** ADULT for normal accounts; CHILD for guardian-managed child accounts. */
    @Enumerated(EnumType.STRING)
    @Column(name = "account_type", nullable = false)
    val accountType: AccountType = AccountType.ADULT,

    /** For CHILD accounts: the guardian who created and manages this account. */
    @Column(name = "guardian_id")
    val guardianId: String? = null,

    /** For CHILD accounts: false until the guardian approves the account (blocks sign-in). */
    @Column(name = "guardian_approved", nullable = false)
    val guardianApproved: Boolean = true
)
