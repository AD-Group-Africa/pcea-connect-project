package ke.pcea.connect.modules.feed.api.controller
import ke.pcea.connect.modules.feed.api.dto.*
import ke.pcea.connect.modules.feed.application.FeedService
import ke.pcea.connect.modules.feed.domain.ModerationStatus
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.shared.api.ApiResponse
import org.springframework.http.ResponseEntity
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/feed")
class FeedController(
    private val feedService: FeedService,
    private val userRepo: UserRepository
) {
    private fun authorName(userId: String): String =
        userRepo.findById(userId).map { it.fullName }.orElse("Unknown")

    /** Tenant-filtered feed: no client congregationId is accepted - the viewer's own church only. */
    @GetMapping
    fun getFeed(
        auth: Authentication,
        @RequestParam(required = false) ministryId: String?
    ) = ResponseEntity.ok(ApiResponse.success(
        feedService.getPostsForViewer(auth.name, ministryId).map { post ->
            PostResponse(post.id, post.authorId, authorName(post.authorId), post.content,
                post.type.name, post.mediaUrl, post.createdAt.toString(),
                post.likes, post.loves, post.prays, post.amens,
                post.congregationId, post.ministryId, post.status.name)
        }
    ))

    /** congregationId in the request is IGNORED - the server derives it from the author. */
    @PostMapping
    fun createPost(auth: Authentication, @RequestBody req: CreatePostRequest) =
        ResponseEntity.ok(ApiResponse.success(
            feedService.createPost(auth.name, req.content, req.type, req.mediaUrl, req.ministryId)
                .let { post -> PostResponse(post.id, post.authorId, authorName(post.authorId), post.content, post.type.name,
                    post.mediaUrl, post.createdAt.toString(), 0, 0, 0, 0,
                    post.congregationId, post.ministryId, post.status.name) }
        ))

    @PostMapping("/{postId}/react")
    fun addReaction(auth: Authentication, @PathVariable postId: String, @RequestBody req: AddReactionRequest) =
        ResponseEntity.ok(ApiResponse.success(
            feedService.addReaction(postId, auth.name, req.type).let { post ->
                PostResponse(post.id, post.authorId, authorName(post.authorId), post.content, post.type.name,
                    post.mediaUrl, post.createdAt.toString(), post.likes, post.loves, post.prays, post.amens,
                    post.congregationId, post.ministryId, post.status.name)
            }
        ))

    @PostMapping("/{postId}/comment")
    fun addComment(auth: Authentication, @PathVariable postId: String, @RequestBody req: CommentRequest) =
        ResponseEntity.ok(ApiResponse.success(
            feedService.addComment(postId, auth.name, req.content).let {
                CommentResponse(it.id, it.userId, it.content, it.createdAt.toString())
            }
        ))

    @GetMapping("/{postId}/comments")
    fun getComments(auth: Authentication, @PathVariable postId: String) = ResponseEntity.ok(ApiResponse.success(
        feedService.getComments(postId, auth.name).map {
            CommentResponse(it.id, it.userId, it.content, it.createdAt.toString())
        }
    ))

    /** Report a post to moderators (same congregation only). */
    @PostMapping("/{postId}/report")
    fun reportPost(auth: Authentication, @PathVariable postId: String, @RequestBody req: ReportPostRequest) =
        ResponseEntity.ok(ApiResponse.success(
            feedService.reportPost(postId, auth.name, req.reason).let {
                ModerationResponse(it.id, it.id, it.status.name)
            }
        ))

    /** Author soft-delete. */
    @DeleteMapping("/{postId}")
    fun deleteOwnPost(auth: Authentication, @PathVariable postId: String): ResponseEntity<ApiResponse<String>> {
        feedService.deletePostAsAuthor(postId, auth.name)
        return ResponseEntity.ok(ApiResponse.success("Deleted"))
    }

    /**
     * Staff moderation action. target: HIDE | DELETE | ACTIVE (restore).
     * The service enforces same-congregation staff; other churches are denied.
     */
    @PostMapping("/{postId}/moderate")
    fun moderatePost(auth: Authentication, @PathVariable postId: String, @RequestParam target: String) =
        ResponseEntity.ok(ApiResponse.success(
            run {
                val status = try { ModerationStatus.valueOf(target.uppercase()) }
                catch (e: IllegalArgumentException) { throw ke.pcea.connect.shared.api.BusinessRuleException("Unknown moderation action") }
                feedService.moderate(postId, auth.name, status)
                ModerationResponse(postId, postId, status.name)
            }
        ))
}
