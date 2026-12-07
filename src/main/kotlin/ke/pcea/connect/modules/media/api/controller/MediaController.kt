package ke.pcea.connect.modules.media.api.controller
import ke.pcea.connect.modules.media.api.dto.*
import ke.pcea.connect.modules.media.application.MediaService
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.security.Roles
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/media")
class MediaController(private val mediaService: MediaService) {

    private fun ke.pcea.connect.modules.media.domain.Sermon.toResponse() = SermonResponse(id, title, description,
        preacher, scriptureRef, type.name, videoUrl, audioUrl, thumbnailUrl, category,
        publishedAt.toString(), isLive, views, congregationId, language)

    /**
     * Recordings are public, so the library can list every church's. With
     * mine=true only the member's own church plus national recordings are
     * returned: the Live page uses this.
     */
    @GetMapping("/sermons")
    fun getAll(
        auth: Authentication,
        @RequestParam(required = false) category: String?,
        @RequestParam(required = false, defaultValue = "false") mine: Boolean,
    ) = ResponseEntity.ok(ApiResponse.success(
        (if (category != null) mediaService.getByCategory(category) else mediaService.getAll())
            .let { if (mine) mediaService.visibleTo(auth.name, it) else it }
            .map { it.toResponse() }))

    @GetMapping("/sermons/live")
    fun getLive() = ResponseEntity.ok(ApiResponse.success(
        mediaService.getLive().map {
            it.toResponse()
        }))

    /** Publishing sermons/media is a staff action — members consume, staff curate. */
    @PreAuthorize(Roles.MEDIA_SPEL)
    @PostMapping("/sermons")
    fun create(auth: Authentication, @RequestBody req: CreateSermonRequest) = ResponseEntity.ok(ApiResponse.success(
        mediaService.createSermon(auth.name, req.title, req.description, req.preacher, req.scriptureRef,
            req.type, req.videoUrl, req.audioUrl, req.thumbnailUrl, req.category, req.language, req.national)
            .toResponse()))

    // Playlists
    @GetMapping("/playlists")
    fun getPlaylists(auth: Authentication) = ResponseEntity.ok(ApiResponse.success(
        mediaService.getPlaylists(auth.name).map {
            PlaylistResponse(it.id, it.name, it.description)
        }))

    @PreAuthorize(Roles.MEDIA_SPEL)
    @PostMapping("/playlists")
    fun createPlaylist(auth: Authentication, @RequestBody req: CreatePlaylistRequest) =
        ResponseEntity.ok(ApiResponse.success(
            mediaService.createPlaylist(req.name, req.description, auth.name)
                .let { PlaylistResponse(it.id, it.name, it.description) }))

    @GetMapping("/playlists/{playlistId}/items")
    fun getPlaylistItems(auth: Authentication, @PathVariable playlistId: String) = ResponseEntity.ok(ApiResponse.success(
        mediaService.getPlaylistItems(playlistId, auth.name).map {
            it.toResponse()
        }))

    @PreAuthorize(Roles.MEDIA_SPEL)
    @PostMapping("/playlists/{playlistId}/items")
    fun addToPlaylist(auth: Authentication, @PathVariable playlistId: String, @RequestBody req: AddToPlaylistRequest) =
        ResponseEntity.ok(ApiResponse.success(mediaService.addToPlaylist(playlistId, req.sermonId, auth.name).let { "Added" }))
}
