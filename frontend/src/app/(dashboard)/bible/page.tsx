"use client"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import api, { apiErrorMessage } from "@/lib/api"
import { getUserId } from "@/lib/auth"
import { BookOpen, Bookmark, Calendar, Check, ChevronLeft, ChevronRight, Heart, Highlighter, RefreshCw, Share2, TriangleAlert } from "lucide-react"

interface Book { id: string; name: string; testament: string }
interface Translation { code: string; name: string; language: string; languageCode: string; displayName: string }
interface Verse { verse: number; text: string }
interface ChapterData { bookName: string; translation: string; translationCode: string; language: string; verses: Verse[] }
interface BookmarkData { id: string; bookId: string; chapter: number; verse: number; label: string }
interface HighlightData { id: string; verseId: string; color: string }
interface PlanData { id: string; name: string; description: string; days: number }
interface ProgressData { planId: string; currentDay: number; completed: boolean }
interface Devotional { title: string; verseRef: string; content: string; author: string; date: string }

/**
 * KJV-canon chapter counts keyed by book NAME. Book ids differ between
 * environments (local H2 seeds UUIDs; the Postgres migration seeds stable
 * `book-xxx` ids), but book names are identical everywhere — so the reader
 * resolves ids from the catalogue and never assumes an id format.
 */
const CHAPTER_COUNTS: Record<string, number> = {
  Genesis: 50, Exodus: 40, Leviticus: 27, Numbers: 36, Deuteronomy: 34,
  Joshua: 24, Judges: 21, Ruth: 4, "1 Samuel": 31, "2 Samuel": 24,
  "1 Kings": 22, "2 Kings": 25, "1 Chronicles": 29, "2 Chronicles": 36, Ezra: 10,
  Nehemiah: 13, Esther: 10, Job: 42, Psalms: 150, Proverbs: 31,
  Ecclesiastes: 12, "Song of Solomon": 8, Isaiah: 66, Jeremiah: 52, Lamentations: 5,
  Ezekiel: 48, Daniel: 12, Hosea: 14, Joel: 3, Amos: 9,
  Obadiah: 1, Jonah: 4, Micah: 7, Nahum: 3, Habakkuk: 3,
  Zephaniah: 3, Haggai: 2, Zechariah: 14, Malachi: 4,
  Matthew: 28, Mark: 16, Luke: 24, John: 21, Acts: 28,
  Romans: 16, "1 Corinthians": 16, "2 Corinthians": 13, Galatians: 6, Ephesians: 6,
  Philippians: 4, Colossians: 4, "1 Thessalonians": 5, "2 Thessalonians": 3, "1 Timothy": 6,
  "2 Timothy": 4, Titus: 3, Philemon: 1, Hebrews: 13, James: 5,
  "1 Peter": 5, "2 Peter": 3, "1 John": 5, "2 John": 1, "3 John": 1,
  Jude: 1, Revelation: 22,
}

/** Canonical reading order used for prev/next book navigation. */
const CANON_ORDER = Object.keys(CHAPTER_COUNTS)

const LS_KEY = "pcea.bible.location"

function chapterCount(bookName: string | undefined): number {
  return (bookName && CHAPTER_COUNTS[bookName]) || 1
}

