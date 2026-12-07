package ke.pcea.connect.modules.events.application
import ke.pcea.connect.modules.events.domain.*
import ke.pcea.connect.modules.events.infrastructure.*
import ke.pcea.connect.modules.identity.infrastructure.UserRepository
import ke.pcea.connect.shared.api.BusinessRuleException
import ke.pcea.connect.shared.security.TenantViolationException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDateTime
import java.util.UUID

@Service
@Transactional
class EventService(
    private val eventRepo: EventRepository,
    private val regRepo: EventRegistrationRepository,
    private val users: UserRepository
) {
    /** Congregation ownership is derived from the organizer (authenticated principal). */
    fun createEvent(title: String, description: String, type: EventType, location: String, organizerId: String,
                    startTime: LocalDateTime, endTime: LocalDateTime?, maxAttendees: Int,
                    requiresRegistration: Boolean, qrCheckInEnabled: Boolean,
                    recurrenceType: RecurrenceType, recurrenceEndDate: LocalDateTime?): Event {
        val congregationId = users.findById(organizerId)
            .orElseThrow { BusinessRuleException("User not found") }
            .congregation?.id
            ?: throw BusinessRuleException("Join a congregation before creating events")
        val event = Event(title = title, description = description, type = type, location = location,
            organizerId = organizerId, congregationId = congregationId, startTime = startTime, endTime = endTime,
            maxAttendees = maxAttendees,
            requiresRegistration = requiresRegistration, qrCheckInEnabled = qrCheckInEnabled,
            recurrenceType = recurrenceType, recurrenceEndDate = recurrenceEndDate)
        return eventRepo.save(event)
    }

    fun getAllEvents(): List<Event> = eventRepo.findAllByOrderByStartTimeAsc()

    fun getEventsForMember(userId: String?): List<Event> {
        val congregationId = userId?.let { users.findById(it).orElse(null) }?.congregation?.id
            ?: return emptyList()
        return eventRepo.findAllByOrderByStartTimeAsc().filter { it.congregationId == congregationId }
    }
    fun getPublishedEvents(): List<Event> = eventRepo.findByStatus(EventStatus.PUBLISHED)
    fun getEvent(id: String): Event = eventRepo.findById(id).orElseThrow { BusinessRuleException("Event not found") }

    /** Publish is a mutation on a tenant resource — caller must be staff of the owning church. */
    fun publishEvent(eventId: String, moderatorId: String): Event {
        val event = getEvent(eventId)
        requireStaffOfTenant(moderatorId, event)
        event.status = EventStatus.PUBLISHED
        return eventRepo.save(event)
    }

    /** userId is ALWAYS the authenticated principal — the request body cannot register anyone else. */
    fun registerForEvent(eventId: String, userId: String): EventRegistration {
        val event = getEvent(eventId)
        if (event.status != EventStatus.PUBLISHED) throw BusinessRuleException("Event not open for registration")
        if (event.maxAttendees > 0) {
            val currentCount = regRepo.countByEventIdAndStatus(eventId, RegistrationStatus.REGISTERED)
            if (currentCount >= event.maxAttendees) throw BusinessRuleException("Event is full")
        }
        val existing = regRepo.findByEventIdAndUserId(eventId, userId)
        if (existing != null) throw BusinessRuleException("Already registered")
        val ticketCode = UUID.randomUUID().toString().take(8).uppercase()
        return regRepo.save(EventRegistration(event = event, userId = userId, ticketCode = ticketCode))
    }

    fun checkIn(ticketCode: String): EventRegistration {
        val reg = regRepo.findAll().find { it.ticketCode == ticketCode }
            ?: throw BusinessRuleException("Invalid ticket code")
        reg.status = RegistrationStatus.ATTENDED
        reg.attendedAt = LocalDateTime.now()
        return regRepo.save(reg)
    }

    /** Registration rosters include ticket codes (check-in secrets) — staff of the owning church only. */
    fun getRegistrationsForEvent(eventId: String, requesterId: String): List<EventRegistration> {
        val event = getEvent(eventId)
        requireStaffOfTenant(requesterId, event)
        return regRepo.findByEventId(eventId)
    }

    private fun requireStaffOfTenant(userId: String, event: Event) {
        val user = users.findById(userId).orElseThrow { TenantViolationException() }
        if (user.congregation?.id != event.congregationId || !ke.pcea.connect.shared.security.Roles.isStaff(user.roles)) {
            throw TenantViolationException()
        }
    }
}
