package ke.pcea.connect

import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus

/**
 * Congregational architecture: one person, many combined responsibilities.
 *
 * A member of a congregation may simultaneously be an Elder, a committee
 * chairperson, a committee member, and a congregational executive member.
 * These tests verify that:
 *  - all responsibilities resolve together via /api/auth/me/responsibilities
 *  - committee leadership is scoped to THAT committee
 *  - offices (Elder, Pastor) are scoped to the person's OWN congregation
 *  - EXECUTIVE_MEMBER helps run their congregation's committees but holds
 *    no system-wide administrative power
 *  - a plain congregant has no administrative reach
 */
class CongregationalStructureIntegrationTest : AbstractIntegrationTest() {

    private fun ensureRoles(userId: String, vararg roles: String): String {
        val admin = admin()
        for (r in roles) post("/api/admin/users/$userId/roles", """{"role":"$r"}""", admin.token)
        return login(userRepo.findById(userId).orElseThrow().email, "StrongPass123!")
    }

    private fun createCongregation(name: String): String {
        val admin = admin()
        val region = post("/api/church/regions", """{"name":"$name Region"}""", admin.token)
        assertOk(region)
        val presbytery = post("/api/church/presbyteries",
            """{"name":"$name Presbytery","regionId":"${region.path("data").path("id").asText()}"}""", admin.token)
        assertOk(presbytery)
        val parish = post("/api/church/parishes",
            """{"name":"$name Parish","presbyteryId":"${presbytery.path("data").path("id").asText()}"}""", admin.token)
        assertOk(parish)
        val congregation = post("/api/church/congregations",
            """{"name":"$name","parishId":"${parish.path("data").path("id").asText()}"}""", admin.token)
        assertOk(congregation)
        return congregation.path("data").path("id").asText()
    }

    private fun joinCongregation(user: TestUser, congregationId: String) {
        val resp = putRaw("/api/members/me/congregation", """{"congregationId":"$congregationId"}""", user.token)
        check(resp.statusCode == HttpStatus.OK) { "join failed: ${resp.body}" }
    }

    private fun createMinistry(name: String, type: String, congregationId: String): String {
        val admin = admin()
        val resp = post("/api/ministries",
            """{"name":"$name","type":"$type","description":"$name of test","congregationId":"$congregationId"}""", admin.token)
        assertOk(resp)
        return resp.path("data").path("id").asText()
    }

    private fun addCommitteeMember(ministryId: String, userId: String, position: String) {
        val admin = admin()
        val resp = post("/api/ministries/$ministryId/members", """{"userId":"$userId","role":"$position"}""", admin.token)
        assertOk(resp)
    }

    private fun createEvent(token: String, ministryId: String): Int =
        postRaw("/api/ministries/$ministryId/events",
            """{"title":"Test Meeting","description":"n","startTime":"2026-12-01T14:00:00","location":"Hall"}""", token)
            .statusCode.value()

    private fun assertOk(resp: org.springframework.http.ResponseEntity<String>) {
        check(resp.statusCode == HttpStatus.OK) { "expected 200, got ${resp.statusCode}: ${resp.body}" }
    }

    @Test
    fun `multi-role member combines office committee and executive responsibilities`() {
        val cong = createCongregation("Kikuyu Township Multi Role")
        val member = registerUser(emailPrefix = "multirole")
        joinCongregation(member, cong)
        val token = ensureRoles(member.id, "ELDER", "EXECUTIVE_MEMBER")

        val development = createMinistry("Development Committee MR", "DEVELOPMENT_COMMITTEE", cong)
        val jprc = createMinistry("JPRC Committee MR", "JPRC_COMMITTEE", cong)
        addCommitteeMember(development, member.id, "LEADER")   // chairperson
        addCommitteeMember(jprc, member.id, "MEMBER")          // ordinary committee member

        val resp = get("/api/auth/me/responsibilities", token)
        val offices = resp.path("data").path("offices").map { it.asText() }
        assertTrue(offices.containsAll(listOf("MEMBER", "ELDER", "EXECUTIVE_MEMBER")), "offices: $offices")

        val responsibilities = resp.path("data").path("responsibilities")
        val dev = responsibilities.firstOrNull { it.path("name").asText() == "Development Committee MR" }
        assertTrue(dev != null && dev.path("position").asText() == "Chairperson", "dev responsibility: $dev")
        val jprcResp = responsibilities.firstOrNull { it.path("name").asText() == "JPRC Committee MR" }
        assertTrue(jprcResp != null && jprcResp.path("position").asText() == "Member", "jprc responsibility: $jprcResp")
    }

