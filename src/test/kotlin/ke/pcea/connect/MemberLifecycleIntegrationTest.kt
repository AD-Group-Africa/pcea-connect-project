package ke.pcea.connect

import ke.pcea.connect.modules.identity.domain.AccountType
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus

/**
 * Re-engineered member-facing flows:
 *  - ministry join requests (member request -> leader approval -> membership)
 *  - guardian-managed child accounts (create -> blocked sign-in -> approve -> sign-in)
 *  - communion participation (pastoral recording, member self-read, tenant isolation)
 *  - media RBAC (MEDIA_TEAM may manage playlists; ordinary members may not)
 */
class MemberLifecycleIntegrationTest : AbstractIntegrationTest() {

    private fun ensureRoles(userId: String, vararg roles: String): String {
        val admin = admin()
        for (r in roles) post("/api/admin/users/$userId/roles", """{"role":"$r"}""", admin.token)
        return login(userRepo.findById(userId).orElseThrow().email, "StrongPass123!")
    }

    /** Creates a fresh congregation (unique name) and returns its id. */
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
        val join = putRaw("/api/members/me/congregation", """{"congregationId":"$congregationId"}""", user.token)
        check(join.statusCode == HttpStatus.OK) { "join failed: ${join.body}" }
    }

    /** Creates a ministry in the given congregation via an ELDER. */
    private fun createMinistry(name: String, congregationId: String): String {
        val elder = registerUser(emailPrefix = "elder")
        val elderToken = ensureRoles(elder.id, "ELDER")
        joinCongregation(elder, congregationId)
        val resp = post("/api/ministries",
            """{"name":"$name","type":"YOUTH_FELLOWSHIP","description":"Test ministry","congregationId":"$congregationId"}""",
            elderToken)
        assertOk(resp)
        return resp.path("data").path("id").asText()
    }

    // ── Ministry join requests ─────────────────────────────────────────────

    @Test
    fun `member requests to join ministry - leader approves - membership created`() {
        admin()
        val congregationId = createCongregation("JoinFlow " + System.nanoTime())
        val ministryId = createMinistry("Youth Fellowship ${System.nanoTime()}", congregationId)

        val member = registerUser()
        joinCongregation(member, congregationId)

        // Member requests to join
        val request = post("/api/ministries/$ministryId/join-requests",
            """{"message":"I would like to join"}""", member.token)
        assertOk(request)
        val requestId = request.path("data").path("id").asText()
        check(request.path("data").path("status").asText() == "PENDING") { "expected PENDING: $request" }

        // Visible in the member's own request list
        val mine = get("/api/ministries/me/requests", member.token)
        assertOk(mine)
        check(mine.path("data").size() == 1) { "expected 1 request: $mine" }

        // A ministry leader approves
        val leader = registerUser()
        joinCongregation(leader, congregationId)
        val adminUser = admin()
        post("/api/ministries/$ministryId/members", """{"userId":"${leader.id}","role":"LEADER"}""",
            login(userRepo.findById(adminUser.id).orElseThrow().email, adminUser.password))

        val approveRaw = postRaw("/api/ministries/join-requests/$requestId/approve", "", leader.token)
        check(approveRaw.statusCode == HttpStatus.OK) { "approve failed: ${approveRaw.body}" }

        // The requester is now a MEMBER of the ministry
        val members = get("/api/ministries/$ministryId/members", member.token)
        val userIds = members.path("data").map { it.path("userId").asText() }
        check(member.id in userIds) { "approving should create membership: $members" }
        // My-ministries now contains it, and requesting again fails
        val myMinistries = get("/api/ministries/me", member.token)
        check(myMinistries.path("data").size() == 1) { "expected 1 ministry: $myMinistries" }
        val duplicate = postRaw("/api/ministries/$ministryId/join-requests", "{}", member.token)
        check(duplicate.statusCode == HttpStatus.BAD_REQUEST) { "expected 400, got ${duplicate.statusCode}" }
    }

    @Test
    fun `ordinary member cannot decide join requests - leader of other ministry denied`() {
        admin()
        val congregationId = createCongregation("JoinAuth " + System.nanoTime())
        val ministryId = createMinistry("Choir ${System.nanoTime()}", congregationId)

        val member = registerUser()
        joinCongregation(member, congregationId)
        val request = post("/api/ministries/$ministryId/join-requests", "{}", member.token)
        assertOk(request)
        val requestId = request.path("data").path("id").asText()

        // Same-congregation non-leader cannot list or decide
        val outsider = registerUser()
        joinCongregation(outsider, congregationId)
        val list = getRaw("/api/ministries/$ministryId/join-requests", outsider.token)
        check(list.statusCode == HttpStatus.FORBIDDEN) { "expected 403 list, got ${list.statusCode}" }
        val decide = postRaw("/api/ministries/join-requests/$requestId/approve", "", outsider.token)
        check(decide.statusCode == HttpStatus.FORBIDDEN) { "expected 403 decide, got ${decide.statusCode}" }

        // A leader of a DIFFERENT congregation's ministry cannot decide either
        val otherCongregation = createCongregation("Other " + System.nanoTime())
        val otherMinistryId = createMinistry("Other Choir ${System.nanoTime()}", otherCongregation)
        val otherLeader = registerUser()
        joinCongregation(otherLeader, otherCongregation)
        post("/api/ministries/$otherMinistryId/members", """{"userId":"${otherLeader.id}","role":"LEADER"}""", admin().token)
        val cross = postRaw("/api/ministries/join-requests/$requestId/approve", "", otherLeader.token)
        check(cross.statusCode == HttpStatus.FORBIDDEN) { "expected 403 cross-ministry decide, got ${cross.statusCode}" }
    }

    @Test
    fun `member cannot request to join a ministry in another congregation`() {
        admin()
        val c1 = createCongregation("Home " + System.nanoTime())
        val c2 = createCongregation("Away " + System.nanoTime())
        val awayMinistryId = createMinistry("Away Ministry ${System.nanoTime()}", c2)

        val member = registerUser()
        joinCongregation(member, c1)
        val resp = postRaw("/api/ministries/$awayMinistryId/join-requests", "{}", member.token)
        check(resp.statusCode == HttpStatus.FORBIDDEN) { "expected 403, got ${resp.statusCode}: ${resp.body}" }
    }

    // ── Guardian-managed child accounts ────────────────────────────────────

    @Test
    fun `child account - blocked sign-in until guardian approves`() {
        admin()
        val guardian = registerUser(emailPrefix = "guardian")
        val childEmail = "child${System.nanoTime()}@test.pcea"

        val created = post("/api/auth/children",
            """{"email":"$childEmail","password":"ChildPass123!","fullName":"Little One"}""", guardian.token)
        assertOk(created)
        val childId = created.path("data").path("id").asText()
        check(created.path("data").path("approved").asBoolean() == false) { "child must start unapproved" }

        // Child exists with CHILD type, MEMBER role, linked to the guardian
        val child = userRepo.findById(childId).orElseThrow()
        check(child.accountType == AccountType.CHILD)
        check(child.guardianId == guardian.id)
        check(child.roles == setOf("MEMBER"))

        // Sign-in blocked before approval
        val blocked = postRaw("/api/auth/login", """{"email":"$childEmail","password":"ChildPass123!"}""", null)
        check(blocked.statusCode == HttpStatus.BAD_REQUEST) { "expected 400, got ${blocked.statusCode}: ${blocked.body}" }
        check(blocked.body?.contains("guardian approval") == true) { "expected approval message: ${blocked.body}" }

        // Guardian lists and approves
        val list = get("/api/auth/children", guardian.token)
        assertOk(list)
        check(list.path("data").size() == 1)

        val approve = post("/api/auth/children/$childId/approve", "", guardian.token)
        assertOk(approve)

        // Now the child can sign in
        val token = login(childEmail, "ChildPass123!")
        check(token.isNotBlank()) { "child should sign in after approval" }

        // Another guardian cannot approve someone else's child
        val other = registerUser(emailPrefix = "other-guardian")
        val secondChild = post("/api/auth/children",
            """{"email":"child2${System.nanoTime()}@test.pcea","password":"ChildPass123!","fullName":"Other Kid"}""", other.token)
        assertOk(secondChild)
        val hijack = postRaw("/api/auth/children/$childId/approve", "", other.token)
        check(hijack.statusCode == HttpStatus.FORBIDDEN) { "expected 403 for foreign child, got ${hijack.statusCode}" }
    }

    // ── Communion participation ────────────────────────────────────────────

    @Test
    fun `communion - pastoral records, member self-read, cross-tenant denied`() {
        admin()
        val congregationId = createCongregation("Communion " + System.nanoTime())
        val elder = registerUser(emailPrefix = "elder")
        val elderToken = ensureRoles(elder.id, "ELDER")
        joinCongregation(elder, congregationId)

        val member = registerUser()
        joinCongregation(member, congregationId)

        // Ordinary member cannot record
        val denied = postRaw("/api/communion/records",
            """{"userId":"${member.id}","serviceDate":"2026-09-06"}""", member.token)
        check(denied.statusCode == HttpStatus.FORBIDDEN) { "expected 403, got ${denied.statusCode}" }

        // Elder records for their congregation member
        val recorded = post("/api/communion/records",
            """{"userId":"${member.id}","serviceDate":"2026-09-06","note":"Sunday service"}""", elderToken)
        assertOk(recorded)

        // Member reads their own record
        val mine = get("/api/communion/me", member.token)
        assertOk(mine)
        check(mine.path("data").size() == 1) { "expected own record: $mine" }

        // Ordinary member cannot read the congregation list
        val list = getRaw("/api/communion/records", member.token)
        check(list.statusCode == HttpStatus.FORBIDDEN) { "expected 403, got ${list.statusCode}" }

        // A pastoral user from another congregation cannot read this congregation's records
        val otherElder = registerUser(emailPrefix = "elder")
        val otherToken = ensureRoles(otherElder.id, "ELDER")
        joinCongregation(otherElder, createCongregation("Communion Other " + System.nanoTime()))
        val cross = getRaw("/api/communion/records", otherToken)
        check(cross.statusCode == HttpStatus.OK) { "pastoral read should succeed: ${cross.statusCode}" }
        check(!cross.body.isNullOrBlank() && !cross.body!!.contains(member.id)) {
            "cross-tenant read leaked member data: ${cross.body}"
        }
    }

    // ── Media RBAC ─────────────────────────────────────────────────────────

    @Test
    fun `media - member cannot create playlist, MEDIA_TEAM can`() {
        admin()
        val member = registerUser()

        val denied = postRaw("/api/media/playlists", """{"name":"Sneaky"}""", member.token)
        check(denied.statusCode == HttpStatus.FORBIDDEN) { "expected 403, got ${denied.statusCode}" }

        val mediaUser = registerUser(emailPrefix = "media")
        val mediaToken = ensureRoles(mediaUser.id, "MEDIA_TEAM")
        val created = post("/api/media/playlists", """{"name":"Sunday Services"}""", mediaToken)
        assertOk(created)
        val playlistId = created.path("data").path("id").asText()

        // A recording belongs to a church, so the media team member joins one first.
        val body = """{"title":"Hope","description":"","preacher":"Rev. Maina","type":"YOUTUBE","videoUrl":"https://youtube.com/watch?v=x"}"""
        val noChurch = postRaw("/api/media/sermons", body, mediaToken)
        check(noChurch.statusCode == HttpStatus.BAD_REQUEST) { "recording without a church should be refused, got ${noChurch.statusCode}" }
        joinCongregation(mediaUser.copy(token = mediaToken), createCongregation("Media Church ${System.nanoTime()}"))

        // MEDIA_TEAM can also create sermons (media capability, not just staff)
        val sermon = postRaw("/api/media/sermons",
            """{"title":"Hope","description":"","preacher":"Rev. Maina","type":"YOUTUBE","videoUrl":"https://youtube.com/watch?v=x"}""",
            mediaToken)
        check(sermon.statusCode == HttpStatus.OK) { "MEDIA_TEAM sermon create failed: ${sermon.body}" }
    }
}
