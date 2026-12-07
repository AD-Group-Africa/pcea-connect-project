"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  MinistryHero, MinistryStatsGrid, MinistryEvents, MinistryAnnouncements,
  MinistryProjects, MinistryEmptyState, MinistryMemberList
} from "@/components/ministry/ministry-components"
import { getTheme } from "@/lib/ministry-themes"
import api, { apiErrorMessage } from "@/lib/api"
import { toast } from "sonner"
import { Users, Calendar, Briefcase, HandHeart, ArrowLeft, Hourglass } from "lucide-react"

interface Ministry { id: string; name: string; type: string; description: string; congregationId: string }
interface MinistryEvent { id: string; title: string; description: string; startTime: string; endTime: string | null; location: string }
interface MinistryAnnouncement { id: string; title: string; content: string; authorId: string; createdAt: string; pinned: boolean }
interface MinistryProject { id: string; name: string; description: string; startDate: string; endDate: string | null; status: string }
interface MinistryMember { id: string; userId: string; fullName: string; role: string; joinedAt: string }
interface JoinRequest { id: string; userId: string; userName: string; status: string; message: string; createdAt: string }

/**
 * Data-driven ministry home. Works for every configured ministry — Youth, PCMF,
 * YPCMF, Guild, Church School, Choir, Mission & Evangelism, or any new type —
 * without hard-coded names or routes.
 */
export default function MinistryDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id
  const [ministry, setMinistry] = useState<Ministry | null>(null)
  const [members, setMembers] = useState<MinistryMember[]>([])
  const [events, setEvents] = useState<MinistryEvent[]>([])
  const [announcements, setAnnouncements] = useState<MinistryAnnouncement[]>([])
  const [projects, setProjects] = useState<MinistryProject[]>([])
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    setFailed(false)
    api.get("/api/ministries").then(res => {
      if (cancelled) return
      const found = (res.data.data || []).find((m: Ministry) => m.id === id)
      if (!found) { setLoading(false); return }
      setMinistry(found)
      Promise.all([
        api.get(`/api/ministries/${id}/members`).catch(() => ({ data: { data: [] } })),
        api.get(`/api/ministries/${id}/events`).catch(() => ({ data: { data: [] } })),
        api.get(`/api/ministries/${id}/announcements`).catch(() => ({ data: { data: [] } })),
        api.get(`/api/ministries/${id}/projects`).catch(() => ({ data: { data: [] } })),
        // Leadership-only: 403 for ordinary members, which simply hides the section
        api.get(`/api/ministries/${id}/join-requests`).catch(() => ({ data: { data: [] } })),
      ]).then(([m, e, a, p, jr]) => {
        if (cancelled) return
        setMembers(m.data.data || [])
        setEvents(e.data.data || [])
        setAnnouncements(a.data.data || [])
        setProjects(p.data.data || [])
        setJoinRequests((jr.data.data || []).filter((r: JoinRequest) => r.status === "PENDING"))
        setLoading(false)
      })
    }).catch(() => { if (!cancelled) { setFailed(true); setLoading(false) } })
    return () => { cancelled = true }
  }, [id])

  const theme = getTheme(ministry?.type ?? "")

  const decideRequest = async (requestId: string, approve: boolean) => {
    try {
      await api.post(`/api/ministries/join-requests/${requestId}/${approve ? "approve" : "decline"}`)
      toast.success(approve ? "Request approved" : "Request declined")
      setJoinRequests((prev) => prev.filter((r) => r.id !== requestId))
      if (approve) {
        const res = await api.get(`/api/ministries/${id}/members`)
        setMembers(res.data.data || [])
      }
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not update the request. Please try again."))
    }
  }

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-36 w-full rounded-lg" />
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
        </div>
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    )
  }

  if (failed) {
    return (
      <MinistryEmptyState
        theme={theme}
        message="We couldn't load this ministry right now. Check your connection and try again."
      />
    )
  }

  if (!ministry) {
    return (
      <MinistryEmptyState
        theme={theme}
        message="This ministry doesn't exist or isn't available in your congregation."
      />
    )
  }

  return (
    <div className="space-y-6 text-white">
      <Link href="/ministries" className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-white" aria-label="Back to all ministries">
        <ArrowLeft className="h-4 w-4" /> All ministries
      </Link>

      <MinistryHero theme={theme} name={ministry.name} description={ministry.description} />

      <MinistryStatsGrid theme={theme} stats={[
        { icon: Users, value: members.length, label: "Members" },
        { icon: Calendar, value: events.length, label: "Upcoming Events" },
        { icon: HandHeart, value: projects.length, label: "Service Projects" },
      ]} />

      {/* Leadership only — the server decides; ordinary members never see this. */}
      {joinRequests.length > 0 && (
        <Card className="border-orange-800/40 bg-orange-950/20">
          <CardContent className="p-5">
            <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-3">
              <Hourglass className="h-5 w-5 text-orange-400" /> Join requests
              <Badge variant="outline" className="border-orange-500/50 text-orange-300">{joinRequests.length}</Badge>
            </h2>
            <div className="space-y-2">
              {joinRequests.map(r => (
                <div key={r.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/5 p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{r.userName || "New member"}</p>
                    <p className="text-xs text-gray-400">
                      Requested {new Date(r.createdAt).toLocaleDateString()}{r.message ? ` — “${r.message}”` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" className="bg-[hsl(var(--success))] hover:bg-[hsl(var(--success))]/85" onClick={() => decideRequest(r.id, true)}>Approve</Button>
                    <Button size="sm" variant="outline" className="border-red-800/60 text-red-300 hover:bg-red-950/40" onClick={() => decideRequest(r.id, false)}>Decline</Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <MinistryAnnouncements theme={theme} announcements={announcements} />

      {events.length > 0 && (
        <Card style={{ background: theme.accentBg, borderColor: theme.accentLight }} className="border">
          <CardContent className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide font-semibold" style={{ color: theme.accent }}>NEXT GATHERING</p>
              <p className="text-lg font-bold text-white mt-1">{events[0].title}</p>
              <p className="text-sm text-gray-400">{new Date(events[0].startTime).toLocaleString()}</p>
            </div>
            <Calendar className="h-10 w-10 shrink-0" style={{ color: theme.accent }} aria-hidden="true" />
          </CardContent>
        </Card>
      )}

      <MinistryEvents theme={theme} events={events} />
      <MinistryProjects theme={theme} projects={projects} />
      <MinistryMemberList theme={theme} members={members} />

      {events.length === 0 && announcements.length === 0 && projects.length === 0 && members.length === 0 && (
        <MinistryEmptyState theme={theme} message={`No ${ministry.name} activities yet. Check back soon!`} />
      )}

      {ministry.description === "" && (
        <p className="text-xs text-gray-500 flex items-center gap-1">
          <Briefcase className="h-3 w-3" aria-hidden="true" /> Ministry details are maintained by your church office.
        </p>
      )}
    </div>
  )
}
