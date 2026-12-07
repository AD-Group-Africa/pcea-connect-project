package ke.pcea.connect.modules.giving.api.dto
import ke.pcea.connect.modules.giving.domain.ContributionType
import ke.pcea.connect.modules.giving.domain.PaymentMethod

data class ContributionRequest(
    val userId: String?, val type: ContributionType = ContributionType.OFFERING,
    val amount: java.math.BigDecimal, val method: PaymentMethod = PaymentMethod.MPESA,
    val phoneNumber: String = "", val description: String = "", val congregationId: String = "",
    /** Demonstration-only: SUCCESS (default), PENDING or FAILED. Ignored in live mode. */
    val simulatedOutcome: String? = null
)
data class PaymentConfirmationRequest(val contributionId: String, val mpesaCode: String)
data class ContributionResponse(
    val id: String, val userId: String, val type: String, val amount: java.math.BigDecimal,
    val method: String, val status: String, val transactionRef: String, val createdAt: String,
    val paymentMode: String = "LIVE",
    val simulated: Boolean = false,
    val simulationOutcome: String? = null,
    val message: String? = null
) {
    companion object {
        fun from(c: ke.pcea.connect.modules.giving.domain.Contribution) = ContributionResponse(
            c.id, c.userId, c.type.name, c.amount, c.method.name, c.status.name, c.transactionRef, c.createdAt.toString(),
            paymentMode = if (c.description.contains("[SIMULATION]")) "SIMULATION" else "LIVE",
            simulated = c.transactionRef.startsWith("SIM-")
        )
        fun simulated(
            c: ke.pcea.connect.modules.giving.domain.Contribution,
            outcome: String,
            message: String
        ) = ContributionResponse(
            c.id, c.userId, c.type.name, c.amount, c.method.name, c.status.name, c.transactionRef, c.createdAt.toString(),
            paymentMode = "SIMULATION",
            simulated = true,
            simulationOutcome = outcome,
            message = message
        )
    }
}
data class StatementResponse(
    val userId: String, val statementYear: Int, val totalAmount: java.math.BigDecimal,
    val titheAmount: java.math.BigDecimal, val offeringAmount: java.math.BigDecimal,
    val donationAmount: java.math.BigDecimal
)
/** Exposes the active payment mode so clients can label the experience honestly. */
data class PaymentConfigResponse(
    val paymentMode: String,
    val livePaymentsEnabled: Boolean,
    val message: String
)
