package ke.pcea.connect

import com.fasterxml.jackson.databind.JsonNode
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus

/**
 * A member only sees their own church's content, plus national notices and
 * public information. Also covers the Phase 2 endpoints.
 *
 * Each test builds two fresh congregations (A and B), so tests never depend on
 * each other or on execution order.
 */
class ChurchScopingIntegrationTest : AbstractIntegrationTest() {

    private val pw = "StrongPass123!"

    private fun withRoles(userId: String, vararg roles: String): String {
        val admin = admin()
        for (r in roles) post("/api/admin/users/$userId/roles", """{"role":"$r"}""", admin.token)
        return login(userRepo.findById(userId).orElseThrow().email, pw)
    }

    private fun createCongregation(name: String): String {
        val admin = admin()
        val region = post("/api/church/regions", """{"name":"$name Region"}""", admin.token).also(::assertOk)
        val presbytery = post("/api/church/presbyteries",
            """{"name":"$name Presbytery","regionId":"${region.path("data").path("id").asText()}"}""", admin.token).also(::assertOk)
        val parish = post("/api/church/parishes",
            """{"name":"$name Parish","presbyteryId":"${presbytery.path("data").path("id").asText()}"}""", admin.token).also(::assertOk)
        val congregation = post("/api/church/congregations",
            """{"name":"$name","parishId":"${parish.path("data").path("id").asText()}"}""", admin.token).also(::assertOk)
        return congregation.path("data").path("id").asText()
    }

    private fun join(token: String, congregationId: String) {
        val r = putRaw("/api/members/me/congregation", """{"congregationId":"$congregationId"}""", token)
        check(r.statusCode == HttpStatus.OK) { "join failed: ${r.body}" }
    }

    /** A congregation with one staff member (PASTOR + MEDIA_TEAM) and one plain member. */
    private inner class Church(label: String) {
        val id = createCongregation("$label ${System.nanoTime()}")
        val staff: TestUser
        val member: TestUser
        init {
            val s = registerUser()
            join(s.token, id)
            staff = s.copy(token = withRoles(s.id, "PASTOR", "MEDIA_TEAM"))
            member = registerUser().also { join(it.token, id) }
        }
    }

    private fun titles(node: JsonNode, field: String = "title") = node.path("data").map { it.path(field).asText() }
    private fun unique(prefix: String) = "$prefix ${System.nanoTime()}"

    // ── Announcements ────────────────────────────────────────────────

    @Test
    fun `announcements stay inside their church and national notices reach everyone`() {
        val a = Church("Ann A"); val b = Church("Ann B")
        val fromB = unique("B notice")
        // Even with the ALL scope, a pastor's announcement belongs to their own church.
        assertOk(post("/api/communication/announcements",
            """{"title":"$fromB","content":"x","senderId":"","targetScope":"ALL"}""", b.staff.token))
        val national = unique("National notice")
        assertOk(post("/api/communication/announcements",
            """{"title":"$national","content":"x","senderId":"","targetScope":"ALL"}""", admin().token))

        val seenByA = titles(get("/api/communication/announcements", a.member.token))
        check(fromB !in seenByA) { "church A saw church B's announcement" }
        check(national in seenByA) { "national notice missing for church A" }

        val seenByB = titles(get("/api/communication/announcements", b.member.token))
        check(fromB in seenByB && national in seenByB) { "church B is missing its own or the national notice: $seenByB" }

        val noChurch = registerUser()
        val seenWithoutChurch = titles(get("/api/communication/announcements", noChurch.token))
        check(fromB !in seenWithoutChurch && national in seenWithoutChurch) { "member without a church saw: $seenWithoutChurch" }
    }

    // ── Prayer feed ──────────────────────────────────────────────────

    @Test
    fun `prayer requests stay inside their church and anonymous posters stay hidden`() {
        val a = Church("Prayer A"); val b = Church("Prayer B")
        val text = unique("Please pray")
        val posted = post("/api/communication/prayer", """{"userId":"","request":"$text","isAnonymous":true}""", b.member.token)
        assertOk(posted)
        val prayerId = posted.path("data").path("id").asText()

        check(text !in titles(get("/api/communication/prayer", a.member.token), "request")) { "church A saw church B's prayer" }
        assertForbidden(postRaw("/api/communication/prayer/$prayerId/pray", "", a.member.token))

        val asSeenByStaff = get("/api/communication/prayer", b.staff.token).path("data").first { it.path("request").asText() == text }
        check(asSeenByStaff.path("userId").asText().isEmpty()) { "anonymous poster revealed: $asSeenByStaff" }

        val asSeenByPoster = get("/api/communication/prayer", b.member.token).path("data").first { it.path("request").asText() == text }
        check(asSeenByPoster.path("userId").asText() == b.member.id) { "poster should still see their own request as theirs" }
    }

    // ── Ministries ───────────────────────────────────────────────────

