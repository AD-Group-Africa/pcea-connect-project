package ke.pcea.connect.modules.communication.api.controller
import ke.pcea.connect.modules.communication.api.dto.*
import ke.pcea.connect.modules.communication.application.CommunicationService
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.security.Roles
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/communication")
class CommunicationController(private val service: CommunicationService) {

    @PreAuthorize(Roles.STAFF_SPEL)
    @PostMapping("/announcements")
    fun createAnnouncement(auth: Authentication, @RequestBody req: AnnouncementRequest): ResponseEntity<ApiResponse<AnnouncementResponse>> {
        val ann = service.createAnnouncement(req.title, req.content, req.type, auth.name, req.targetScope)
        return ResponseEntity.ok(ApiResponse.success(AnnouncementResponse(ann.id, ann.title, ann.content, ann.type.name, ann.publishedAt.toString())))
    }

    @GetMapping("/announcements")
    fun getAnnouncements(auth: Authentication, @RequestParam(required = false) scopes: String?): ResponseEntity<ApiResponse<List<AnnouncementResponse>>> {
        val list = service.getAnnouncementsFor(auth.name, scopes?.split(",")?.filter { it.isNotBlank() } ?: emptyList())
        return ResponseEntity.ok(ApiResponse.success(list.map { AnnouncementResponse(it.id, it.title, it.content, it.type.name, it.publishedAt.toString()) }))
    }

    // SECURITY: userId derived from JWT, not trusted from request body
    @PostMapping("/prayer")
    fun postPrayer(auth: Authentication, @RequestBody req: PrayerRequest): ResponseEntity<ApiResponse<PrayerFeedResponse>> {
        val item = service.postPrayer(auth.name, req.request, req.isAnonymous)
        return ResponseEntity.ok(ApiResponse.success(PrayerFeedResponse(item.id, item.userId, item.request, item.prayerCount, item.createdAt.toString())))
    }

    @PostMapping("/prayer/{id}/pray")
    fun prayForItem(auth: Authentication, @PathVariable id: String): ResponseEntity<ApiResponse<PrayerFeedResponse>> {
        val item = service.prayForItem(auth.name, id)
        return ResponseEntity.ok(ApiResponse.success(toPrayerResponse(item, auth.name)))
    }

    @GetMapping("/prayer")
    fun getPrayerFeed(auth: Authentication): ResponseEntity<ApiResponse<List<PrayerFeedResponse>>> {
        return ResponseEntity.ok(ApiResponse.success(service.getPrayerFeedFor(auth.name).map { toPrayerResponse(it, auth.name) }))
    }

    /** An anonymous request never reveals who posted it, except to the poster. */
    private fun toPrayerResponse(item: ke.pcea.connect.modules.communication.domain.PrayerFeedItem, viewerId: String) =
        PrayerFeedResponse(item.id, if (item.isAnonymous && item.userId != viewerId) "" else item.userId,
            item.request, item.prayerCount, item.createdAt.toString())

    @PreAuthorize(Roles.STAFF_SPEL)
    @PostMapping("/templates")
    fun createTemplate(@RequestBody req: TemplateRequest): ResponseEntity<ApiResponse<TemplateResponse>> {
        val t = service.createTemplate(req.name, req.title, req.body, req.channel)
        return ResponseEntity.ok(ApiResponse.success(TemplateResponse(t.id, t.name, t.title, t.body, t.channel.name)))
    }

    @PreAuthorize(Roles.STAFF_SPEL)
    @GetMapping("/templates")
    fun getTemplates(): ResponseEntity<ApiResponse<List<TemplateResponse>>> {
        return ResponseEntity.ok(ApiResponse.success(service.getTemplates().map { TemplateResponse(it.id, it.name, it.title, it.body, it.channel.name) }))
    }
}
