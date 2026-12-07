package ke.pcea.connect.modules.bible.application

import com.fasterxml.jackson.annotation.JsonIgnoreProperties
import ke.pcea.connect.shared.api.BusinessRuleException
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import org.springframework.web.client.RestClient
import java.time.Instant
import java.util.concurrent.ConcurrentHashMap

/**
 * External Bible text provider backed by getbible.net (v2 JSON API).
 *
 * Licensing: getbible.net distributes only freely redistributable translations
 * (public domain / GPL / free-distribution) — so KJV and Swahili are served
 * legitimately. Copyrighted modern translations (NIV) and languages the provider
 * does not carry (Kikuyu, Kamba) are intentionally NOT offered here; the
 * translations endpoint exposes exactly what this provider can legally supply.
 *
 * Caching: full chapters are immutable texts, so responses are cached in memory
 * for [CACHE_TTL_SECONDS]. The translations list is cached for [META_TTL_SECONDS].
 * Stale-while-revalidate: when a refresh fails, the previous value is still served.
 *
 * The provider address is the `app.bible.provider-base-url` setting. Tests point it
 * at a local stand-in server so the suite runs without internet access.
 */
@Service
class BibleProviderService(
    @Value("\${app.bible.provider-base-url:https://api.getbible.net/v2}") private val baseUrl: String
) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    data class ProviderTranslation(
        val abbreviation: String = "",
        val translation: String = "",
        val lang: String = "",
        val language: String = ""
    )

    @JsonIgnoreProperties(ignoreUnknown = true)
    data class ProviderVerse(val verse: Int = 0, val text: String = "")

    @JsonIgnoreProperties(ignoreUnknown = true)
    data class ProviderChapter(
        val translation: String = "",
        val abbreviation: String = "",
        val lang: String = "",
        val language: String = "",
        val book_nr: Int = 0,
        val book_name: String = "",
        val chapter: Int = 0,
        val verses: List<ProviderVerse> = emptyList()
    )

    data class CachedChapter(val chapter: ProviderChapter, val expiresAt: Instant)

    /** The translations this integration legitimately serves, with display metadata. */
    data class TranslationInfo(
        val code: String,
        val name: String,
        val language: String,
        val languageCode: String,
        val displayName: String
    )

    companion object {
        private const val CACHE_TTL_SECONDS = 24L * 60 * 60
        private const val META_TTL_SECONDS = 7L * 24 * 60 * 60
        private const val TIMEOUT_SECONDS = 10

        /**
         * Curated from getbible.net's 117 translations: KJV versification, fully public/
         * freely redistributable, and relevant to PCEA congregations (English + Kiswahili).
         */
        val TRANSLATIONS = listOf(
            TranslationInfo("kjv", "King James Version", "English", "en", "KJV — King James Version"),
            TranslationInfo("swahili", "Swahili", "Swahili", "sw", "Kiswahili — Swahili"),
            TranslationInfo("akjv", "American King James Version", "English", "en", "AKJV — American King James Version"),
            TranslationInfo("shona", "Shona Bible", "Shona", "sn", "Shona Bible"),
            TranslationInfo("aov", "Ou Vertaling", "Afrikaans", "af", "Ou Vertaling — Afrikaans")
        )

        private val BY_CODE = TRANSLATIONS.associateBy { it.code }
        fun isSupported(code: String?) = code != null && BY_CODE.containsKey(code.lowercase())
    }

    private val http: RestClient = RestClient.builder()
        .baseUrl(baseUrl.trimEnd('/'))
        .requestFactory(
            org.springframework.http.client.SimpleClientHttpRequestFactory().apply {
                setConnectTimeout(TIMEOUT_SECONDS * 1000)
                setReadTimeout(TIMEOUT_SECONDS * 1000)
            }
        )
        .build()

    private val chapterCache = ConcurrentHashMap<String, CachedChapter>()
    @Volatile private var translationsCache: List<ProviderTranslation>? = null
    @Volatile private var translationsFetchedAt: Instant = Instant.EPOCH

    /**
     * Full chapters are immutable texts — cache for a day, and on upstream failure
     * serve the previously cached copy (stale-while-revalidate) before erroring.
     */
    fun getChapter(translation: String, bookNr: Int, chapter: Int): ProviderChapter {
        val key = "$translation/$bookNr/$chapter"
        val cached = chapterCache[key]
        if (cached != null && cached.expiresAt.isAfter(Instant.now())) return cached.chapter

        val refreshed = try {
            val fetched = fetchChapter(translation, bookNr, chapter)
            chapterCache[key] = CachedChapter(fetched, Instant.now().plusSeconds(CACHE_TTL_SECONDS))
            fetched
        } catch (e: Exception) {
            if (cached != null) null else
                throw BusinessRuleException("Bible text is temporarily unavailable — please try again shortly.")
        }
        return refreshed ?: cached!!.chapter
    }

    fun getTranslations(): List<ProviderTranslation> {
        val cached = translationsCache
        val fresh = cached != null && translationsFetchedAt.isAfter(Instant.now().minusSeconds(META_TTL_SECONDS))
        if (fresh) return cached!!

        return try {
            // getbible.net returns an OBJECT keyed by abbreviation, not an array.
            val all = http.get()
                .uri("/translations.json")
                .retrieve()
                .body(object : org.springframework.core.ParameterizedTypeReference<Map<String, ProviderTranslation>>() {})
                ?.values?.filter { it.abbreviation.isNotBlank() } ?: emptyList()
            translationsCache = all
            translationsFetchedAt = Instant.now()
            all
        } catch (e: Exception) {
            cached ?: emptyList()
        }
    }

    /**
     * getbible.net embeds raw footnote markup (<FO>…<Fo>) in some translations
     * (e.g. Swahili). Strip it so no markup leaks into the reader.
     */
    private fun sanitizeVerseText(text: String): String =
        text.replace(Regex("</?[A-Za-z]{1,3}[A-Za-z]?>"), "")
            .replace(Regex("\\s+"), " ")
            .trim()

    private fun fetchChapter(translation: String, bookNr: Int, chapter: Int): ProviderChapter =
        http.get()
            .uri("/{translation}/{bookNr}/{chapter}.json", translation.lowercase(), bookNr, chapter)
            .retrieve()
            .body(ProviderChapter::class.java)
            ?.let { ch -> ch.copy(verses = ch.verses.map { v -> v.copy(text = sanitizeVerseText(v.text)) }) }
            ?: throw BusinessRuleException("That chapter is not available in this translation.")
}