export default function BiblePage() {
  const [mounted, setMounted] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  // Reading location — ids always come from the catalogue, never hardcoded.
  const [books, setBooks] = useState<Book[]>([])
  const [translations, setTranslations] = useState<Translation[]>([])
  const [translation, setTranslation] = useState("kjv")
  const [selectedBookId, setSelectedBookId] = useState("")
  const [chapter, setChapter] = useState(3)

  const [chapterData, setChapterData] = useState<ChapterData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestSeq = useRef(0)

  const [bookmarks, setBookmarks] = useState<BookmarkData[]>([])
  const [highlights, setHighlights] = useState<HighlightData[]>([])
  const [plans, setPlans] = useState<PlanData[]>([])
  const [progress, setProgress] = useState<ProgressData | null>(null)
  const [devotional, setDevotional] = useState<Devotional | null>(null)
  const [streak, setStreak] = useState(0)

  const orderedBooks = useMemo(
    () => [...books].sort((a, b) => CANON_ORDER.indexOf(a.name) - CANON_ORDER.indexOf(b.name)),
    [books]
  )
  const bookMeta = orderedBooks.find((b) => b.id === selectedBookId)
  const bookName = bookMeta?.name ?? ""

  // Initial load: restore last location, fetch catalogues.
  useEffect(() => {
    setMounted(true)
    const uid = getUserId()
    setUserId(uid)
    if (!uid) { setLoading(false); return }

    let saved: { translation?: string; bookId?: string; chapter?: number } | null = null
    try {
      const raw = localStorage.getItem(LS_KEY)
      if (raw) saved = JSON.parse(raw)
    } catch { /* corrupt storage — fall back to defaults */ }
    if (saved?.translation) setTranslation(saved.translation)

    Promise.all([api.get("/api/bible/books"), api.get("/api/bible/translations")])
      .then(([booksRes, trRes]) => {
        const list: Book[] = booksRes.data.data || []
        setBooks(list)
        const trs: Translation[] = trRes.data.data || []
        setTranslations(trs)
        if (!trs.length) {
          // Provider unreachable: show a clear message instead of an endless skeleton.
          setLoading(false)
          setError("Bible text is temporarily unavailable because the Bible service could not be reached. Please try again shortly.")
        }
        // Resolve the restored (or default John 3) book against real catalogue ids.
        const byId = list.find((b) => b.id === saved?.bookId)
        const fallback = list.find((b) => b.name === "John") || list[0]
        const chosen = byId || fallback
        if (chosen) setSelectedBookId(chosen.id)
        const max = chapterCount(chosen?.name)
        if (saved?.chapter && saved.chapter >= 1 && saved.chapter <= max) setChapter(saved.chapter)
      })
      .catch((e) => {
        setLoading(false)
        setError(apiErrorMessage(e, "Could not load the Bible library. Check your connection and retry."))
      })

    api.get("/api/bible/bookmarks").then(r => setBookmarks(r.data.data || [])).catch(() => {})
    api.get("/api/bible/highlights").then(r => setHighlights(r.data.data || [])).catch(() => {})
    api.get("/api/bible/plans").then(r => setPlans(r.data.data || [])).catch(() => {})
    api.get("/api/bible/devotional").then(r => setDevotional(r.data.data)).catch(() => {})
    api.get("/api/bible/reading-streak").then(r => setStreak(r.data.data?.streak || 0)).catch(() => {})
  }, [])

  // Chapter loading — preserves location when switching translation, cancels stale
  // responses, and surfaces real errors with a retry path.
  const loadChapter = useCallback(async (id: string, ch: number, tr: string) => {
    if (!getUserId() || !id) return
    const seq = ++requestSeq.current
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/api/bible/chapters/${id}/${ch}`, { params: { translation: tr } })
      if (seq !== requestSeq.current) return
      const data = res.data.data as ChapterData
      if (!data || !Array.isArray(data.verses)) throw new Error("Empty chapter")
      setChapterData(data)
    } catch (e) {
      if (seq !== requestSeq.current) return
      setChapterData(null)
      setError(apiErrorMessage(e, "Could not load this chapter. Check your connection and retry."))
    } finally {
      if (seq === requestSeq.current) setLoading(false)
    }
    // Reading streak — fire and forget.
    api.post("/api/bible/reading-streak").then(r => setStreak(r.data.data?.streak || 0)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!mounted || !userId || !selectedBookId || !translations.length) return
    loadChapter(selectedBookId, chapter, translation)
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ translation, bookId: selectedBookId, chapter }))
    } catch { /* storage unavailable — non-essential */ }
  }, [mounted, userId, selectedBookId, chapter, translation, loadChapter])

  const goToBook = (id: string) => {
    const meta = orderedBooks.find((b) => b.id === id)
    setSelectedBookId(id)
    setChapter(1)
    void meta
  }

  const goPrev = () => {
    if (chapter > 1) { setChapter(chapter - 1); return }
    const idx = CANON_ORDER.indexOf(bookName)
    const prevName = CANON_ORDER[idx - 1]
    const prev = orderedBooks.find((b) => b.name === prevName)
    if (prev) { setSelectedBookId(prev.id); setChapter(chapterCount(prev.name)) }
  }
  const goNext = () => {
    if (bookName && chapter < chapterCount(bookName)) { setChapter(chapter + 1); return }
    const idx = CANON_ORDER.indexOf(bookName)
    const nextName = CANON_ORDER[idx + 1]
    const next = orderedBooks.find((b) => b.name === nextName)
    if (next) { setSelectedBookId(next.id); setChapter(1) }
  }
  const atFirst = bookName === CANON_ORDER[0] && chapter === 1
  const atLast = bookName === CANON_ORDER[CANON_ORDER.length - 1] && chapter === chapterCount(bookName)

  const verseKey = (name: string, ch: number, verse: number) => `${name}-${ch}-${verse}`

  const handleAddBookmark = async (v: Verse) => {
    try {
      await api.post("/api/bible/bookmarks", { bookId: selectedBookId, chapter, verse: v.verse, label: "" })
      const res = await api.get("/api/bible/bookmarks")
      setBookmarks(res.data.data || [])
      toast.success("Verse bookmarked")
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not bookmark this verse"))
    }
  }

  const handleAddHighlight = async (v: Verse) => {
    try {
      await api.post("/api/bible/highlights", { verseId: verseKey(bookName, chapter, v.verse), color: "#FEC305" })
      const res = await api.get("/api/bible/highlights")
      setHighlights(res.data.data || [])
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not highlight this verse"))
    }
  }

  const handleShareVerse = async (v: Verse) => {
    const reference = `${bookName} ${chapter}:${v.verse}`
    const payload = `"${v.text}" — ${reference} (${chapterData?.translation ?? ""})`
    try {
      if (navigator.share) {
        await navigator.share({ title: reference, text: payload })
        return
      }
      await navigator.clipboard.writeText(payload)
      toast.success("Verse copied to clipboard")
    } catch {
      toast.error("Could not share this verse")
    }
  }

  if (!mounted || !userId) return null

  const bookmarkedVerses = new Set(bookmarks.filter(b => b.bookId === selectedBookId && b.chapter === chapter).map(b => b.verse))
  const highlightedKeys = new Set(highlights.map(h => h.verseId))

  return (
    <div className="space-y-6 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-[2rem] font-semibold leading-tight tracking-tight">Bible</h1>
          <p className="text-sm text-muted-foreground mt-1">Read, highlight and share God&apos;s Word.</p>
        </div>
        <Badge variant="outline" className="gap-1.5 border-border text-foreground/85">
          <Heart className="h-3.5 w-3.5 text-flame" aria-hidden />
          {streak} day streak
        </Badge>
      </div>

      <Tabs defaultValue="read" className="w-full">
        <TabsList className="mb-4 grid w-full grid-cols-2 gap-1 group-data-[orientation=horizontal]/tabs:h-auto sm:inline-flex sm:w-auto">
          <TabsTrigger value="read"><BookOpen className="mr-2 h-4 w-4" /> Read</TabsTrigger>
          <TabsTrigger value="bookmarks"><Bookmark className="mr-2 h-4 w-4" /> Bookmarks</TabsTrigger>
          <TabsTrigger value="plans"><Calendar className="mr-2 h-4 w-4" /> Plans</TabsTrigger>
          <TabsTrigger value="devotional"><Heart className="mr-2 h-4 w-4" /> Devotional</TabsTrigger>
        </TabsList>

        <TabsContent value="read" className="space-y-4">
          {/* Reader toolbar: translation · book · chapter · prev/next */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto]">
            <div className="space-y-1.5">
              <Label htmlFor="bible-translation" className="text-xs text-muted-foreground">Translation</Label>
              <Select value={translation} onValueChange={setTranslation}>
                <SelectTrigger id="bible-translation" aria-label="Bible translation" className="w-full">
                  <SelectValue placeholder={translations.length ? "Choose translation" : "Loading…"} />
                </SelectTrigger>
                <SelectContent>
                  {translations.map(t => (
                    <SelectItem key={t.code} value={t.code}>{t.displayName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bible-book" className="text-xs text-muted-foreground">Book</Label>
              <Select value={selectedBookId || undefined} onValueChange={goToBook}>
                <SelectTrigger id="bible-book" aria-label="Bible book" className="w-full">
                  <SelectValue placeholder={books.length ? "Choose book" : "Loading…"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Old Testament</SelectLabel>
                    {orderedBooks.filter(b => b.testament === "OLD").map(b => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>New Testament</SelectLabel>
                    {orderedBooks.filter(b => b.testament === "NEW").map(b => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bible-chapter" className="text-xs text-muted-foreground">Chapter</Label>
              <Select value={String(chapter)} onValueChange={(v) => setChapter(parseInt(v, 10))}>
                <SelectTrigger id="bible-chapter" aria-label="Chapter number" className="w-full lg:w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: chapterCount(bookName) }, (_, i) => i + 1).map(n => (
                    <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button variant="outline" size="icon" onClick={goPrev} disabled={atFirst} aria-label="Previous chapter">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={goNext} disabled={atLast} aria-label="Next chapter">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Passage header — book/chapter + current translation, from the provider itself */}
          {chapterData && !loading && !error && (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border pb-3">
              <h2 className="font-display text-2xl font-semibold">{chapterData.bookName} {chapter}</h2>
              <span className="text-sm text-muted-foreground/80">
                {chapterData.translation}
                {chapterData.language && chapterData.language !== "English" ? ` · ${chapterData.language}` : ""}
              </span>
            </div>
          )}

          {/* Loading — reading-shaped skeleton */}
          {loading && (
            <div className="space-y-3 py-2" aria-live="polite" aria-busy="true">
              <span className="sr-only">Loading chapter…</span>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-4 w-6 shrink-0" />
                  <Skeleton className="h-4" style={{ width: `${72 + ((i * 13) % 24)}%` }} />
                </div>
              ))}
            </div>
          )}

          {/* Error — safe message + retry */}
          {!loading && error && (
            <Card className="border-flame/40 bg-card">
              <CardContent className="flex flex-col items-start gap-3 p-6">
                <div className="flex items-center gap-2 text-flame">
                  <TriangleAlert className="h-5 w-5" aria-hidden />
                  <span className="font-medium">Something went wrong</span>
                </div>
                <p className="text-sm text-muted-foreground">{error}</p>
                <Button variant="outline" onClick={() => loadChapter(selectedBookId, chapter, translation)}>
                  <RefreshCw className="mr-2 h-4 w-4" /> Try again
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Empty — chapter exists but the provider has no text for it */}
          {!loading && !error && chapterData && chapterData.verses.length === 0 && (
            <Card className="bg-card">
              <CardContent className="p-8 text-center">
                <BookOpen className="mx-auto mb-3 h-8 w-8 text-muted-foreground/80" aria-hidden />
                <p className="font-medium">This chapter isn&apos;t available here</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {chapterData.bookName || "This book"} {chapter} has no text in {chapterData.translation || "this translation"}.
                  Try another translation.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Verses */}
          {!loading && !error && chapterData && chapterData.verses.length > 0 && (
            <div className="max-w-prose">
              <p className="text-[17px] leading-8 font-serif">
                {chapterData.verses.map(v => {
                  const key = verseKey(bookName, chapter, v.verse)
                  const highlighted = highlightedKeys.has(key)
                  return (
                    <span
                      key={v.verse}
                      className={`group relative mr-1 ${highlighted ? "rounded bg-flame/20" : ""}`}
                    >
                      <sup className="mr-1 select-none text-xs font-bold text-[--primary]">{v.verse}</sup>
                      {v.text}{" "}
                      <span className="inline-flex translate-y-[-2px] items-center gap-0.5 opacity-100 transition sm:absolute sm:-right-1 sm:top-0 sm:translate-x-full sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <button
                          onClick={() => handleAddBookmark(v)}
                          aria-label={`Bookmark verse ${v.verse}`}
                          className="rounded p-1 text-muted-foreground/80 hover:text-foreground"
                        >
                          {bookmarkedVerses.has(v.verse) ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          onClick={() => handleAddHighlight(v)}
                          aria-label={`Highlight verse ${v.verse}`}
                          className="rounded p-1 text-muted-foreground/80 hover:text-foreground"
                        >
                          <Highlighter className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleShareVerse(v)}
                          aria-label={`Share verse ${v.verse}`}
                          className="rounded p-1 text-muted-foreground/80 hover:text-foreground"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    </span>
                  )
                })}
              </p>
            </div>
          )}

          {/* Chapter navigation */}
          {!loading && !error && chapterData && (
            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button variant="ghost" onClick={goPrev} disabled={atFirst}>
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <span className="text-xs text-muted-foreground/80">
                {bookName} {chapter} of {chapterCount(bookName)}
              </span>
              <Button variant="ghost" onClick={goNext} disabled={atLast}>
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="bookmarks">
          {bookmarks.length === 0 ? (
            <Card className="bg-card">
              <CardContent className="p-8 text-center">
                <Bookmark className="mx-auto mb-3 h-8 w-8 text-muted-foreground/80" aria-hidden />
                <p className="font-medium">No bookmarks yet</p>
                <p className="mt-1 text-sm text-muted-foreground">Bookmark verses while reading to find them again quickly.</p>
              </CardContent>
            </Card>
          ) : (
            bookmarks.map(bm => {
              const name = orderedBooks.find(b => b.id === bm.bookId)?.name ?? bm.bookId
              return (
                <Card key={bm.id} className="bg-card mb-2">
                  <CardContent className="p-4 text-foreground flex items-center justify-between">
                    <button
                      className="text-left hover:underline"
                      onClick={() => { setSelectedBookId(bm.bookId); setChapter(bm.chapter) }}
                    >
                      {bm.label || `${name} ${bm.chapter}:${bm.verse}`}
                    </button>
                    <span className="text-xs text-muted-foreground/80">Tap to open</span>
                  </CardContent>
                </Card>
              )
            })
          )}
        </TabsContent>

        <TabsContent value="plans">
          {plans.length === 0 ? (
            <Card className="bg-card">
              <CardContent className="p-8 text-center">
                <Calendar className="mx-auto mb-3 h-8 w-8 text-muted-foreground/80" aria-hidden />
                <p className="font-medium">No reading plans available</p>
                <p className="mt-1 text-sm text-muted-foreground">Check back soon — plans are curated by your church.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {plans.map(p => (
                <Card key={p.id} className="bg-card">
                  <CardHeader><CardTitle className="text-foreground">{p.name}</CardTitle></CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{p.description}</p>
                    <Button
                      className="mt-2 bg-primary hover:bg-primary/90"
                      onClick={async () => {
                        try {
                          await api.post(`/api/bible/plans/${p.id}/start`)
                          const res = await api.get(`/api/bible/plans/${p.id}/progress`)
                          setProgress(res.data.data)
                          toast.success("Reading plan started")
                        } catch (e) {
                          toast.error(apiErrorMessage(e, "Could not start this reading plan"))
                        }
                      }}
                    >Start / Continue</Button>
                    {progress && progress.planId === p.id && (
                      <p className="text-sm mt-2 text-muted-foreground">Day {progress.currentDay} of {p.days}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="devotional">
          {devotional ? (
            <Card className="bg-card">
              <CardHeader><CardTitle className="text-foreground">{devotional.title}</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm font-medium text-muted-foreground">{devotional.verseRef}</p>
                <p className="mt-2 text-muted-foreground">{devotional.content}</p>
                <p className="text-xs text-muted-foreground/80 mt-4">— {devotional.author}, {devotional.date}</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card">
              <CardContent className="p-8 text-center">
                <Heart className="mx-auto mb-3 h-8 w-8 text-muted-foreground/80" aria-hidden />
                <p className="font-medium">No devotional for today</p>
                <p className="mt-1 text-sm text-muted-foreground">A new devotional is published each morning.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
