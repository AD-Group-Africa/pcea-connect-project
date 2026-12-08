package ke.pcea.connect.modules.giving.api.controller

import com.fasterxml.jackson.databind.ObjectMapper
import ke.pcea.connect.modules.giving.application.GivingService
import ke.pcea.connect.modules.giving.domain.PaymentStatus
import ke.pcea.connect.modules.giving.infrastructure.ContributionRepository
import ke.pcea.connect.shared.api.ApiResponse
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import org.springframework.transaction.annotation.Transactional

@RestController
@RequestMapping("/api/giving")
class MpesaCallbackController(
    private val contributionRepo: ContributionRepository,
    private val givingService: GivingService,
    private val objectMapper: ObjectMapper,
    @Value("\${mpesa.callback-secret}") private val expectedSecret: String
) {

    /**
     * M-Pesa STK push callback webhook.
     *
     * SECURITY MODEL: This is the one route permitted without a JWT (Safaricom's servers
     * cannot authenticate to us). Authentication here is a shared-secret path segment - NOT
     * cryptographic proof of Safaricom origin. Anyone with the secret can POST a callback,
     * so the secret must be tightly controlled. Defense-in-depth: the path pattern in
     * SecurityConfig only permits the mpesa-callback path pattern, and the controller rejects
     * any request whose secret path segment does not match the configured value.
     *
     * IDEMPOTENCY + TERMINAL STATES: Safaricom retries callbacks. All transitions go through
     * GivingService.finalizePayment, which is a no-op for already-terminal contributions, so a
     * retried callback can never double-count in the statement or resurrect a failed payment.
     */
    @PostMapping("/mpesa-callback/{secret}")
    @Transactional
    fun handleCallback(@PathVariable secret: String, @RequestBody rawBody: String): ResponseEntity<ApiResponse<*>> {
        if (secret != expectedSecret) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error("Not found"))
        }

        val json = objectMapper.readTree(rawBody)
        val resultCode = json.at("/Body/stkCallback/ResultCode").asInt(1)
        val resultDesc = json.at("/Body/stkCallback/ResultDesc").asText("")
        val checkoutRequestId = json.at("/Body/stkCallback/CheckoutRequestID").asText("")

        if (checkoutRequestId.isBlank()) {
            return ResponseEntity.ok(ApiResponse.success("Callback processed"))
        }

        // Look up by the M-Pesa CheckoutRequestID (stored as transactionRef during STK push).
        // Fall back to direct ID lookup for test/sandbox flows where STK push was simulated.
        val contribution = contributionRepo.findByTransactionRef(checkoutRequestId)
            ?: contributionRepo.findById(checkoutRequestId).orElse(null)
            ?: return ResponseEntity.ok(ApiResponse.success("Callback processed"))

        // Map Safaricom result codes to lifecycle states. ResultCode 0 = success; documented
        // failure codes: 1032 (user cancelled), 1037 (timeout/expired). Anything else = FAILED.
        val status = when {
            resultCode == 0 -> PaymentStatus.COMPLETED
            resultCode == 1032 -> PaymentStatus.CANCELLED
            resultCode == 1037 -> PaymentStatus.EXPIRED
            else -> PaymentStatus.FAILED
        }

        givingService.finalizePayment(contribution.id, status, reference = null, actorId = null)
        return ResponseEntity.ok(ApiResponse.success("Callback processed"))
    }
}
