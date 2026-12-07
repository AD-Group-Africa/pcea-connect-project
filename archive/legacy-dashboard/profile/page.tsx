"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { PageTransition } from "@/components/page-transition"
import { EmptyState } from "@/components/empty-state"
import api, { apiErrorMessage } from "@/lib/api"
import { toast } from "sonner"
import { getRoles, humanizeRole } from "@/lib/auth"
import {
  Baby, Bell, Check, Church as ChurchIcon, CreditCard, HandCoins, HeartHandshake, LayoutDashboard,
  LogOut, MapPin, Megaphone, Plus, Radio, Settings, Users, Video, Waypoints,
} from "lucide-react"

interface CardData {
  fullName: string; email: string; phone: string; congregationName: string; memberSince: string
}
interface ChildAccount { id: string; fullName: string; email: string; approved: boolean }
interface Responsibility { kind: string; name: string; position: string; refId: string }
interface Responsibilities { offices: string[]; responsibilities: Responsibility[] }
interface CommunionRecord { id: string; serviceDate: string }
interface Ministry { id: string; name: string; type: string }

const STAFF_ROLES = ["ADMIN", "SUPER_ADMIN", "ELDER", "CLERK", "PASTOR", "MINISTER", "SECRETARY"]
const MEDIA_ROLES = ["MEDIA_TEAM", "ADMIN", "SUPER_ADMIN", "ELDER", "CLERK", "PASTOR", "MINISTER", "SECRETARY"]

/**
 * PROFILE — one of the five primary congregant destinations.
 * Simple by default: identity, family, participation, personal links.
 * Leadership surfaces appear ONLY for the roles that need them.
 */
