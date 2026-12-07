package ke.pcea.connect

import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus

/**
 * Payment lifecycle regression: the full INITIATED → PENDING → terminal state machine
 * introduced for honest M-Pesa reporting. Verifies Safaricom result-code mapping,
 * terminal-state idempotency, and that non-zero callbacks never double-count.
 */
class PaymentLifecycleIntegrationTest : AbstractIntegrationTest() {

    @Test
    fun `cancel callback marks contribution cancelled and statement unchanged`() {
        val member = registerUser()

        val give = post("/api/giving/contribute",
            """{"type":"TITHE","amount":1500,"method":"MPESA","phoneNumber":"254712345678","description":"tithe","congregationId":""}""",
            member.token)
        assertOk(give)
        val id = give.path("data").path("id").asText()

        // User cancels the prompt (Safaricom ResultCode 1032)
        val cancel = postRaw("/api/giving/mpesa-callback/unit-test-callback-secret",
            """{"Body":{"stkCallback":{"ResultCode":1032,"ResultDesc":"Request cancelled by user","CheckoutRequestID":"$id"}}}""", null)
        check(cancel.statusCode == HttpStatus.OK) { "Expected 200, got ${cancel.statusCode}" }

        val after = get("/api/giving/contributions/${member.id}", member.token)
        assertOk(after)
        check(after.path("data").get(0).path("status").asText() == "CANCELLED") {
            "Expected CANCELLED, got ${after.path("data")}"
        }

        // Statement must NOT count a cancelled gift
        val statement = get("/api/giving/statement/${member.id}", member.token)
        assertOk(statement)
        check(statement.path("data").path("totalAmount").asDouble() == 0.0) {
            "Cancelled gift counted in statement: ${statement.path("data")}"
        }
    }

    @Test
    fun `expiry callback marks contribution expired`() {
        val member = registerUser()

        val give = post("/api/giving/contribute",
            """{"type":"OFFERING","amount":300,"method":"MPESA","phoneNumber":"254712345678","description":"offering","congregationId":""}""",
            member.token)
        assertOk(give)
        val id = give.path("data").path("id").asText()

        // Prompt timeout (Safaricom ResultCode 1037)
        val expire = postRaw("/api/giving/mpesa-callback/unit-test-callback-secret",
            """{"Body":{"stkCallback":{"ResultCode":1037,"ResultDesc":"DS timeout user cannot be reached","CheckoutRequestID":"$id"}}}""", null)
        check(expire.statusCode == HttpStatus.OK) { "Expected 200, got ${expire.statusCode}" }

        val after = get("/api/giving/contributions/${member.id}", member.token)
        check(after.path("data").get(0).path("status").asText() == "EXPIRED") {
            "Expected EXPIRED, got ${after.path("data")}"
        }
    }

    @Test
    fun `terminal states are final - cancel after completion is a no-op`() {
        val member = registerUser()

        val give = post("/api/giving/contribute",
            """{"type":"DONATION","amount":700,"method":"MPESA","phoneNumber":"254712345678","description":"donation","congregationId":""}""",
            member.token)
        assertOk(give)
        val id = give.path("data").path("id").asText()

        // Complete first
        postRaw("/api/giving/mpesa-callback/unit-test-callback-secret",
            """{"Body":{"stkCallback":{"ResultCode":0,"CheckoutRequestID":"$id"}}}""", null)

        // A late cancel/retry callback must NOT resurrect or change the completed gift
        val late = postRaw("/api/giving/mpesa-callback/unit-test-callback-secret",
            """{"Body":{"stkCallback":{"ResultCode":1032,"ResultDesc":"duplicate retry","CheckoutRequestID":"$id"}}}""", null)
        check(late.statusCode == HttpStatus.OK)

        val after = get("/api/giving/contributions/${member.id}", member.token)
        check(after.path("data").get(0).path("status").asText() == "COMPLETED") {
            "Terminal state not respected: ${after.path("data")}"
        }

        // Statement counted exactly once
        val statement = get("/api/giving/statement/${member.id}", member.token)
        check(statement.path("data").path("totalAmount").asDouble() == 700.0) {
            "Statement amount wrong: ${statement.path("data")}"
        }
    }

    @Test
    fun `cash contribution stays initiated until finance confirms`() {
        val member = registerUser()
        val admin = admin()

        val give = post("/api/giving/contribute",
            """{"type":"OFFERING","amount":450,"method":"CASH","phoneNumber":"","description":"Sunday cash","congregationId":""}""",
            member.token)
        assertOk(give)
        val id = give.path("data").path("id").asText()

        // Cash gifts begin INITIATED (nothing to await)
        check(give.path("data").path("status").asText() == "INITIATED") { "Expected INITIATED, got ${give.path("data")}" }

        val confirm = post("/api/giving/confirm-payment", """{"contributionId":"$id","mpesaCode":"CASH-ENVELOPE-12"}""", admin.token)
        assertOk(confirm)
        check(confirm.path("data").path("status").asText() == "COMPLETED")
    }
}
