package ke.pcea.connect

import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus

/**
 * Bible integration: translations + chapter endpoints.
 * Exercises the contract the reader depends on — version list, chapter text,
 * book-id resolution from the seeded catalogue, and safe failures for
 * unsupported translations / bad books / out-of-range chapters.
 *
 * The provider is the local stand-in [FakeBibleProvider], which serves saved copies
 * of getbible.net responses, so these tests run without internet access.
 */
class BibleIntegrationTest : AbstractIntegrationTest() {

    @Test
    fun `translations endpoint returns only provider-supported versions`() {
        val member = registerUser()
        val res = get("/api/bible/translations", member.token)
        assertOk(res)
        val list = res.path("data")
        check(list.isArray && list.size() >= 2) { "Expected >=2 translations, got ${res}" }
        val codes = list.map { it.path("code").asText() }
        check("kjv" in codes) { "KJV missing: $codes" }
        check("swahili" in codes) { "Swahili missing: $codes" }
        // Provider must not advertise copyrighted translations it cannot legally serve
        check("niv" !in codes) { "NIV must not be advertised: $codes" }
        // Translation metadata must be truthful
        val kjv = list.first { it.path("code").asText() == "kjv" }
        check(kjv.path("name").asText() == "King James Version") { "Bad KJV meta: $kjv" }
    }

    @Test
    fun `chapter text resolves seeded book id and returns verses`() {
        val member = registerUser()
        val res = get("/api/bible/chapters/book-joh/3?translation=kjv", member.token)
        assertOk(res)
        val verses = res.path("data").path("verses")
        check(verses.isArray && verses.size() >= 3) { "Expected full John 3, got ${res}" }
        check(res.path("data").path("bookName").asText() == "John") { "Expected book John, got ${res}" }
        val v16 = verses.firstOrNull { it.path("verse").asInt() == 16 }
        check(v16 != null && v16.path("text").asText().contains("God so loved")) {
            "John 3:16 missing: $verses"
        }
    }

    @Test
    fun `swahili chapter preserves the same chapter in translation`() {
        val member = registerUser()
        val res = get("/api/bible/chapters/book-joh/3?translation=swahili", member.token)
        assertOk(res)
        val verses = res.path("data").path("verses")
        check(verses.isArray && verses.size() >= 3) { "Expected Yohana 3, got ${res}" }
        check(res.path("data").path("bookName").asText() == "Yohana") { "Expected Yohana, got ${res}" }
        check(verses.any { it.path("verse").asInt() == 16 && it.path("text").asText().contains("Mungu aliupenda ulimwengu") }) {
            "Swahili John 3:16 missing: ${res}"
        }
        // The provider's footnote markup is removed before the text reaches the reader.
        check(verses.none { it.path("text").asText().contains("<") }) { "Markup leaked into the text: $verses" }
    }

    @Test
    fun `seeded books endpoint still works alongside the provider`() {
        val member = registerUser()
        val res = get("/api/bible/books", member.token)
        assertOk(res)
        val books = res.path("data")
        check(books.isArray && books.size() == 66) { "Expected 66 books, got ${books.size()}" }
        val john = books.first { it.path("name").asText() == "John" }
        check(john.path("id").asText() == "book-joh") { "book id changed: $john" }
    }

    @Test
    fun `unsupported translation and unknown book return safe 404s`() {
        val member = registerUser()
        val bad = get("/api/bible/chapters/book-joh/3?translation=niv", member.token)
        check(!bad.path("success").asBoolean()) { "Expected failure envelope, got $bad" }
        check(bad.path("message").asText().contains("not available")) { "Safe message expected: $bad" }

        val missing = get("/api/bible/chapters/book-notabook/1?translation=kjv", member.token)
        check(!missing.path("success").asBoolean()) { "Expected failure envelope, got $missing" }
        check(missing.path("message").asText() == "Bible book not found") { "Safe message expected: $missing" }
    }

    @Test
    fun `a chapter the provider cannot supply returns a safe message`() {
        val member = registerUser()
        // The stand-in has no saved copy of John 4, so it answers 404 like an unreachable provider.
        val res = get("/api/bible/chapters/book-joh/4?translation=kjv", member.token)
        check(!res.path("success").asBoolean()) { "Expected failure envelope, got $res" }
        check(res.path("message").asText().contains("temporarily unavailable")) { "Safe message expected: $res" }
    }

    @Test
    fun `out-of-range chapter returns empty result not an error`() {
        val member = registerUser()
        val res = get("/api/bible/chapters/book-joh/999?translation=kjv", member.token)
        assertOk(res)
        check(res.path("data").path("verses").isEmpty) { "Expected empty verses, got ${res}" }
    }
}