    @Test
    fun `another church's ministry content is refused`() {
        val a = Church("Min A"); val b = Church("Min B")
        val ministry = post("/api/ministries",
            """{"name":"${unique("B Guild")}","type":"WOMANS_GUILD","description":"x","congregationId":"${b.id}"}""", admin().token)
        assertOk(ministry)
        val ministryId = ministry.path("data").path("id").asText()

        for (part in listOf("events", "announcements", "projects", "feed")) {
            assertForbidden(getRaw("/api/ministries/$ministryId/$part", a.member.token))
            check(getRaw("/api/ministries/$ministryId/$part", b.member.token).statusCode == HttpStatus.OK) {
                "church B member refused their own ministry $part"
            }
        }
    }

    // ── Events and livestreams ───────────────────────────────────────

    @Test
    fun `events and streams with mine=true only return the member's own church`() {
        val a = Church("Stream A"); val b = Church("Stream B")
        val eventTitle = unique("B service")
        val event = post("/api/events", """{"title":"$eventTitle","description":"x","type":"OTHER","location":"Hall",
            "startTime":"2027-03-01T10:00:00","requiresRegistration":false}""", b.staff.token)
        assertOk(event)
        val streamTitle = unique("B stream")
        val stream = post("/api/livestream", """{"title":"$streamTitle","scheduledAt":"2027-03-01T10:00:00"}""", b.staff.token)
        assertOk(stream)
        check(stream.path("data").path("congregationId").asText() == b.id) { "stream not tied to its church: $stream" }
        val streamId = stream.path("data").path("id").asText()

        check(eventTitle !in titles(get("/api/events?mine=true", a.member.token))) { "church A saw church B's event" }
        check(eventTitle in titles(get("/api/events?mine=true", b.member.token))) { "church B missing its own event" }
        check(streamTitle !in titles(get("/api/livestream?mine=true", a.member.token))) { "church A saw church B's stream" }
        check(streamTitle in titles(get("/api/livestream?mine=true", b.member.token))) { "church B missing its own stream" }
        check(titles(get("/api/events?mine=true", registerUser().token)).isEmpty()) { "member without a church got events" }

        // Another church's media team cannot start or end the stream.
        val otherPastor = a.staff
        assertForbidden(putRaw("/api/livestream/$streamId/go-live", "", otherPastor.token))
        assertForbidden(putRaw("/api/livestream/$streamId/end", "", otherPastor.token))
        check(putRaw("/api/livestream/$streamId/go-live", "", b.staff.token).statusCode == HttpStatus.OK) { "own media team refused" }
    }

    // ── Recordings and service language ──────────────────────────────

    @Test
    fun `recordings belong to a church, national ones reach everyone, and the language is kept`() {
        val a = Church("Rec A"); val b = Church("Rec B")
        val fromB = unique("B Kikuyu service")
        val sermon = post("/api/media/sermons", """{"title":"$fromB","videoUrl":"https://youtu.be/abc","language":"Kikuyu",
            "national":true}""", b.staff.token)
        assertOk(sermon)
        // A pastor cannot publish nationally; the recording stays with their church.
        check(sermon.path("data").path("congregationId").asText() == b.id) { "recording not tied to its church: $sermon" }
        check(sermon.path("data").path("language").asText() == "Kikuyu") { "language lost: $sermon" }

        val national = unique("National service")
        val nat = post("/api/media/sermons", """{"title":"$national","videoUrl":"https://youtu.be/xyz","national":true}""", admin().token)
        assertOk(nat)
        check(nat.path("data").path("congregationId").asText().isEmpty()) { "admin recording should be national: $nat" }

        val seenByA = titles(get("/api/media/sermons?mine=true", a.member.token))
        check(fromB !in seenByA && national in seenByA) { "church A saw: $seenByA" }
        val seenByB = titles(get("/api/media/sermons?mine=true", b.member.token))
        check(fromB in seenByB && national in seenByB) { "church B saw: $seenByB" }

        // An ended stream becomes a recording of the same church, in the same language.
        val streamTitle = unique("B English service")
        val stream = post("/api/livestream", """{"title":"$streamTitle","scheduledAt":"2027-03-01T10:00:00",
            "embedUrl":"https://www.youtube.com/embed/abc","language":"English"}""", b.staff.token)
        assertOk(stream)
        check(stream.path("data").path("language").asText() == "English") { "stream language lost: $stream" }
        val streamId = stream.path("data").path("id").asText()
        check(putRaw("/api/livestream/$streamId/go-live", "", b.staff.token).statusCode == HttpStatus.OK)
        check(putRaw("/api/livestream/$streamId/end", "", b.staff.token).statusCode == HttpStatus.OK)

        val recorded = get("/api/media/sermons?mine=true", b.member.token).path("data")
            .firstOrNull { it.path("title").asText() == streamTitle }
        checkNotNull(recorded) { "ended stream did not become a recording for church B" }
        check(recorded.path("congregationId").asText() == b.id && recorded.path("language").asText() == "English") {
            "recording lost its church or language: $recorded"
        }
        check(streamTitle !in titles(get("/api/media/sermons?mine=true", a.member.token))) { "church A saw church B's recording" }
    }

