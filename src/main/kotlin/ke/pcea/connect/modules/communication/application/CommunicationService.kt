package ke.pcea.connect.modules.communication.application
import ke.pcea.connect.modules.communication.domain.*
import ke.pcea.connect.modules.communication.infrastructure.*
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.shared.api.BusinessRuleException
import org.springframework.security.access.AccessDeniedException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class CommunicationService(
    private val announcementRepo: AnnouncementRepository,
    private val prayerFeedRepo: PrayerFeedRepository,
    private val templateRepo: NotificationTemplateRepository,
    private val users: UserRepository
) {
    private fun isPlatformAdmin(userId: String) =
        users.findById(userId).map { "SUPER_ADMIN" in it.roles }.orElse(false)

    private fun congregationOf(userId: String): String? =
        users.findById(userId).map { it.congregation?.id }.orElse(null)

    /**
     * The announcement belongs to the sender's congregation. Only a platform
     * administrator (SUPER_ADMIN) can send a national notice, by using the "ALL" scope.
     */
    fun createAnnouncement(title: String, content: String, type: AnnouncementType, senderId: String, targetScope: String): Announcement {
        val national = targetScope.equals("ALL", ignoreCase = true) && isPlatformAdmin(senderId)
        val congregationId = if (national) "" else congregationOf(senderId)
            ?: if (isPlatformAdmin(senderId)) "" else throw BusinessRuleException("Join a congregation before posting announcements")
        return announcementRepo.save(Announcement(title = title, content = content, type = type, senderId = senderId,
            targetScope = targetScope, congregationId = congregationId))
    }

    /** What a person may read: their own congregation's announcements plus national notices. */
    fun getAnnouncementsFor(userId: String, userScopes: List<String> = emptyList()): List<Announcement> {
        val all = announcementRepo.findAll()
        val visible = if (isPlatformAdmin(userId)) all else {
            val own = congregationOf(userId)
            all.filter { it.congregationId.isBlank() || it.congregationId == own }
        }
        if (userScopes.isEmpty()) return visible
        return visible.filter { ann ->
            userScopes.any { scope -> ann.targetScope.contains(scope) } || ann.targetScope.equals("all", ignoreCase = true)
        }
    }

    fun postPrayer(userId: String, request: String, isAnonymous: Boolean): PrayerFeedItem {
        val congregationId = congregationOf(userId)
            ?: throw BusinessRuleException("Join a congregation before posting a prayer request")
        return prayerFeedRepo.save(PrayerFeedItem(userId = userId, request = request, isAnonymous = isAnonymous,
            congregationId = congregationId))
    }

    fun prayForItem(userId: String, itemId: String): PrayerFeedItem {
        val item = prayerFeedRepo.findById(itemId).orElseThrow { BusinessRuleException("Prayer not found") }
        if (!isPlatformAdmin(userId) && item.congregationId != congregationOf(userId)) {
            throw AccessDeniedException("This prayer request belongs to another congregation")
        }
        item.prayerCount += 1
        return prayerFeedRepo.save(item)
    }

    /** The caller's own congregation only. A member with no congregation sees none. */
    fun getPrayerFeedFor(userId: String): List<PrayerFeedItem> {
        val feed = prayerFeedRepo.findAllByOrderByCreatedAtDesc()
        if (isPlatformAdmin(userId)) return feed
        val own = congregationOf(userId) ?: return emptyList()
        return feed.filter { it.congregationId == own }
    }

    fun createTemplate(name: String, title: String, body: String, channel: NotificationChannel): NotificationTemplate {
        return templateRepo.save(NotificationTemplate(name = name, title = title, body = body, channel = channel))
    }

    fun getTemplates() = templateRepo.findAll()
}
