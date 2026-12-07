package ke.pcea.connect.config

import ke.pcea.connect.modules.bible.domain.BibleBook
import ke.pcea.connect.modules.bible.domain.BibleVerse
import ke.pcea.connect.modules.bible.infrastructure.BibleBookRepository
import ke.pcea.connect.modules.bible.infrastructure.BibleVerseRepository
import org.springframework.boot.CommandLineRunner
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.context.annotation.Profile

/**
 * Seeds the structural Bible catalogue on the local H2 profile.
 *
 * The production migration chain (V027/V028) contains Postgres-oriented SQL, so
 * Flyway is disabled locally — which previously left the Bible tab empty on every
 * fresh dev environment. This runner reaches parity with what V028 applies on
 * PostgreSQL: the 66 canon books plus the existing public-domain KJV sample verse
 * (and its Swahili rendering) already in the migration. It is idempotent: it only
 * inserts when the tables are empty, and it never runs outside the local profile.
 */
@Configuration
class LocalBibleSeeder {

    private val books = listOf(
        "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth",
        "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra",
        "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon",
        "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
        "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah",
        "Malachi", "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians",
        "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians",
        "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James",
        "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation",
    )

    @Bean
    @Profile("local")
    fun seedBibleLocally(
        bookRepo: BibleBookRepository,
        verseRepo: BibleVerseRepository,
    ): CommandLineRunner = CommandLineRunner {
        if (bookRepo.count() == 0L) {
            books.forEachIndexed { index, name ->
                val id = "book-" + name.lowercase().filter { it.isLetterOrDigit() }
                    .replace(Regex("^([0-9])"), "_$1")
                bookRepo.save(
                    BibleBook(
                        id = id,
                        name = name,
                        testament = if (index < 39) "OLD" else "NEW",
                        orderIndex = index + 1,
                    ),
                )
            }
            // Parity with V028: the KJV sample verse and its Swahili rendering.
            // BibleVerse ids are UUID-generated, so key the rows to the actual
            // saved John book id rather than the migration's literal 'book-joh'.
            val john = bookRepo.findAll().firstOrNull { it.name == "John" }
            if (john != null) {
                verseRepo.saveAll(
                    listOf(
                        BibleVerse(
                            id = "verse-kjv-john316", bookId = john.id, chapter = 3, verse = 16,
                            text = "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
                            translation = "KJV",
                        ),
                        BibleVerse(
                            id = "verse-swh-john316", bookId = john.id, chapter = 3, verse = 16,
                            text = "Kwa maana Mungu aliupenda ulimwengu hivi, hata akamtoa Mwana wake wa pekee, ili kila amwaminiye asipotee, bali awe na uzima wa milele.",
                            translation = "SWAHILI",
                        ),
                    ),
                )
            }
        }
    }
}