    // ── Search ───────────────────────────────────────────────────────

    @Test
    fun `search never exposes contact details or another church's people and events`() {
        val a = Church("Search A"); val b = Church("Search B")
        // The test client encodes the URL, so the full name can be passed as is.
        val q = userRepo.findById(b.member.id).orElseThrow().fullName

        val asPlainMember = get("/api/search?q=$q", a.member.token)
        assertOk(asPlainMember)
        check(asPlainMember.path("data").path("members").isEmpty) { "plain member could search people: $asPlainMember" }

        val asOtherPastor = get("/api/search?q=$q", a.staff.token)
        check(asOtherPastor.path("data").path("members").none { it.path("id").asText() == b.member.id }) {
            "church A pastor found church B member"
        }

        val asOwnPastor = get("/api/search?q=$q", b.staff.token)
        val found = asOwnPastor.path("data").path("members")
        check(found.any { it.path("id").asText() == b.member.id }) { "own pastor could not find own member: $asOwnPastor" }
        for (m in found) {
            val fields = m.fieldNames().asSequence().toSet()
            check(fields == setOf("id", "fullName")) { "search leaked member fields: $fields" }
        }
        val raw = asOwnPastor.toString()
        check(!raw.contains("@test.pcea") && !raw.contains("0712345678")) { "search response contains email or phone" }

        check(getRaw("/api/search?q=a", a.member.token).statusCode == HttpStatus.BAD_REQUEST) { "one-letter search should be refused" }
    }

    // ── Another member's records ─────────────────────────────────────

    @Test
    fun `another member's records are refused with 403, not 400`() {
        val a = registerUser(); val b = registerUser()
        for (path in listOf("/api/members/${b.id}/profile", "/api/giving/contributions/${b.id}",
                "/api/giving/statement/${b.id}", "/api/attendance/user/${b.id}")) {
            val r = getRaw(path, a.token)
            check(r.statusCode == HttpStatus.FORBIDDEN) { "$path: expected 403, got ${r.statusCode}" }
            check(getRaw(path, b.token).statusCode == HttpStatus.OK) { "$path: owner refused" }
        }
    }

    // ── Phase 2 endpoints ────────────────────────────────────────────

    @Test
    fun `congregation list works without a parish and missing parameters return 400`() {
        val id = createCongregation("List ${System.nanoTime()}")
        val list = get("/api/church/congregations", registerUser().token)
        assertOk(list)
        check(list.path("data").any { it.path("id").asText() == id }) { "new congregation missing from full list" }

        val missing = getRaw("/api/church/parishes", registerUser().token)
        check(missing.statusCode == HttpStatus.BAD_REQUEST) { "expected 400, got ${missing.statusCode}" }
        check(missing.body?.contains("presbyteryId") == true) { "error should name the parameter: ${missing.body}" }
    }

    @Test
    fun `members edit their own name and phone with validation`() {
        val m = registerUser()
        val ok = putRaw("/api/auth/me", """{"fullName":"Wanjiru Kamau","phone":"0722 111 222"}""", m.token)
        check(ok.statusCode == HttpStatus.OK) { "update failed: ${ok.body}" }
        check(userRepo.findById(m.id).orElseThrow().fullName == "Wanjiru Kamau") { "name not saved" }

        check(putRaw("/api/auth/me", """{"fullName":"X","phone":""}""", m.token).statusCode == HttpStatus.BAD_REQUEST) { "1-letter name accepted" }
        check(putRaw("/api/auth/me", """{"fullName":"Valid Name","phone":"12ab"}""", m.token).statusCode == HttpStatus.BAD_REQUEST) { "bad phone accepted" }
    }

    @Test
    fun `new member gets an empty profile and cannot change their own membership status`() {
        val m = registerUser()
        val profile = getRaw("/api/members/${m.id}/profile", m.token)
        check(profile.statusCode == HttpStatus.OK) { "new member profile failed: ${profile.body}" }
        check(profile.body?.contains("password") != true) { "profile response mentions password" }

        val save = putRaw("/api/members/${m.id}/profile", """{"occupation":"Teacher","active":false,"memberStatus":"TRANSFERRED"}""", m.token)
        check(save.statusCode == HttpStatus.OK) { "first profile save failed: ${save.body}" }
        val after = get("/api/members/${m.id}/profile", m.token).path("data")
        check(after.path("occupation").asText() == "Teacher") { "occupation not saved: $after" }
        check(after.path("memberStatus").asText() == "ACTIVE" && after.path("active").asBoolean()) {
            "member changed their own status: $after"
        }
    }
}
