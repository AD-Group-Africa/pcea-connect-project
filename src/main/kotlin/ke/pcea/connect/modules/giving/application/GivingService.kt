package ke.pcea.connect.modules.giving.application
import ke.pcea.connect.modules.giving.domain.*
import ke.pcea.connect.modules.giving.infrastructure.*
import ke.pcea.connect.shared.api.BusinessRuleException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDateTime

@Service
@Transactional
class GivingService(
    private val contributionRepo: ContributionRepository,
    private val statementRepo: ContributionStatementRepository,
    private val audit: ke.pcea.connect.shared.audit.AuditService
) {
    companion object {
        /** States from which a contribution can no longer change. */
        val TERMINAL_STATUSES = setOf(PaymentStatus.COMPLETED, PaymentStatus.FAILED, PaymentStatus.CANCELLED, PaymentStatus.EXPIRED)
    }

    fun recordContribution(userId: String, type: ContributionType, amount: java.math.BigDecimal,
                           method: PaymentMethod, phoneNumber: String, description: String, congregationId: String): Contribution {
        val contribution = Contribution(userId = userId, type = type, amount = amount, method = method,
            phoneNumber = phoneNumber, description = description, congregationId = congregationId, status = PaymentStatus.INITIATED)
        return contributionRepo.save(contribution)
    }

    fun updateContribution(contribution: Contribution) = contributionRepo.save(contribution)

    /**
     * Applies a SIMULATION outcome to a contribution. Never called for live M-Pesa:
     * the adapter that produces these values refuses to run when PAYMENT_MODE=live.
     */
    fun applySimulation(contribution: Contribution, reference: String, status: PaymentStatus): Contribution {
        if (status !in TERMINAL_STATUSES && status != PaymentStatus.PENDING) {
            throw BusinessRuleException("Unsupported simulation status $status")
        }
        contribution.status = status
        contribution.transactionRef = reference
        val note = if (contribution.description.isBlank()) "[SIMULATION] no money moved"
        else "${contribution.description} [SIMULATION] no money moved"
        val saved = contributionRepo.save(contribution.copy(description = note))
        if (saved.status == PaymentStatus.COMPLETED) updateStatement(saved.userId)
        audit.record(
            actorId = saved.userId,
            action = "GIVING_SIMULATION",
            entityType = "contribution",
            entityId = saved.id,
            detail = "status=$status amount=${saved.amount} ${saved.currency} type=${saved.type} ref=$reference"
        )
        return saved
    }

    /** STK push was accepted by Safaricom - the prompt is now with the member. */
    fun markPending(contribution: Contribution, checkoutRequestId: String): Contribution {
        contribution.status = PaymentStatus.PENDING
        contribution.transactionRef = checkoutRequestId
        return contributionRepo.save(contribution)
    }

    /** STK push was definitively rejected by Safaricom - the payment cannot proceed. */
    fun markFailed(contribution: Contribution, reason: String): Contribution {
        if (contribution.status != PaymentStatus.INITIATED) return contribution
        contribution.status = PaymentStatus.FAILED
        val suffix = if (reason.isNotBlank()) {
            if (contribution.description.isBlank()) "Rejected: $reason"
            else "${contribution.description} - rejected: $reason"
        } else contribution.description
        return contributionRepo.save(contribution.copy(description = suffix))
    }

    /**
     * STK initiation threw (network/credentials) - the outcome is UNKNOWN, not failed:
     * the request may or may not have reached Safaricom. Stay INITIATED (finance can
     * confirm manually if the money arrived) but record the reason in the description.
     */
    fun recordInitiationError(contribution: Contribution, reason: String): Contribution {
        if (contribution.status != PaymentStatus.INITIATED || reason.isBlank()) return contribution
        val updated = if (contribution.description.isBlank()) contribution.copy(description = "Initiation issue: $reason")
            else contribution.copy(description = "${contribution.description} - initiation issue: $reason")
        return contributionRepo.save(updated)
    }

    /**
     * Terminal transition used by BOTH the M-Pesa callback and finance confirmation.
     * Guarded: a retried callback or double confirmation can never move a contribution
     * out of a terminal state or double-count in the statement.
     */
    fun finalizePayment(contributionId: String, status: PaymentStatus, reference: String?, actorId: String? = null): Contribution {
        require(status in TERMINAL_STATUSES) { "finalizePayment requires a terminal status" }
        val contribution = contributionRepo.findById(contributionId)
            .orElseThrow { BusinessRuleException("Contribution not found") }
        if (contribution.status in TERMINAL_STATUSES) return contribution
        if (!reference.isNullOrBlank()) contribution.transactionRef = reference
        contribution.status = status
        val saved = contributionRepo.save(contribution)
        if (saved.status == PaymentStatus.COMPLETED) updateStatement(saved.userId)
        // AUDIT: terminal payment transitions (callback + finance confirmations) are the
        // financial control point - every completion is attributable and traceable.
        audit.record(
            actorId = actorId ?: "mpesa-callback",
            action = if (actorId == null) "GIVING_CALLBACK_FINALIZE" else "GIVING_CONFIRM",
            entityType = "contribution",
            entityId = saved.id,
            detail = "status=$status amount=${saved.amount} ${saved.currency} type=${saved.type}"
        )
        return saved
    }

    /** Finance/staff confirmation of a cash or unreceived-callback payment. */
    fun confirmPayment(contributionId: String, mpesaCode: String, actorId: String? = null): Contribution {
        val contribution = contributionRepo.findById(contributionId)
            .orElseThrow { BusinessRuleException("Contribution not found") }
        if (contribution.status == PaymentStatus.COMPLETED) {
            throw BusinessRuleException("This contribution has already been confirmed")
        }
        return finalizePayment(contributionId, PaymentStatus.COMPLETED, mpesaCode, actorId)
    }

    fun getUserContributions(userId: String) = contributionRepo.findByUserId(userId)
    fun getCongregationContributions(congregationId: String) = contributionRepo.findByCongregationId(congregationId)

    fun getStatement(userId: String, year: Int?): ContributionStatement {
        val y = year ?: LocalDateTime.now().year
        val statement = statementRepo.findByUserIdAndStatementYear(userId, y)
        if (statement != null) return statement
        return statementRepo.save(ContributionStatement(userId = userId, statementYear = y))
    }

    /** Recomputes the member's yearly statement from confirmed contributions. Shared by all completion paths. */
    fun updateStatement(userId: String) {
        val year = LocalDateTime.now().year
        val allContributions = contributionRepo.findByUserId(userId)
            .filter { it.status == PaymentStatus.COMPLETED && it.createdAt.year == year }
        val statement = statementRepo.findByUserIdAndStatementYear(userId, year)
            ?: ContributionStatement(userId = userId, statementYear = year)
        statement.totalAmount = allContributions.fold(java.math.BigDecimal.ZERO) { acc, c -> acc.add(c.amount) }
        statement.titheAmount = allContributions.filter { it.type == ContributionType.TITHE }.fold(java.math.BigDecimal.ZERO) { acc, c -> acc.add(c.amount) }
        statement.offeringAmount = allContributions.filter { it.type == ContributionType.OFFERING }.fold(java.math.BigDecimal.ZERO) { acc, c -> acc.add(c.amount) }
        statement.donationAmount = allContributions.filter { it.type == ContributionType.DONATION || it.type == ContributionType.PROJECT }.fold(java.math.BigDecimal.ZERO) { acc, c -> acc.add(c.amount) }
        statementRepo.save(statement)
    }
}
