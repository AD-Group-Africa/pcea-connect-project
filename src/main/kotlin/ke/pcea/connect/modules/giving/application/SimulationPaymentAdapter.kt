package ke.pcea.connect.modules.giving.application

import ke.pcea.connect.modules.giving.domain.ContributionType
import ke.pcea.connect.modules.giving.domain.PaymentStatus
import ke.pcea.connect.shared.api.BusinessRuleException
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.concurrent.ThreadLocalRandom

/**
 * Simulation adapter for the giving flow.
 *
 * When `payments.mode` (env `PAYMENT_MODE`) is `SIMULATION` this adapter is the ONLY
 * payment path: no Safaricom Daraja request is ever made, no credentials are read and
 * no money can move. It produces a unique simulated reference, records the attempt in
 * the contributions table and returns an explicit pending/success/failure outcome.
 *
 * Live M-Pesa is reachable only when the operator explicitly sets `PAYMENT_MODE=live`.
 * The default is SIMULATION so a missing/blank environment can never trigger a real
 * STK push by accident.
 */
@Service
class SimulationPaymentAdapter(
    @Value("\${payments.mode:simulation}") mode: String
) {
    enum class Outcome { SUCCESS, PENDING, FAILED }

    val paymentMode: String = mode.trim().uppercase().ifBlank { "SIMULATION" }
    val isSimulation: Boolean get() = paymentMode != "LIVE"

    data class SimulationResult(
        val reference: String,
        val status: PaymentStatus,
        val outcome: Outcome,
        val message: String
    )

    fun simulate(
        type: ContributionType,
        amount: BigDecimal,
        requestedOutcome: Outcome
    ): SimulationResult {
        // Same bounds the giving UI enforces, re-checked server-side.
        if (amount < BigDecimal("10")) {
            throw BusinessRuleException("The minimum demonstration amount is KES 10")
        }
        if (amount > BigDecimal("1000000")) {
            throw BusinessRuleException("Demonstration amounts above KES 1,000,000 are not accepted")
        }

        val reference = buildReference(type)
        return when (requestedOutcome) {
            Outcome.SUCCESS -> SimulationResult(
                reference,
                PaymentStatus.COMPLETED,
                Outcome.SUCCESS,
                "Simulated payment completed. No money moved and no M-Pesa request was sent."
            )
            Outcome.PENDING -> SimulationResult(
                reference,
                PaymentStatus.PENDING,
                Outcome.PENDING,
                "Simulated payment is pending. In this demonstration it will not settle by itself."
            )
            Outcome.FAILED -> SimulationResult(
                reference,
                PaymentStatus.FAILED,
                Outcome.FAILED,
                "Simulated payment failed. This is a demonstration outcome; nothing was charged."
            )
        }
    }

    private fun buildReference(type: ContributionType): String {
        val stamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"))
        val random = ThreadLocalRandom.current().nextInt(0x100000, 0xFFFFFF)
        return "SIM-${type.name.take(5)}-$stamp-${random.toString(16).uppercase()}"
    }
}
