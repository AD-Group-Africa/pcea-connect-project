"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import api from "@/lib/api"
import { Church, Clock, User, BookMarked, Radio, Video, BookOpen, Calendar, ArrowRight } from "lucide-react"
import Link from "next/link"

interface ServiceItem {
  id: string; title: string; serviceDate: string; serviceTime: string
  serviceType: string; preacherName: string; theme: string; scriptureRef: string
  worshipTeam: string; livestreamId: string; bulletinId: string
}

interface Bulletin {
  id: string; title: string; welcomeMessage: string; orderOfService: string
  scriptureRef: string; preacher: string; sermonTheme: string; announcements: string
  weeklyCalendar: string; ministryNotices: string; givingInformation: string
  livestreamUrl: string; specialEvents: string; status: string
}

export default function WorshipPage() {
  const [today, setToday] = useState<ServiceItem | null>(null)
  const [upcoming, setUpcoming] = useState<ServiceItem[]>([])
  const [bulletin, setBulletin] = useState<Bulletin | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get("/api/worship/today").then(r => r.data.data).catch(() => null),
      api.get("/api/worship/services/upcoming?limit=5").then(r => r.data.data || []).catch(() => []),
      api.get("/api/worship/bulletins/latest").then(r => r.data.data).catch(() => null),
    ]).then(([t, u, b]) => {
      setToday(t); setUpcoming(u); setBulletin(b); setLoading(false)
    })
  }, [])

  if (loading) return <Skeleton className="h-96 w-full" />

  return (
    <div className="space-y-6 text-foreground">
      <h1 className="font-display text-[2rem] font-semibold leading-tight tracking-tight">Worship</h1>

      {/* TODAY'S WORSHIP */}
      {today ? (
        <Card className="bg-gradient-to-r from-primary to-background border border-blue-800 shadow-xl">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Church className="h-6 w-6 text-royal" />
                <h2 className="font-display text-xl font-semibold">Today&apos;s Worship</h2>
              </div>
              {today.livestreamId && (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <Radio className="h-3 w-3" /> LIVE NOW
                </Badge>
              )}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {today.preacherName && (
                <div className="flex items-center gap-2 text-foreground/80">
                  <User className="h-4 w-4 text-royal" /> {today.preacherName}
                </div>
              )}
              {today.theme && (
                <div className="flex items-center gap-2 text-foreground/80">
                  <BookMarked className="h-4 w-4 text-royal" /> {today.theme}
                </div>
              )}
              {today.scriptureRef && (
                <div className="flex items-center gap-2 text-foreground/80">
                  <BookOpen className="h-4 w-4 text-royal" /> {today.scriptureRef}
                </div>
              )}
              {today.serviceTime && (
                <div className="flex items-center gap-2 text-foreground/80">
                  <Clock className="h-4 w-4 text-royal" /> {today.serviceTime}
                </div>
              )}
            </div>
            {today.title && <p className="text-sm text-muted-foreground mt-3">{today.title}</p>}
            {today.livestreamId && (
              <Link href="/livestream" className="inline-flex items-center gap-2 mt-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium">
                <Video className="h-4 w-4" /> Watch Live
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-card">
          <CardContent className="p-6 text-center">
            <Church className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground">No service scheduled for today.</p>
            {upcoming.length > 0 && (
              <p className="text-sm text-muted-foreground mt-1">Next service: {new Date(upcoming[0].serviceDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} at {upcoming[0].serviceTime}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* BULLETIN */}
      {bulletin && (
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-xl text-foreground flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-royal" /> {bulletin.title || "Weekly Bulletin"}
            </CardTitle>
            {bulletin.status === "PUBLISHED" && <Badge className="w-fit">Published</Badge>}
          </CardHeader>
          <CardContent className="space-y-4">
            {bulletin.welcomeMessage && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Welcome</h3>
                <p className="text-foreground/80">{bulletin.welcomeMessage}</p>
              </div>
            )}
            {bulletin.orderOfService && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Order of Service</h3>
                <pre className="text-foreground/80 whitespace-pre-wrap text-sm font-sans">{bulletin.orderOfService}</pre>
              </div>
            )}
            {bulletin.scriptureRef && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Scripture</h3>
                <p className="text-foreground/80">{bulletin.scriptureRef}</p>
              </div>
            )}
            {bulletin.preacher && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Preacher</h3>
                <p className="text-foreground/80">{bulletin.preacher}</p>
              </div>
            )}
            {bulletin.sermonTheme && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Sermon Theme</h3>
                <p className="text-foreground/80">{bulletin.sermonTheme}</p>
              </div>
            )}
            {bulletin.announcements && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Announcements</h3>
                <pre className="text-foreground/80 whitespace-pre-wrap text-sm font-sans">{bulletin.announcements}</pre>
              </div>
            )}
            {bulletin.weeklyCalendar && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">This Week</h3>
                <pre className="text-foreground/80 whitespace-pre-wrap text-sm font-sans">{bulletin.weeklyCalendar}</pre>
              </div>
            )}
            {bulletin.ministryNotices && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Ministry Notices</h3>
                <pre className="text-foreground/80 whitespace-pre-wrap text-sm font-sans">{bulletin.ministryNotices}</pre>
              </div>
            )}
            {bulletin.givingInformation && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Giving</h3>
                <p className="text-foreground/80">{bulletin.givingInformation}</p>
              </div>
            )}
            {bulletin.livestreamUrl && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Livestream</h3>
                <a href={bulletin.livestreamUrl} target="_blank" rel="noopener noreferrer" className="text-royal hover:underline flex items-center gap-1">
                  <Video className="h-4 w-4" /> Watch Online <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            )}
            {bulletin.specialEvents && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-1">Special Events</h3>
                <p className="text-foreground/80">{bulletin.specialEvents}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* UPCOMING SERVICES */}
      {upcoming.length > 0 && (
        <div>
          <h2 className="font-display text-xl font-semibold mb-3">Upcoming Services</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map(s => (
              <Card key={s.id} className="bg-card">
                <CardHeader>
                  <CardTitle className="text-lg text-foreground">{s.title || s.serviceType}</CardTitle>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" /> {new Date(s.serviceDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    <Clock className="h-4 w-4 ml-2" /> {s.serviceTime}
                  </div>
                </CardHeader>
                <CardContent>
                  {s.preacherName && <p className="text-sm text-foreground/80 flex items-center gap-1"><User className="h-3 w-3" /> {s.preacherName}</p>}
                  {s.theme && <p className="text-sm text-muted-foreground mt-1">{s.theme}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {!today && !bulletin && upcoming.length === 0 && (
        <Card className="bg-card">
          <CardContent className="p-8 text-center">
            <Church className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground">No worship services or bulletins scheduled yet.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
