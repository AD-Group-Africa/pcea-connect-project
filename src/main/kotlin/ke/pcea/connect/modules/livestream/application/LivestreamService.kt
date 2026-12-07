package ke.pcea.connect.modules.livestream.application
import ke.pcea.connect.modules.livestream.domain.*
import ke.pcea.connect.modules.livestream.infrastructure.*
import ke.pcea.connect.modules.media.domain.MediaType
import ke.pcea.connect.modules.media.domain.Sermon
import ke.pcea.connect.modules.media.infrastructure.SermonRepository
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.shared.api.BusinessRuleException
import org.springframework.security.access.AccessDeniedException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDateTime

@Service
@Transactional
class LivestreamService(
    private val repo: LivestreamRepository,
    private val sermonRepo: SermonRepository,
    private val users: UserRepository
) {
    private fun isPlatformAdmin(userId: String) =
        users.findById(userId).map { "SUPER_ADMIN" in it.roles }.orElse(false)

    private fun congregationOf(userId: String): String? =
        users.findById(userId).map { it.congregation?.id }.orElse(null)

    /** Only the media team of the congregation that owns the stream may start or end it. */
    private fun requireOwner(userId: String, stream: Livestream) {
        if (isPlatformAdmin(userId)) return
        if (stream.congregationId.isBlank() || stream.congregationId != congregationOf(userId)) {
            throw AccessDeniedException("This stream belongs to another congregation")
        }
    }

    /** The signed-in member's own congregation's streams (none without a congregation). */
    fun getForMember(userId: String): List<Livestream> {
        val own = congregationOf(userId) ?: return emptyList()
        return getAll().filter { it.congregationId == own }
    }

    private val youTube = YouTubeProvider()

    fun schedule(userId: String, title: String, description: String, preacher: String, scriptureRef: String,
                 platform: StreamPlatform, embedUrl: String, thumbnailUrl: String, scheduledAt: LocalDateTime,
                 language: String = ""): Livestream {
        val congregationId = congregationOf(userId)
            ?: if (isPlatformAdmin(userId)) "" else throw BusinessRuleException("Join a congregation before scheduling a stream")
        // If the user provides a YouTube watch URL, auto-convert to embed + extract thumbnail
        val finalEmbed = if (platform == StreamPlatform.YOUTUBE && embedUrl.isNotBlank()) youTube.toEmbedUrl(embedUrl) else embedUrl
        val finalThumb = if (thumbnailUrl.isBlank()) {
            val vidId = youTube.extractVideoId(embedUrl)
            if (vidId != null) youTube.thumbnailUrl(vidId) else ""
        } else thumbnailUrl

        val stream = Livestream(title = title, description = description, preacher = preacher,
            scriptureRef = scriptureRef, platform = platform, embedUrl = finalEmbed,
            thumbnailUrl = finalThumb, scheduledAt = scheduledAt, congregationId = congregationId,
            language = language.trim().take(40))
        return repo.save(stream)
    }

    fun goLive(userId: String, streamId: String): Livestream {
        val stream = repo.findById(streamId).orElseThrow { BusinessRuleException("Stream not found") }
        requireOwner(userId, stream)
        stream.status = StreamStatus.LIVE
        return repo.save(stream)
    }

    fun endStream(userId: String, streamId: String): Livestream {
        val stream = repo.findById(streamId).orElseThrow { BusinessRuleException("Stream not found") }
        requireOwner(userId, stream)
        stream.status = StreamStatus.ENDED
        stream.endedAt = LocalDateTime.now()
        val saved = repo.save(stream)
        // Auto-create a sermon from the ended stream so it enters the media/sermon archive
        val sermon = Sermon(
            title = stream.title,
            description = stream.description,
            preacher = stream.preacher,
            scriptureRef = stream.scriptureRef,
            type = MediaType.YOUTUBE,
            videoUrl = stream.embedUrl,
            thumbnailUrl = stream.thumbnailUrl,
            publishedAt = stream.endedAt ?: LocalDateTime.now(),
            isLive = false,
            category = "SERMON",
            // The recording belongs to the same church and keeps the service language.
            congregationId = stream.congregationId,
            language = stream.language
        )
        sermonRepo.save(sermon)
        return saved
    }

    fun getUpcoming() = repo.findByStatus(StreamStatus.SCHEDULED).sortedBy { it.scheduledAt }
    fun getLive() = repo.findByStatus(StreamStatus.LIVE)
    fun getAll() = repo.findByOrderByScheduledAtDesc()
    fun getPast() = repo.findByStatus(StreamStatus.ENDED).sortedByDescending { it.endedAt }
}
