package ke.pcea.connect.modules.ministries.api.controller
import ke.pcea.connect.modules.ministries.application.MinistryFeedService
import ke.pcea.connect.shared.api.ApiResponse
import ke.pcea.connect.shared.security.MinistryAuthorizationService
import org.springframework.security.core.Authentication
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/ministries/{ministryId}/feed")
class MinistryFeedController(
    private val feedService: MinistryFeedService,
    private val authz: MinistryAuthorizationService,
) {

    @GetMapping
    fun getFeed(auth: Authentication, @PathVariable ministryId: String) = ResponseEntity.ok(ApiResponse.success(
        feedService.getFeed(ministryId.also { authz.requireCanView(auth.name, it) }).map {
            mapOf("id" to it.id, "type" to it.type, "title" to it.title,
                  "description" to it.description, "timestamp" to it.timestamp.toString(),
                  "imageUrl" to (it.imageUrl ?: ""))
        }
    ))
}
