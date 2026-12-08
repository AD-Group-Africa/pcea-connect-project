package ke.pcea.connect.modules.media.application
import ke.pcea.connect.modules.media.domain.*
import ke.pcea.connect.modules.media.infrastructure.*
import ke.pcea.connect.shared.api.BusinessRuleException
import ke.pcea.connect.shared.security.TenantViolationException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class MediaService(
    private val sermonRepo: SermonRepository,
    private val playlistRepo: MediaPlaylistRepository,
    private val itemRepo: MediaPlaylistItemRepository,
    private val users: ke.pcea.connect.modules.identity.infrastructure.UserRepository
) {
    /** The member's own church's recordings plus national ones (no church). */
    fun visibleTo(userId: String, sermons: List<Sermon>): List<Sermon> {
        val own = users.findById(userId).map { it.congregation?.id }.orElse(null)
        return sermons.filter { it.congregationId.isBlank() || it.congregationId == own }
    }

    fun getAll() = sermonRepo.findByOrderByPublishedAtDesc()
    fun getByCategory(category: String) = sermonRepo.findByCategoryOrderByPublishedAtDesc(category)
    fun getLive() = sermonRepo.findByIsLiveTrue()
    fun getSermon(id: String) = sermonRepo.findById(id).orElseThrow { BusinessRuleException("Not found") }

    @Transactional
    fun createSermon(userId: String, title: String, description: String, preacher: String, scriptureRef: String,
                     type: MediaType, videoUrl: String, audioUrl: String, thumbnailUrl: String,
                     category: String, language: String = "", national: Boolean = false): Sermon {
        // The recording belongs to the publisher's church. Only the platform
        // administrator can publish a national recording.
        val user = users.findById(userId).orElseThrow { BusinessRuleException("User not found") }
        val platformAdmin = "SUPER_ADMIN" in user.roles
        val congregationId = if (national && platformAdmin) "" else user.congregation?.id
            ?: if (platformAdmin) "" else throw BusinessRuleException("Join a congregation before publishing recordings")
        val sermon = Sermon(title = title, description = description, preacher = preacher,
            scriptureRef = scriptureRef, type = type, videoUrl = videoUrl, audioUrl = audioUrl,
            thumbnailUrl = thumbnailUrl, category = category, congregationId = congregationId,
            language = language.trim().take(40))
        return sermonRepo.save(sermon)
    }

    // Playlists
    fun getPlaylists(userId: String) = playlistRepo.findByCreatedBy(userId)
    @Transactional fun createPlaylist(name: String, description: String, userId: String) =
        playlistRepo.save(MediaPlaylist(name = name, description = description, createdBy = userId))

    fun getPlaylistItems(playlistId: String, requesterId: String): List<Sermon> {
        requirePlaylistOwner(playlistId, requesterId)
        return itemRepo.findByPlaylistIdOrderByPosition(playlistId)
            .mapNotNull { item -> sermonRepo.findById(item.sermonId).orElse(null) }
    }

    /** Playlists are personal - only the creator may read or extend them. */
    private fun requirePlaylistOwner(playlistId: String, userId: String) {
        val playlist = playlistRepo.findById(playlistId).orElseThrow { BusinessRuleException("Playlist not found") }
        if (playlist.createdBy != userId) throw TenantViolationException()
    }

    @Transactional fun addToPlaylist(playlistId: String, sermonId: String, requesterId: String) {
        requirePlaylistOwner(playlistId, requesterId)
        val maxPos = itemRepo.findByPlaylistIdOrderByPosition(playlistId).maxOfOrNull { it.position } ?: 0
        itemRepo.save(MediaPlaylistItem(playlistId = playlistId, sermonId = sermonId, position = maxPos + 1))
    }
}
