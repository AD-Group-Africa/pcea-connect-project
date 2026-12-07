package ke.pcea.connect.modules.bible.api.controller

import ke.pcea.connect.modules.bible.application.BibleProviderService
import ke.pcea.connect.modules.bible.infrastructure.BibleBookRepository
import ke.pcea.connect.shared.api.ApiResponse
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

/**
 * Bible translation + chapter text endpoints backed by getbible.net.
 *
 * A translation is only ever advertised if the provider legitimately carries it;
 * the frontend renders exactly what these endpoints return and never fabricates text.
 *
 * Book identity stays with the existing `bible_books` table (seeded 1–66 in KJV
 * canon order): `order_index` maps directly onto the getbible.net `book_nr`,
 * so no second book catalogue is introduced.
 */
@RestController
@RequestMapping("/api/bible")
class BibleProviderController(
    private val provider: BibleProviderService,
    private val bookRepo: BibleBookRepository
) {

    @GetMapping("/translations")
    fun getTranslations(): ResponseEntity<ApiResponse<List<Map<String, String>>>> {
        val supported = BibleProviderService.TRANSLATIONS.mapNotNull { t ->
            val meta = provider.getTranslations().find { it.abbreviation.equals(t.code, ignoreCase = true) }
            if (meta == null) null else mapOf(
                "code" to t.code,
                "name" to t.name,
                "language" to t.language,
                "languageCode" to t.languageCode,
                "displayName" to t.displayName
            )
        }
        return ResponseEntity.ok(ApiResponse.success(supported))
    }

    /**
     * Chapter text for the requested translation.
     * `bookId` is the app's seeded `bible_books` id; translation must be one of the
     * provider-supported codes (404 with a safe message otherwise).
     */
    @GetMapping("/chapters/{bookId}/{chapter}")
    fun getChapter(
        @PathVariable bookId: String,
        @PathVariable chapter: Int,
        @RequestParam(defaultValue = "kjv") translation: String
    ): ResponseEntity<ApiResponse<Map<String, Any>>> {
        if (!BibleProviderService.isSupported(translation)) {
            return ResponseEntity.status(404)
                .body(ApiResponse<Map<String, Any>>(false, "That Bible translation is not available", null))
        }
        val book = bookRepo.findById(bookId).orElse(null)
            ?: return ResponseEntity.status(404)
                .body(ApiResponse<Map<String, Any>>(false, "Bible book not found", null))
        if (chapter < 1 || chapter > 150 || book.orderIndex !in 1..66) {
            return ResponseEntity.ok(ApiResponse.success(
                mapOf("verses" to emptyList<Map<String, Any>>(), "bookName" to book.name, "translation" to translation)
            ))
        }
        val c = provider.getChapter(translation, book.orderIndex, chapter)
        return ResponseEntity.ok(ApiResponse.success(mapOf(
            "bookName" to c.book_name,
            "translation" to c.translation,
            "translationCode" to c.abbreviation,
            "language" to c.language,
            "verses" to c.verses.map { mapOf("verse" to it.verse, "text" to it.text) }
        )))
    }
}
