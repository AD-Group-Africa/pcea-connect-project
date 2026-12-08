package ke.pcea.connect

import ke.pcea.connect.modules.church.application.ChurchStructureService
import ke.pcea.connect.modules.church.domain.Congregation
import ke.pcea.connect.modules.church.domain.Parish
import ke.pcea.connect.modules.church.domain.Presbytery
import ke.pcea.connect.modules.church.domain.Region
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus

/**
 * Multi-tenancy integration tests - the security boundary of the platform.
 *
 * Covers:
 *  - congregation self-join (the membership primitive)
 *  - event RBAC: member 403 / staff+admin success
 *  - event congregation ownership (server-derived, never client-supplied)
 *  - feed tenant isolation: content cannot be injected into another church
 *  - feed moderation: report / author delete / non-author delete denied / staff hide
 *  - congregation-ops tenant + staff guards
 */
class MultiTenancyIntegrationTest : AbstractIntegrationTest() {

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

    @Test
    fun `member can join a congregation and appears in its context`() {
        admin()
        val member = registerUser()
        val congregationId = createCongregation("Join Test " + System.nanoTime())
        val join = putRaw("/api/members/me/congregation", """{"congregationId":"$congregationId"}""", member.token)
        check(join.statusCode == HttpStatus.OK) { "join failed: ${join.body}" }
        check(join.body?.contains(congregationId) == true) { "join response missing congregation: ${join.body}" }
    }

    @Test
    fun `member cannot join a second congregation`() {
        admin()
        val member = registerUser()
        val c1 = createCongregation("First " + System.nanoTime())
        val c2 = createCongregation("Second " + System.nanoTime())
        putRaw("/api/members/me/congregation", """{"congregationId":"$c1"}""", member.token)
        val second = putRaw("/api/members/me/congregation", """{"congregationId":"$c2"}""", member.token)
        check(second.statusCode == HttpStatus.BAD_REQUEST) { "expected 400, got ${second.statusCode}" }
    }

    @Test
    fun `member POST event is forbidden - staff and admin succeed`() {
        admin()
        val staffMember = registerUser()
        val staffToken = ensureRoles(staffMember.id, "ELDER")
        val congregationId = createCongregation("Event RBAC " + System.nanoTime())
        putRaw("/api/members/me/congregation", """{"congregationId":"$congregationId"}""", staffToken)

        val plainMember = registerUser()
        putRaw("/api/members/me/congregation", """{"congregationId":"$congregationId"}""", plainMember.token)

        val body = """{"title":"Kesha","description":"night","type":"FELLOWSHIP","location":"Sanctuary",
            "startTime":"2026-12-01T18:00:00","requiresRegistration":false}"""

        // MEMBER → 403 (role gate)
        val memberAttempt = postRaw("/api/events", body, plainMember.token)
        assertForbidden(memberAttempt)

        // STAFF (ELDER) → success
        val staffAttempt = postRaw("/api/events", body, staffToken)
        check(staffAttempt.statusCode == HttpStatus.OK) { "staff create failed: ${staffAttempt.body}" }

        // ADMIN (SUPER_ADMIN) → success (after joining a congregation, as the
        // server derives ownership from the principal's own congregation)
        val adminUser = admin()
        putRaw("/api/members/me/congregation", """{"congregationId":"$congregationId"}""", adminUser.token)
        val adminAttempt = postRaw("/api/events", body, adminUser.token)
        check(adminAttempt.statusCode == HttpStatus.OK) { "admin create failed: ${adminAttempt.body}" }
    }

    @Test
    fun `event congregation is server-derived - client cannot inject a foreign congregation`() {
        admin()
        val staffMember = registerUser()
        val staffToken = ensureRoles(staffMember.id, "CLERK")
        val own = createCongregation("EvTenA " + System.nanoTime())
        val other = createCongregation("EvTenB " + System.nanoTime())
        putRaw("/api/members/me/congregation", """{"congregationId":"$own"}""", staffToken)

        val create = post("/api/events", """{"title":"Owned Event","description":"","type":"OTHER",
            "location":"x","startTime":"2026-12-02T10:00:00"}""", staffToken)
        assertOk(create)
        val eventId = create.path("data").path("id").asText()

        // Cross-church publish attempt: staff of church A cannot publish an event owned by church B.
        // The organizer of THIS event is in `own`; a clerk of `other` must be denied.
        val otherClerk = registerUser()
        val otherToken = ensureRoles(otherClerk.id, "CLERK")
        putRaw("/api/members/me/congregation", """{"congregationId":"$other"}""", otherToken)
        val crossPublish = putRaw("/api/events/$eventId/publish", "{}", otherToken)
        assertForbidden(crossPublish)

        // The owning clerk CAN publish.
        val ownPublish = putRaw("/api/events/$eventId/publish", "{}", staffToken)
        check(ownPublish.statusCode == HttpStatus.OK) { "own publish failed: ${ownPublish.body}" }
    }

