"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { PageTransition } from "@/components/page-transition"
import api from "@/lib/api"
import { getRoles } from "@/lib/auth"
import { Calendar, Clock, Play, Radio, User, Video, Wrench } from "lucide-react"

interface Stream {
  id: string
  title: string
  description: string
  preacher: string
  embedUrl: string
  scheduledAt: string
  status: string
}

interface Sermon {
  id: string
  title: string
  preacher: string
  videoUrl: string
  publishedAt: string
}

/**
 * SERVICES — one of the five primary congregant destinations.
 *
 * Members see: what is live, what is next, recent services and sermons.
 * They never see media-management tooling here; authorised roles get a single
 * unobtrusive link to the management surface (/livestream, /sermons).
 */
export default function ServicesPage() {
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [streams, setStreams] = useState<Stream[]>([])
  const [sermons, setSermons] = useState<Sermon[]>([])
  const [isMediaTeam, setIsMediaTeam] = useState(false)

  useEffect(() => {
    setMounted(true)
    setIsMediaTeam(["MEDIA_TEAM", "ADMIN", "SUPER_ADMIN", "ELDER", "CLERK", "PASTOR", "MINISTER", "SECRETARY"]
      .some((r) => getRoles().includes(r)))
    Promise.allSettled([
      api.get("/api/livestream"),
      api.get("/api/media/sermons"),
    ]).then(([streamRes, sermonRes]) => {
      if (streamRes.status === "fulfilled") setStreams(streamRes.value.data.data || [])
      if (sermonRes.status === "fulfilled") setSermons((sermonRes.value.data.data || []).slice(0, 4))
      setLoading(false)
    })
  }, [])

  if (!mounted) return null

  const live = streams.find((s) => s.status === "LIVE") || null
  const upcoming = streams
    .filter((s) => s.status === "SCHEDULED")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  const recent = streams
    .filter((s) => s.status === "ENDED")
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
    .slice(0, 4)

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })

  if (loading) return <ServicesSkeleton />

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Services</h1>
            <p className="text-gray-400 mt-0.5 text-sm">Worship live, join upcoming services, revisit recent ones</p>
          </div>
          {isMediaTeam && (
            <Link
              href="/livestream"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-white/10 hover:text-white"
            >
              <Wrench className="h-3.5 w-3.5" /> Manage media
            </Link>
          )}
        </div>

        {/* Live now */}
        {live ? (
          <Link href="/livestream" className="block">
            <Card className="border border-red-800/60 bg-gradient-to-br from-red-950/60 to-card shadow-xl hover:shadow-2xl transition-shadow">
              <CardContent className="p-5 sm:p-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                  </span>
                  <span className="text-sm font-bold tracking-wide text-red-300">LIVE NOW</span>
                </div>
                <h2 className="text-xl font-bold text-white">{live.title}</h2>
                {live.preacher && (
                  <p className="text-sm text-gray-300 mt-1 flex items-center gap-1.5"><User className="h-4 w-4 text-red-300" /> {live.preacher}</p>
                )}
                <span className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500">
                  <Play className="h-4 w-4" /> Watch the service
                </span>
              </CardContent>
            </Card>
          </Link>
        ) : upcoming.length > 0 ? (
          <Card className="border border-blue-800/50 bg-gradient-to-br from-blue-950/40 to-card shadow-lg">
            <CardContent className="p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-300 mb-1">Next service</p>
              <h2 className="text-xl font-bold text-white">{upcoming[0].title}</h2>
              <p className="text-sm text-gray-300 mt-1 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-blue-300" /> {fmtDate(upcoming[0].scheduledAt)}
              </p>
              {upcoming[0].preacher && <p className="text-sm text-gray-300 flex items-center gap-1.5 mt-0.5"><User className="h-4 w-4 text-blue-300" /> {upcoming[0].preacher}</p>}
            </CardContent>
          </Card>
        ) : (
          <Card className="bg-card border-0 shadow-lg">
            <CardContent className="p-5 sm:p-6 text-center">
              <Radio className="h-10 w-10 mx-auto mb-2 text-gray-600" />
              <p className="text-gray-400 text-sm">No service is live right now and none is scheduled yet.</p>
              <p className="text-xs text-gray-500 mt-1">Upcoming services will appear here.</p>
            </CardContent>
          </Card>
        )}

        {/* Upcoming services */}
        {upcoming.length > 1 && (
          <section>
            <h2 className="text-lg font-semibold text-white mb-3">Upcoming services</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.slice(1).map((s) => (
                <Card key={s.id} className="bg-card border-0 shadow-lg">
                  <CardContent className="p-4">
                    <p className="font-medium text-white text-sm">{s.title}</p>
                    <p className="text-xs text-gray-400 mt-2 flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {fmtDate(s.scheduledAt)}</p>
                    {s.preacher && <p className="text-xs text-gray-400 mt-1 flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> {s.preacher}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Recent services */}
        {recent.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-white mb-3">Recent services</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map((s) => (
                <Link key={s.id} href="/livestream" className="block">
                  <Card className="bg-card border-0 shadow-lg hover:shadow-xl transition-shadow h-full">
                    <CardContent className="p-4">
                      <p className="font-medium text-white text-sm">{s.title}</p>
                      <p className="text-xs text-gray-400 mt-2 flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {fmtDate(s.scheduledAt)}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Sermons */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-white">Sermons</h2>
            <Link href="/sermons" className="text-sm text-blue-400 hover:underline">Sermon library</Link>
          </div>
          {sermons.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {sermons.map((sn) => (
                <a
                  key={sn.id}
                  href={sn.videoUrl || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Card className="bg-card border-0 shadow-lg hover:shadow-xl transition-shadow h-full">
                    <CardContent className="p-4 flex items-start gap-3">
                      <span className="rounded-lg bg-primary/40 p-2 shrink-0"><Video className="h-5 w-5 text-blue-300" /></span>
                      <div className="min-w-0">
                        <p className="font-medium text-white text-sm truncate">{sn.title}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {sn.preacher || "PCEA"} · {new Date(sn.publishedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </a>
              ))}
            </div>
          ) : (
            <Card className="bg-card border-0 shadow-lg">
              <CardContent className="p-5 text-center">
                <Video className="h-9 w-9 mx-auto mb-2 text-gray-600" />
                <p className="text-gray-400 text-sm">Sermons will appear here once published.</p>
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </PageTransition>
  )
}

function ServicesSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-52" />
      <Skeleton className="h-44 w-full rounded-lg" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)}
      </div>
    </div>
  )
}
