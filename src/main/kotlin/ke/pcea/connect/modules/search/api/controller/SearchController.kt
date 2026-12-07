package ke.pcea.connect.modules.search.api.controller
import ke.pcea.connect.modules.bible.infrastructure.BibleVerseRepository
import ke.pcea.connect.modules.church.infrastructure.CongregationRepository
import ke.pcea.connect.modules.events.infrastructure.EventRepository
import ke.pcea.connect.modules.feed.infrastructure.FeedPostRepository
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.modules.media.infrastructure.SermonRepository
import ke.pcea.connect.modules.ministries.infrastructure.MinistryRepository
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.api.BusinessRuleException
import ke.pcea.connect.shared.security.Roles
import org.springframework.http.ResponseEntity
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

/**
 * Global search, limited to what the caller may see:
 *  - members: staff only, within their own congregation, name only (never email,
 *    phone, roles or guardian links); the platform administrator searches everyone
 *  - events and posts: the caller's own congregation
 *  - ministries: the caller's own congregation plus national ones
 *  - churches, sermons and Bible verses: public
 */
@RestController
@RequestMapping("/api/search")
class SearchController(
    private val userRepo: UserRepository,
    private val congregationRepo: CongregationRepository,
    private val sermonRepo: SermonRepository,
    private val eventRepo: EventRepository,
    private val ministryRepo: MinistryRepository,
    private val postRepo: FeedPostRepository,
    private val bibleVerseRepo: BibleVerseRepository
) {
    @GetMapping
    fun search(auth: Authentication, @RequestParam q: String): ResponseEntity<ApiResponse<Map<String, List<Any>>>> {
        val query = q.trim().lowercase()
        if (query.length < 2) throw BusinessRuleException("Type at least 2 characters to search")
        val me = userRepo.findById(auth.name).orElseThrow { BusinessRuleException("User not found") }
        val platformAdmin = "SUPER_ADMIN" in me.roles
        val own = me.congregation?.id
        fun inMyChurch(congregationId: String) = platformAdmin || (own != null && congregationId == own)

        val members: List<Any> = if (!platformAdmin && (!Roles.isStaff(me.roles) || own == null)) emptyList() else
            userRepo.findAll()
                .filter { platformAdmin || it.congregation?.id == own }
                .filter { it.fullName.lowercase().contains(query) }
                .take(5).map { mapOf("id" to it.id, "fullName" to it.fullName) }

        val results = mapOf(
            "members" to members,
            "congregations" to congregationRepo.findAll().filter { it.active && (it.name.lowercase().contains(query) || it.address.lowercase().contains(query)) }
                .take(5).map { mapOf("id" to it.id, "name" to it.name, "location" to it.address) },
            "sermons" to sermonRepo.findAll().filter { it.title.lowercase().contains(query) || it.preacher.lowercase().contains(query) }
                .take(5).map { mapOf("id" to it.id, "title" to it.title, "description" to it.preacher) },
            "events" to eventRepo.findAll().filter { inMyChurch(it.congregationId) && (it.title.lowercase().contains(query) || it.location.lowercase().contains(query)) }
                .take(5).map { mapOf("id" to it.id, "title" to it.title, "location" to it.location, "startTime" to it.startTime.toString()) },
            "ministries" to ministryRepo.findAll().filter { (it.congregationId.isBlank() || inMyChurch(it.congregationId)) && it.name.lowercase().contains(query) }
                .take(5).map { mapOf("id" to it.id, "name" to it.name, "type" to it.type.name) },
            "posts" to postRepo.findAll().filter { inMyChurch(it.congregationId) && it.content.lowercase().contains(query) }
                .take(5).map { mapOf("id" to it.id, "text" to it.content) },
            "bible_verses" to bibleVerseRepo.findAll().filter { it.text.lowercase().contains(query) }.take(5)
        )
        return ResponseEntity.ok(ApiResponse.success(results))
    }
}