    @Test
    fun `committee chairperson manages own committee but not others`() {
        val cong = createCongregation("Chair Scope")
        val chair = registerUser(emailPrefix = "chair")
        joinCongregation(chair, cong)
        ensureRoles(chair.id) // plain MEMBER + committee leadership only

        val development = createMinistry("Development Committee CS", "DEVELOPMENT_COMMITTEE", cong)
        val jprc = createMinistry("JPRC Committee CS", "JPRC_COMMITTEE", cong)
        addCommitteeMember(development, chair.id, "LEADER")

        // Chair runs their own committee
        check(createEvent(chair.token, development) == 200) { "chair could not manage own committee" }
        // …but not a committee they do not lead
        check(createEvent(chair.token, jprc) == 403) { "chair managed a committee they do not lead" }
        // …and cannot create ministries (office-level action)
        val createMinistryStatus = postRaw("/api/ministries",
            """{"name":"Rogue Committee","congregationId":"$cong"}""", chair.token).statusCode.value()
        check(createMinistryStatus == 403) { "chair created a ministry: $createMinistryStatus" }
    }

    @Test
    fun `elder office is scoped to own congregation`() {
        val congA = createCongregation("Elder Home")
        val congB = createCongregation("Elder Other")
        val elder = registerUser(emailPrefix = "elderA")
        joinCongregation(elder, congA)
        val token = ensureRoles(elder.id, "ELDER")

        val ministryA = createMinistry("Home Committee", "FINANCE_COMMITTEE", congA)
        val ministryB = createMinistry("Other Committee", "FINANCE_COMMITTEE", congB)

        // Elder manages their own congregation's committee…
        check(createEvent(token, ministryA) == 200) { "elder failed in own congregation" }
        // …but has NO power over another congregation's committee.
        check(createEvent(token, ministryB) == 403) { "elder crossed congregation boundary" }
    }

    @Test
    fun `reverend office is congregation-scoped and not a system administrator`() {
        val cong = createCongregation("Rev Scope")
        val reverend = registerUser(emailPrefix = "rev")
        joinCongregation(reverend, cong)
        val token = ensureRoles(reverend.id, "PASTOR")
        val congB = createCongregation("Rev Other")
        val ministryB = createMinistry("Other Rev Committee", "DEVELOPMENT_COMMITTEE", congB)

        val ministry = createMinistry("Rev Home Committee", "MEDIA_COMMITTEE", cong)
        check(createEvent(token, ministry) == 200) { "reverend failed in own congregation" }
        check(createEvent(token, ministryB) == 403) { "reverend crossed congregation boundary" }

        // Role assignment stays SUPER_ADMIN-only — a reverend is not a system administrator.
        val target = registerUser(emailPrefix = "roletarget")
        val grant = postRaw("/api/admin/users/${target.id}/roles", """{"role":"ELDER"}""", token)
        check(grant.statusCode == HttpStatus.FORBIDDEN) { "reverend granted roles: ${grant.statusCode}" }
    }

    @Test
    fun `executive member helps run own congregation committees without system power`() {
        val cong = createCongregation("Exec Scope")
        val exec = registerUser(emailPrefix = "exec")
        joinCongregation(exec, cong)
        val token = ensureRoles(exec.id, "EXECUTIVE_MEMBER")
        val congB = createCongregation("Exec Other")
        val ministryB = createMinistry("Other Exec Committee", "DEVELOPMENT_COMMITTEE", congB)

        val ministry = createMinistry("Home Committee Exec", "JPRC_COMMITTEE", cong)
        // Executive may run their own congregation's committees…
        check(createEvent(token, ministry) == 200) { "executive failed in own congregation" }
        // …but not another congregation's…
        check(createEvent(token, ministryB) == 403) { "executive crossed congregation boundary" }
        // …and holds no office-level powers (ministry creation is ELDER+).
        val status = postRaw("/api/ministries", """{"name":"Nope","congregationId":"$cong"}""", token).statusCode.value()
        check(status == 403) { "executive created a ministry: $status" }
    }

    @Test
    fun `plain congregant has no administrative reach`() {
        val cong = createCongregation("Plain Member Scope")
        val plain = registerUser(emailPrefix = "plain")
        joinCongregation(plain, cong)
        val ministry = createMinistry("Committee PM", "DEVELOPMENT_COMMITTEE", cong)

        check(createEvent(plain.token, ministry) == 403) { "plain member created a meeting" }

        // Member responsibilities list shows only the congregant office.
        val resp = get("/api/auth/me/responsibilities", plain.token)
        val offices = resp.path("data").path("offices").map { it.asText() }
        assertTrue(offices == listOf("MEMBER"), "plain member offices: $offices")
    }
}