    @Test
    fun `feed tenant isolation - posts land in the author's church and reads are scoped`() {
        admin()
        val authorA = registerUser()
        val tokenA = ensureRoles(authorA.id, "ELDER")
        val churchA = createCongregation("FeedA " + System.nanoTime())
        putRaw("/api/members/me/congregation", """{"congregationId":"$churchA"}""", tokenA)

        val authorB = registerUser()
        val churchB = createCongregation("FeedB " + System.nanoTime())
        putRaw("/api/members/me/congregation", """{"congregationId":"$churchB"}""", authorB.token)

        // authorB tries to post INTO churchA by supplying its congregationId - ignored by the server.
        val injected = post("/api/feed",
            """{"content":"injected?","type":"TEXT","mediaUrl":"","congregationId":"$churchA"}""", authorB.token)
        assertOk(injected)
        check(injected.path("data").path("congregationId").asText() == churchB) {
            "post landed in wrong congregation: ${injected.path("data").path("congregationId").asText()}"
        }

        // authorA's feed must NOT contain church B's post.
        val feedA = get("/api/feed", tokenA)
        assertOk(feedA)
        check(feedA.path("data").toList().none { it.path("content").asText() == "injected?" }) { "cross-tenant leak: $feedA" }
        // authorB's feed DOES contain it.
        val feedB = get("/api/feed", authorB.token)
        check(feedB.path("data").toList().any { it.path("content").asText() == "injected?" }) { "own post missing: $feedB" }
    }

    @Test
    fun `feed moderation - report, author delete, non-author delete denied, staff hide and restore`() {
        admin()
        val author = registerUser()
        val church = createCongregation("Mod " + System.nanoTime())
        putRaw("/api/members/me/congregation", """{"congregationId":"$church"}""", author.token)

        val post = post("/api/feed", """{"content":"be kind","type":"TEXT"}""", author.token)
        assertOk(post)
        val postId = post.path("data").path("id").asText()

        val reporter = registerUser()
        putRaw("/api/members/me/congregation", """{"congregationId":"$church"}""", reporter.token)

        // Report (same congregation) → becomes REPORTED
        val report = post("/api/feed/$postId/report", """{"reason":"spam"}""", reporter.token)
        assertOk(report)
        val dupReport = postRaw("/api/feed/$postId/report", """{"reason":"again"}""", reporter.token)
        check(dupReport.statusCode == HttpStatus.BAD_REQUEST) { "duplicate report accepted" }

        // Non-author delete denied
        val stranger = registerUser()
        putRaw("/api/members/me/congregation", """{"congregationId":"$church"}""", stranger.token)
        val strangerDelete = delete("/api/feed/$postId", stranger.token)
        assertForbidden(strangerDelete)

        // Author delete allowed → soft-deleted
        val authorDelete = delete("/api/feed/$postId", author.token)
        check(authorDelete.statusCode == HttpStatus.OK) { "author delete failed: ${authorDelete.body}" }

        // Second post: staff of the same congregation can HIDE then restore (ACTIVE).
        val post2 = post("/api/feed", """{"content":"staff case","type":"TEXT"}""", author.token)
        val postId2 = post2.path("data").path("id").asText()
        val staff = registerUser()
        val staffToken = ensureRoles(staff.id, "ELDER")
        putRaw("/api/members/me/congregation", """{"congregationId":"$church"}""", staffToken)
        val hide = post("/api/feed/$postId2/moderate?target=HIDDEN", """{}""", staffToken)
        assertOk(hide)
        val restore = post("/api/feed/$postId2/moderate?target=ACTIVE", """{}""", staffToken)
        assertOk(restore)

        // Staff of ANOTHER congregation cannot moderate it.
        val outsider = registerUser()
        val outsiderToken = ensureRoles(outsider.id, "ELDER")
        val otherChurch = createCongregation("ModOther " + System.nanoTime())
        putRaw("/api/members/me/congregation", """{"congregationId":"$otherChurch"}""", outsiderToken)
        val crossHide = postRaw("/api/feed/$postId2/moderate?target=HIDDEN", """{}""", outsiderToken)
        assertForbidden(crossHide)
    }

    @Test
    fun `congregation ops - member denied mutations, cross-tenant reads denied, staff allowed`() {
        admin()
        val clerk = registerUser()
        val clerkToken = ensureRoles(clerk.id, "CLERK")
        val church = createCongregation("Ops " + System.nanoTime())
        putRaw("/api/members/me/congregation", """{"congregationId":"$church"}""", clerkToken)

        val member = registerUser()
        putRaw("/api/members/me/congregation", """{"congregationId":"$church"}""", member.token)

        // MEMBER → create small group → 403 (role gate)
        val memberCreate = postRaw("/api/congregation-ops/small-groups",
            """{"name":"Should Fail","description":"","congregationId":"$church"}""", member.token)
        assertForbidden(memberCreate)

        // STAFF of this church → success
        val staffCreate = post("/api/congregation-ops/small-groups",
            """{"name":"Thursday Fellowship","description":"","congregationId":"$church","leaderId":"${clerk.id}"}""", clerkToken)
        assertOk(staffCreate)

        // Member of another church → read denied
        val outsider = registerUser()
        val other = createCongregation("OpsOther " + System.nanoTime())
        putRaw("/api/members/me/congregation", """{"congregationId":"$other"}""", outsider.token)
        val crossRead = getRaw("/api/congregation-ops/small-groups/$church", outsider.token)
        assertForbidden(crossRead)

        // Same-church member CAN read groups (legitimate member read).
        val memberRead = getRaw("/api/congregation-ops/small-groups/$church", member.token)
        check(memberRead.statusCode == HttpStatus.OK) { "member read denied: ${memberRead.statusCode}" }

        // Visitor rosters are staff-only (personal contact data).
        val memberVisitorRead = getRaw("/api/congregation-ops/visitors/$church", member.token)
        assertForbidden(memberVisitorRead)
        val staffVisitorRead = getRaw("/api/congregation-ops/visitors/$church", clerkToken)
        check(staffVisitorRead.statusCode == HttpStatus.OK) { "staff visitor read denied: ${staffVisitorRead.statusCode}" }
    }
}