export default function ProfilePage() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [card, setCard] = useState<CardData | null>(null)
  const [roles, setRoles] = useState<string[]>([])
  const [responsibilities, setResponsibilities] = useState<Responsibilities | null>(null)
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [children, setChildren] = useState<ChildAccount[]>([])
  const [communions, setCommunions] = useState<CommunionRecord[]>([])

  // Add-child dialog state
  const [childOpen, setChildOpen] = useState(false)
  const [childName, setChildName] = useState("")
  const [childEmail, setChildEmail] = useState("")
  const [childPassword, setChildPassword] = useState("")
  const [savingChild, setSavingChild] = useState(false)

  const loadChildren = useCallback(() => {
    api.get("/api/auth/children").then((r) => setChildren(r.data.data || [])).catch(() => {})
  }, [])

  useEffect(() => {
    setMounted(true)
    setRoles(getRoles())
    Promise.allSettled([
      api.get("/api/membership-card"),
      api.get("/api/ministries/me"),
      api.get("/api/communion/me"),
      api.get("/api/auth/children"),
      api.get("/api/auth/me/responsibilities"),
    ]).then(([cardRes, minRes, comRes, childRes, respRes]) => {
      if (cardRes.status === "fulfilled") setCard(cardRes.value.data.data || null)
      if (minRes.status === "fulfilled") setMinistries(minRes.value.data.data || [])
      if (comRes.status === "fulfilled") setCommunions(comRes.value.data.data || [])
      if (childRes.status === "fulfilled") setChildren(childRes.value.data.data || [])
      if (respRes.status === "fulfilled") setResponsibilities(respRes.value.data.data || null)
      setLoading(false)
    })
  }, [])

  if (!mounted) return null

  const isStaff = roles.some((r) => STAFF_ROLES.includes(r))
  const isMedia = roles.some((r) => MEDIA_ROLES.includes(r))
  const firstName = card?.fullName ? card.fullName.split(" ")[0] : "Member"
  const lastCommunion = communions[0]
  const pendingChildren = children.filter((c) => !c.approved)

  /** The person's committee life — incl. positions they hold (chairperson/secretary). */
  const committeeRoles = (responsibilities?.responsibilities || []).filter((r) => r.kind === "COMMITTEE")

  const addChild = async () => {
    if (!childName.trim() || !childEmail.trim() || childPassword.length < 8) {
      toast.error("Enter a name, an email, and a password of at least 8 characters")
      return
    }
    setSavingChild(true)
    try {
      await api.post("/api/auth/children", { fullName: childName, email: childEmail, password: childPassword })
      toast.success("Child account created — approve it below to let them sign in")
      setChildOpen(false); setChildName(""); setChildEmail(""); setChildPassword("")
      loadChildren()
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not create the child account. Please try again."))
    } finally {
      setSavingChild(false)
    }
  }

  const approveChild = async (childId: string) => {
    try {
      await api.post(`/api/auth/children/${childId}/approve`)
      toast.success("Approved — they can sign in now")
      loadChildren()
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not approve the account. Please try again."))
    }
  }

  const handleLogout = async () => {
    const token = localStorage.getItem("token")
    if (token) {
      try { await api.post("/api/auth/logout") } catch { /* already out */ }
    }
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    router.push("/login")
  }

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-32 w-full rounded-lg" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40 rounded-lg" />
          <Skeleton className="h-40 rounded-lg" />
        </div>
      </div>
    )
  }

  return (
    <PageTransition>
      <div className="space-y-6 text-white">
        {/* Identity */}
        <Card className="border border-blue-800/50 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-primary to-background p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
                {card?.fullName?.charAt(0).toUpperCase() || "M"}
              </span>
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-white truncate">{card?.fullName || firstName}</h1>
                <p className="text-sm text-gray-300 truncate">{card?.email}</p>
                {card?.congregationName ? (
                  <p className="text-sm text-blue-300 mt-0.5 flex items-center gap-1.5">
                    <ChurchIcon className="h-3.5 w-3.5" /> {card.congregationName}
                  </p>
                ) : (
                  <p className="text-xs text-gray-400 mt-0.5">No congregation yet — find one under Discover a Church</p>
                )}
              </div>
            </div>
            {/* Combined responsibilities — one person, many roles (offices + committee positions). */}
            {responsibilities ? (
              (responsibilities.offices.length > 0 ||
                responsibilities.responsibilities.some((r) => r.kind === "COMMITTEE" && r.position !== "Member")) && (
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {responsibilities.offices.map((r) => (
                    <Badge key={r} variant="secondary" className="text-[10px]">{humanizeRole(r)}</Badge>
                  ))}
                  {responsibilities.responsibilities
                    .filter((r) => r.kind === "COMMITTEE" && r.position !== "Member")
                    .map((r) => (
                      <Badge key={r.refId} variant="secondary" className="text-[10px]">{r.name} — {r.position}</Badge>
                    ))}
                </div>
              )
            ) : (
              roles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {roles.slice(0, 4).map((r) => <Badge key={r} variant="secondary" className="text-[10px]">{humanizeRole(r)}</Badge>)}
                </div>
              )
            )}
          </div>
        </Card>

        {/* Participation */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="bg-card border-0 shadow-lg">
            <CardContent className="p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-3">My ministries &amp; committees</h2>
              {ministries.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {ministries.map((m) => {
                    // Show any position the person holds (Chairperson/Secretary) beside the name.
                    const resp = committeeRoles.find((r) => r.refId === m.id)
                    const label = resp && resp.position !== "Member" ? `${m.name} — ${resp.position}` : m.name
                    return (
                      <Link key={m.id} href={`/ministries/${m.id}`}>
                        <Badge variant="outline" className="border-blue-700/50 text-blue-200 hover:bg-blue-950/40">{label}</Badge>
                      </Link>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-400">No ministries yet — <Link href="/ministries" className="text-blue-400 hover:underline">request to join one</Link>.</p>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card border-0 shadow-lg">
            <CardContent className="p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-3">Communion record</h2>
              {communions.length > 0 ? (
                <p className="text-sm text-gray-200">
                  {communions.length} recorded{lastCommunion ? ` · most recent ${new Date(lastCommunion.serviceDate).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}` : ""}
                </p>
              ) : (
                <p className="text-sm text-gray-400">No communion participation recorded yet.</p>
              )}
              <p className="text-xs text-gray-500 mt-2">Records are kept privately by your church.</p>
            </CardContent>
          </Card>
        </div>

        {/* Family — guardian-managed child accounts */}
        <Card className="bg-card border-0 shadow-lg">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-2">
                <Baby className="h-4 w-4" /> My children
              </h2>
              <Dialog open={childOpen} onOpenChange={setChildOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline" className="gap-1.5"><Plus className="h-3.5 w-3.5" /> Add child</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add a child account</DialogTitle>
                    <p className="text-xs font-normal text-gray-400">
                      You create and approve this account. Your child signs in with the email and password you set — but only after you approve them below.
                    </p>
                  </DialogHeader>
                  <form
                    onSubmit={(e) => { e.preventDefault(); addChild() }}
                    className="space-y-3"
                  >
                    <div className="space-y-1">
                      <Label htmlFor="child-name">Child&apos;s full name</Label>
                      <Input
                        id="child-name"
                        autoFocus
                        required
                        value={childName}
                        onChange={(e) => setChildName(e.target.value)}
                        placeholder="e.g. Joy Njeri"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="child-email">Sign-in email</Label>
                      <Input
                        id="child-email"
                        type="email"
                        required
                        value={childEmail}
                        onChange={(e) => setChildEmail(e.target.value)}
                        placeholder="child@example.com"
                      />
                      <p className="text-[11px] text-gray-500">Use an email the child can remember — they&apos;ll type it at every sign-in.</p>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="child-password">Password (min 8 characters)</Label>
                      <Input
                        id="child-password"
                        type="password"
                        required
                        minLength={8}
                        value={childPassword}
                        onChange={(e) => setChildPassword(e.target.value)}
                      />
                      <p className="text-[11px] text-gray-500">Share it privately — the child signs in with it once you approve the account.</p>
                    </div>
                    <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={savingChild}>
                      {savingChild ? "Creating…" : "Create child account"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            {children.length === 0 ? (
              <p className="text-sm text-gray-400">No child accounts yet. Add one to manage your child&apos;s access — you create it, approve it, and share the sign-in details with them.</p>
            ) : (
              <div>
                {pendingChildren.length > 0 && (
                  <p className="mb-3 rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-2 text-xs text-orange-200">
                    {pendingChildren.length} child account{pendingChildren.length === 1 ? "" : "s"} waiting for your approval — they can&apos;t sign in until you approve.
                  </p>
                )}
                <div className="space-y-2">
                  {children.map((c) => (
                    <div key={c.id} className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${c.approved ? "border-white/5 bg-white/5" : "border-orange-500/30 bg-orange-500/5"}`}>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{c.fullName}</p>
                        <p className="text-xs text-gray-400 truncate">{c.email}</p>
                      </div>
                      {c.approved ? (
                        <Badge className="bg-[hsl(var(--success))]/15 text-[hsl(var(--success))] border border-[hsl(var(--success))]/40 shrink-0"><Check className="h-3 w-3 mr-1" /> Approved</Badge>
                      ) : (
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="outline" className="border-orange-500/50 text-orange-300">Pending</Badge>
                          <Button
                            size="sm"
                            className="bg-[hsl(var(--success))] hover:bg-[hsl(var(--success))]/85"
                            aria-label={`Approve ${c.fullName}'s account`}
                            title={`Let ${c.fullName} sign in`}
                            onClick={() => approveChild(c.id)}
                          >
                            Approve
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {pendingChildren.length === 0 && (
                  <p className="mt-3 text-xs text-gray-500">Approved children can sign in with the email and password you set.</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Personal links */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <ProfileLink href="/settings" icon={Settings} label="Settings" />
          <ProfileLink href="/notifications" icon={Bell} label="Notifications" />
          <ProfileLink href="/giving" icon={HandCoins} label="Giving" />
          <ProfileLink href="/membership-card" icon={CreditCard} label="Membership card" />
          <ProfileLink href="/locator" icon={MapPin} label="Find a church" />
          <ProfileLink href="/volunteer" icon={HeartHandshake} label="Volunteer" />
        </div>

        {/* Leadership tools — only for the roles that need them */}
        {(isStaff || isMedia) && (
          <Card className="bg-card border-0 shadow-lg">
            <CardContent className="p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-3">Leadership tools</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {isStaff && <ProfileLink href="/members" icon={Users} label="Members" />}
                {isStaff && <ProfileLink href="/analytics" icon={LayoutDashboard} label="Analytics" />}
                {isStaff && <ProfileLink href="/attendance" icon={Waypoints} label="Attendance" />}
                {isStaff && <ProfileLink href="/communication" icon={Megaphone} label="Announcements" />}
                {isStaff && <ProfileLink href="/pastoral-care" icon={HeartHandshake} label="Prayer & Care" />}
                {isStaff && <ProfileLink href="/church" icon={ChurchIcon} label="Church structure" />}
                {isMedia && <ProfileLink href="/livestream" icon={Radio} label="Livestream" />}
                {isMedia && <ProfileLink href="/sermons" icon={Video} label="Sermons" />}
                {isMedia && <ProfileLink href="/media" icon={Video} label="Media library" />}
              </div>
            </CardContent>
          </Card>
        )}

        <Button variant="outline" onClick={handleLogout} className="w-full gap-2 border-red-900/50 text-red-300 hover:bg-red-950/40 hover:text-red-200">
          <LogOut className="h-4 w-4" /> Sign out
        </Button>
      </div>
    </PageTransition>
  )
}

function ProfileLink({ href, icon: Icon, label }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <Link href={href} className="block">
      <div className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/5 p-3 hover:bg-white/10 transition-colors">
        <Icon className="h-5 w-5 text-accent shrink-0" />
        <span className="text-sm font-medium text-white truncate">{label}</span>
      </div>
    </Link>
  )
}
