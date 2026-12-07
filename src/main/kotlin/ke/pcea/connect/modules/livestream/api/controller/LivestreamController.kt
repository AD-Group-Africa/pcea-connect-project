package ke.pcea.connect.modules.livestream.api.controller
import ke.pcea.connect.modules.livestream.api.dto.*
import ke.pcea.connect.modules.livestream.application.LivestreamService
import ke.pcea.connect.modules.livestream.domain.Livestream
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.security.Roles
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*
import java.time.LocalDateTime

@RestController
@RequestMapping("/api/livestream")
class LivestreamController(private val service: LivestreamService) {

    private fun Livestream.toResponse() = LivestreamResponse(id, title, description, preacher, scriptureRef,
        platform.name, embedUrl, thumbnailUrl, scheduledAt.toString(), status.name, endedAt?.toString(), congregationId, language)

    /**
     * Streams are public broadcasts, so the directory may list every church's
     * stream status. With mine=true only the signed-in member's own church is
     * returned: the Live page uses this so a member never mistakes another
     * church's service for their own.
     */
    @GetMapping
    fun getAll(auth: Authentication, @RequestParam(required = false, defaultValue = "false") mine: Boolean) =
        ResponseEntity.ok(ApiResponse.success(
            (if (mine) service.getForMember(auth.name) else service.getAll()).map { it.toResponse() }))

    @GetMapping("/live")
    fun getLive() = ResponseEntity.ok(ApiResponse.success(service.getLive().map { it.toResponse() }))

    @GetMapping("/upcoming")
    fun getUpcoming() = ResponseEntity.ok(ApiResponse.success(service.getUpcoming().map { it.toResponse() }))

    @GetMapping("/past")
    fun getPast() = ResponseEntity.ok(ApiResponse.success(service.getPast().map { it.toResponse() }))

    /** The stream belongs to the scheduler's own congregation. */
    @PreAuthorize(Roles.MEDIA_SPEL)
    @PostMapping
    fun schedule(auth: Authentication, @RequestBody req: ScheduleRequest) = ResponseEntity.ok(ApiResponse.success(
        service.schedule(auth.name, req.title, req.description, req.preacher, req.scriptureRef,
            req.platform, req.embedUrl, req.thumbnailUrl, LocalDateTime.parse(req.scheduledAt), req.language).toResponse()))

    @PreAuthorize(Roles.MEDIA_SPEL)
    @PutMapping("/{id}/go-live")
    fun goLive(auth: Authentication, @PathVariable id: String) =
        ResponseEntity.ok(ApiResponse.success(service.goLive(auth.name, id).toResponse()))

    @PreAuthorize(Roles.MEDIA_SPEL)
    @PutMapping("/{id}/end")
    fun endStream(auth: Authentication, @PathVariable id: String) =
        ResponseEntity.ok(ApiResponse.success(service.endStream(auth.name, id).toResponse()))
}
