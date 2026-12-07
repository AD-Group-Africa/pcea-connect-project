package ke.pcea.connect.modules.giving.api.controller
import ke.pcea.connect.modules.giving.api.dto.*
import ke.pcea.connect.modules.giving.application.GivingService
import ke.pcea.connect.modules.giving.application.SimulationPaymentAdapter
import ke.pcea.connect.modules.giving.domain.PaymentMethod
import ke.pcea.connect.modules.giving.infrastructure.MpesaDarajaService
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.api.BusinessRuleException
import ke.pcea.connect.shared.security.Roles
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/giving")
class GivingController(
    private val service: GivingService,
    private val simulation: SimulationPaymentAdapter,
    private val mpesaService: MpesaDarajaService,
    private val userRepo: ke.pcea.connect.modules.identity.infrastructure.UserRepository
) {

    @PostMapping("/contribute")
    fun contribute(auth: Authentication, @RequestBody req: ContributionRequest): ResponseEntity<ApiResponse<ContributionResponse>> {
        // SECURITY: userId is derived from the authenticated principal, NEVER trusted from the
        // request body. A client must not be able to record giving under another member's identity.
        val userId = auth.name
        // SECURITY: congregationId is derived server-side from the member's assigned congregation.
        // The request value is ignored — a client must not be able to attribute giving to a
        // congregation it does not belong to.
        val congregationId = userRepo.findById(userId).map { it.congregation?.id ?: "" }.orElse("")

        var c = service.recordContribution(userId, req.type, req.amount, req.method, req.phoneNumber, req.description, congregationId)

        // SIMULATION MODE (PAYMENT_MODE=SIMULATION, the default): no Daraja call is ever
        // made. The outcome is explicit and recorded, and the response tells the client it
        // is a demonstration so it can never be presented as a real M-Pesa payment.
        if (simulation.isSimulation) {
            val outcome = when (req.simulatedOutcome?.trim()?.uppercase()) {
                "PENDING" -> SimulationPaymentAdapter.Outcome.PENDING
                "FAILED" -> SimulationPaymentAdapter.Outcome.FAILED
                else -> SimulationPaymentAdapter.Outcome.SUCCESS
            }
            val result = simulation.simulate(req.type, req.amount, outcome)
            val saved = service.applySimulation(c, result.reference, result.status)
            return ResponseEntity.ok(ApiResponse.success(
                ContributionResponse.simulated(saved, result.outcome.name, result.message)
            ))
        }

        if (req.method == PaymentMethod.MPESA && req.phoneNumber.isNotBlank()) {
            try {
                val stkResponse = mpesaService.stkPush(req.phoneNumber, req.amount, c.id, req.description)
                c = if (!stkResponse.CheckoutRequestID.isNullOrBlank() && stkResponse.ResponseCode == "0") {
                    // Prompt accepted — now PENDING with the CheckoutRequestID as reference.
                    service.markPending(c, stkResponse.CheckoutRequestID)
                } else {
                    // Safaricom reachable but rejected the request — surface the description verbatim.
                    service.markFailed(c, stkResponse.ResponseDescription ?: "rejected by M-Pesa")
                }
            } catch (e: Exception) {
                // STK initiation threw (network/credentials) — outcome UNKNOWN, so stay INITIATED
                // (finance can confirm if the money arrived) and record the reason for support.
                c = service.recordInitiationError(c, e.message ?: "M-Pesa unavailable")
            }
        }
        // M-Pesa with no phone number cannot initiate — stays INITIATED; finance can confirm manually.
        return ResponseEntity.ok(ApiResponse.success(ContributionResponse.from(c)))
    }

    /** Reports whether live payments are armed. Clients label giving with this, never by guessing. */
    @GetMapping("/config")
    fun config(): ResponseEntity<ApiResponse<PaymentConfigResponse>> =
        ResponseEntity.ok(ApiResponse.success(PaymentConfigResponse(
            paymentMode = simulation.paymentMode,
            livePaymentsEnabled = !simulation.isSimulation,
            message = if (simulation.isSimulation)
                "Simulation mode: no M-Pesa request is sent and no money moves."
            else "Live M-Pesa mode: real STK requests are sent to Safaricom."
        )))

    @PostMapping("/confirm-payment")
    @PreAuthorize(Roles.FINANCE_SPEL)
    fun confirmPayment(auth: Authentication, @RequestBody req: PaymentConfirmationRequest): ResponseEntity<ApiResponse<ContributionResponse>> {
        val c = service.confirmPayment(req.contributionId, req.mpesaCode, auth.name)
        return ResponseEntity.ok(ApiResponse.success(ContributionResponse.from(c)))
    }

    @GetMapping("/contributions/{userId}")
    fun getUserContributions(auth: Authentication, @PathVariable userId: String): ResponseEntity<ApiResponse<List<ContributionResponse>>> {
        // OBJECT-LEVEL AUTHORIZATION: a member may only view their own giving records.
        // Finance/staff roles may view any member's records for reconciliation.
        if (userId != auth.name && !Roles.isFinance(auth.authorities.map { it.authority.removePrefix("ROLE_") })) {
            throw org.springframework.security.access.AccessDeniedException("You are not authorized to view another member's giving records")
        }
        return ResponseEntity.ok(ApiResponse.success(
            service.getUserContributions(userId).map { ContributionResponse.from(it) }
        ))
    }

    @GetMapping("/statement/{userId}")
    fun getStatement(auth: Authentication, @PathVariable userId: String, @RequestParam(required = false) year: Int?): ResponseEntity<ApiResponse<StatementResponse>> {
        // OBJECT-LEVEL AUTHORIZATION: giving statements contain sensitive financial data.
        if (userId != auth.name && !Roles.isFinance(auth.authorities.map { it.authority.removePrefix("ROLE_") })) {
            throw org.springframework.security.access.AccessDeniedException("You are not authorized to view another member's giving statement")
        }
        return ResponseEntity.ok(ApiResponse.success(
            service.getStatement(userId, year).let { StatementResponse(it.userId, it.statementYear, it.totalAmount, it.titheAmount, it.offeringAmount, it.donationAmount) }
        ))
    }
}
