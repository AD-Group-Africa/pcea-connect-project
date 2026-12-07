package ke.pcea.connect.modules.feed.application
import ke.pcea.connect.modules.feed.domain.*
import ke.pcea.connect.modules.feed.infrastructure.*
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.shared.api.BusinessRuleException
import ke.pcea.connect.shared.security.Roles
import ke.pcea.connect.shared.security.TenantViolationException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class FeedService(
    private val postRepo: FeedPostRepository,
    private val reactionRepo: FeedReactionRepository,
    private val commentRepo: FeedCommentRepository,
    private val reportRepo: FeedPostReportRepository,
    private val userRepo: UserRepository
) {
    /**
     * Creates a post. The congregation is ALWAYS the author's own — a client-supplied
     * congregationId is ignored, so content can never be injected into another church.
     * Posts default to CONGREGATION visibility (kept inside the author's church).
     */
    fun createPost(authorId: String, content: String, type: PostType, mediaUrl: String, ministryId: String?): FeedPost {
        val congregationId = userRepo.findById(authorId)
            .orElseThrow { BusinessRuleException("User not found") }
            .congregation?.id
            ?: throw BusinessRuleException("Join a congregation before posting")
        val post = FeedPost(authorId = authorId, content = content, type = type,
            mediaUrl = mediaUrl, congregationId = congregationId, ministryId = ministryId)
        return postRepo.save(post)
    }

    /**
     * Reads are tenant-filtered: a caller only sees posts of their own congregation,
     * and only sees moderation states they are entitled to (own posts always; staff
     * additionally see REPORTED/HIDDEN for moderation).
     */
    fun getPostsForViewer(viewerId: String, ministryId: String?): List<FeedPost> {
        val viewer = userRepo.findById(viewerId)
            .orElseThrow { BusinessRuleException("User not found") }
        val congregationId = viewer.congregation?.id ?: return emptyList()
        val isStaff = Roles.isStaff(viewer.roles)
        val base = if (ministryId != null) postRepo.findByMinistryIdOrderByCreatedAtDesc(ministryId)
                   else postRepo.findByCongregationIdOrderByCreatedAtDesc(congregationId)
        return base.filter { p ->
            p.congregationId == congregationId && when (p.status) {
                ModerationStatus.ACTIVE -> true
                ModerationStatus.REPORTED -> p.authorId == viewerId || isStaff
                ModerationStatus.HIDDEN -> p.authorId == viewerId || isStaff
                ModerationStatus.DELETED -> p.authorId == viewerId
            }
        }
    }

    fun addReaction(postId: String, userId: String, type: ReactionType): FeedPost {
        val post = postRepo.findById(postId).orElseThrow { BusinessRuleException("Post not found") }
        requireTenant(userId, post)
        if (post.status == ModerationStatus.DELETED || post.status == ModerationStatus.HIDDEN) {
            throw BusinessRuleException("Post not available")
        }
        val existing = reactionRepo.findByPostIdAndUserId(postId, userId)
        if (existing != null) throw BusinessRuleException("Already reacted")
        reactionRepo.save(FeedReaction(postId = postId, userId = userId, type = type))
        when (type) {
            ReactionType.LIKE -> post.likes = reactionRepo.countByPostIdAndType(postId, ReactionType.LIKE).toInt()
            ReactionType.LOVE -> post.loves = reactionRepo.countByPostIdAndType(postId, ReactionType.LOVE).toInt()
            ReactionType.PRAY -> post.prays = reactionRepo.countByPostIdAndType(postId, ReactionType.PRAY).toInt()
            ReactionType.AMEN -> post.amens = reactionRepo.countByPostIdAndType(postId, ReactionType.AMEN).toInt()
        }
        return postRepo.save(post)
    }

    fun addComment(postId: String, userId: String, content: String): FeedComment {
        val post = postRepo.findById(postId).orElseThrow { BusinessRuleException("Post not found") }
        requireTenant(userId, post)
        if (post.status == ModerationStatus.DELETED || post.status == ModerationStatus.HIDDEN) {
            throw BusinessRuleException("Post not available")
        }
        return commentRepo.save(FeedComment(postId = postId, userId = userId, content = content))
    }

    fun getComments(postId: String, viewerId: String): List<FeedComment> {
        val post = postRepo.findById(postId).orElseThrow { BusinessRuleException("Post not found") }
        requireTenant(viewerId, post)
        return commentRepo.findByPostIdOrderByCreatedAtAsc(postId)
    }

    /** Any member of the congregation may report a post. Duplicate reports by the same member are rejected. */
    fun reportPost(postId: String, reporterId: String, reason: String): FeedPost {
        val post = postRepo.findById(postId).orElseThrow { BusinessRuleException("Post not found") }
        requireTenant(reporterId, post)
        if (reportRepo.existsByPostIdAndReporterId(postId, reporterId)) {
            throw BusinessRuleException("Already reported")
        }
        reportRepo.save(FeedPostReport(postId = postId, reporterId = reporterId, reason = reason.take(500)))
        if (post.status == ModerationStatus.ACTIVE) {
            post.status = ModerationStatus.REPORTED
            post.reportedAt = java.time.LocalDateTime.now()
        }
        return postRepo.save(post)
    }

    /** Author soft-delete. The record is retained (status DELETED) for audit. */
    fun deletePostAsAuthor(postId: String, userId: String) {
        val post = postRepo.findById(postId).orElseThrow { BusinessRuleException("Post not found") }
        if (post.authorId != userId) throw TenantViolationException()
        post.status = ModerationStatus.DELETED
        post.moderatedBy = userId
        post.moderatedAt = java.time.LocalDateTime.now()
        postRepo.save(post)
    }

    /** Staff moderation: HIDE/DELETE/restore within their own congregation only. */
    fun moderate(postId: String, moderatorId: String, target: ModerationStatus) {
        val post = postRepo.findById(postId).orElseThrow { BusinessRuleException("Post not found") }
        val moderatorRoles = userRepo.findById(moderatorId).map { it.roles.toSet() }.orElse(emptySet())
        if (!Roles.isStaff(moderatorRoles)) throw TenantViolationException()
        requireTenant(moderatorId, post)
        post.status = target
        post.moderatedBy = moderatorId
        post.moderatedAt = java.time.LocalDateTime.now()
        postRepo.save(post)
    }

    /** Tenant boundary: viewer must belong to the post's congregation. */
    private fun requireTenant(userId: String, post: FeedPost) {
        val own = userRepo.findById(userId).map { it.congregation?.id }.orElse(null)
        if (own == null || own != post.congregationId) throw TenantViolationException()
    }
}
