package ke.pcea.connect.modules.notifications.api.controller
import ke.pcea.connect.modules.notifications.api.dto.*
import ke.pcea.connect.modules.notifications.application.NotificationEngine
import ke.pcea.connect.shared.api.ApiResponse
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*
import java.time.LocalDateTime

@RestController
@RequestMapping("/api/notifications")
class NotificationController(private val engine: NotificationEngine) {

    @PostMapping("/register-device")
    fun registerDevice(auth: Authentication, @RequestBody req: RegisterDeviceRequest) =
        ResponseEntity.ok(ApiResponse.success(engine.registerDevice(auth.name, req.token, req.platform).let { "Device registered" }))

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'ELDER')")
    @PostMapping("/send")
    fun send(@RequestBody req: SendNotificationRequest): ResponseEntity<ApiResponse<String>> {
        when (req.channel) {
            "PUSH" -> engine.sendPushNotification(req.recipientId, req.title, req.body)
            "EMAIL" -> engine.sendEmailNotification(req.recipientId, req.title, req.body)
            "SMS" -> engine.sendSmsNotification(req.recipientId, req.title, req.body)
            "IN_APP" -> engine.sendInAppNotification(req.recipientId, req.title, req.body)
        }
        return ResponseEntity.ok(ApiResponse.success("Notification sent"))
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'ELDER')")
    @PostMapping("/schedule")
    fun schedule(@RequestBody req: SendNotificationRequest): ResponseEntity<ApiResponse<String>> {
        val scheduledAt = if (req.scheduledAt != null) LocalDateTime.parse(req.scheduledAt) else LocalDateTime.now()
        engine.scheduleNotification(req.title, req.body, req.targetType, req.targetId, req.channel, scheduledAt)
        return ResponseEntity.ok(ApiResponse.success("Scheduled"))
    }

    /**
     * Delivery logs: staff only when unscoped (church-wide audit);
     * a user may read their own delivery log without a staff role.
     */
    @GetMapping("/logs")
    fun getLogs(
        auth: Authentication,
        @RequestParam(required = false) userId: String?
    ) = ResponseEntity.ok(ApiResponse.success(
        run {
            if (userId == null) {
                if (!auth.authorities.map { it.authority }.any { it in setOf("ROLE_ADMIN", "ROLE_SUPER_ADMIN", "ROLE_ELDER", "ROLE_CLERK", "ROLE_PASTOR", "ROLE_MINISTER", "ROLE_SECRETARY") })
                    throw ke.pcea.connect.shared.security.TenantViolationException()
                engine.getLogs()
            } else {
                if (userId != auth.name) throw ke.pcea.connect.shared.security.TenantViolationException()
                engine.getLogsForUser(userId)
            }
        }.map {
            NotificationLogResponse(it.id, it.title, it.body, it.recipientId, it.channel, it.sentAt.toString(), it.status)
        }
    ))
}
