"use client"
import { useCallback, useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Church, Users, ArrowRight, Compass, Plus, Hourglass, Check, X } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import api, { apiErrorMessage } from "@/lib/api"
import { getRoles } from "@/lib/auth"
import { PageTransition } from "@/components/page-transition"
import { EmptyState } from "@/components/empty-state"

interface Ministry {
  id: string; name: string; type: string; description: string; congregationId: string
}

interface JoinRequest {
  id: string; ministryId: string; ministryName: string; status: string; createdAt: string
}

/** Congregation-wide roles allowed to create ministries — everyone else just joins. */
const MINISTRY_ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "ELDER"]

export default function MinistriesPage() {
  const [myMinistries, setMyMinistries] = useState<Ministry[]>([])
  const [exploreMinistries, setExploreMinistries] = useState<Ministry[]>([])
  const [myRequests, setMyRequests] = useState<JoinRequest[]>([])
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({})
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState("")
  const [newType, setNewType] = useState("YOUTH_FELLOWSHIP")
  const [isAdmin, setIsAdmin] = useState(false)

  const loadMinistries = useCallback(async () => {
    try {
      const [my, explore, requests] = await Promise.all([
        api.get("/api/ministries/me").catch(() => ({ data: { data: [] } })),
        api.get("/api/ministries/explore").catch(() => ({ data: { data: [] } })),
        api.get("/api/ministries/me/requests").catch(() => ({ data: { data: [] } })),
      ])
      const myMins: Ministry[] = my.data.data || []
      setMyMinistries(myMins)
      setExploreMinistries(explore.data.data || [])
      const reqs: JoinRequest[] = requests.data.data || []
      setMyRequests(reqs)
      setRequestedIds(new Set(reqs.filter((r) => r.status === "PENDING").map((r) => r.ministryId)))

      const counts: Record<string, number> = {}
      await Promise.all(myMins.map(async (m: Ministry) => {
        try {
          const res = await api.get(`/api/ministries/${m.id}/members`)
          counts[m.id] = (res.data.data || []).length
        } catch { counts[m.id] = 0 }
      }))
      setMemberCounts(counts)
    } catch { /* empty */ }
    setLoading(false)
  }, [])

  useEffect(() => {
    setIsAdmin(MINISTRY_ADMIN_ROLES.some((r) => getRoles().includes(r)))
    loadMinistries()
  }, [loadMinistries])

  const requestJoin = async (ministry: Ministry) => {
    try {
      await api.post(`/api/ministries/${ministry.id}/join-requests`, {})
      toast.success(`Request sent to ${ministry.name}`)
      setRequestedIds((prev) => new Set(prev).add(ministry.id))
      loadMinistries()
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not send your request. Please try again."))
    }
  }

  const handleCreate = async () => {
    if (!newName.trim()) { toast.error("Give the ministry a name"); return }
    try {
      await api.post("/api/ministries", { name: newName, type: newType })
      setCreateOpen(false); setNewName("")
      toast.success("Ministry created")
      loadMinistries()
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not create the ministry. Please try again."))
    }
  }

  if (loading) return <Skeleton className="h-96 w-full" />

  const pendingRequests = myRequests.filter((r) => r.status === "PENDING")
  const decidedRequests = myRequests.filter((r) => r.status !== "PENDING")

  return (
    <PageTransition>
      <div className="space-y-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Ministries</h1>
            <p className="text-sm text-gray-400 mt-1">Your ministries, requests, and where you can serve</p>
          </div>
          {isAdmin && (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 bg-primary hover:bg-primary/90"><Plus className="h-4 w-4" /> Create</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader><DialogTitle>New Ministry</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Name</Label><Input value={newName} onChange={(e) => setNewName(e.target.value)} /></div>
                  <div><Label>Type</Label>
                    <Select value={newType} onValueChange={setNewType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="YOUTH_FELLOWSHIP">Youth Fellowship</SelectItem>
                        <SelectItem value="PCMF">PCMF</SelectItem>
                        <SelectItem value="YPCMF">YPCMF</SelectItem>
                        <SelectItem value="WOMANS_GUILD">Woman&apos;s Guild</SelectItem>
                        <SelectItem value="BOYS_BRIGADE">Boys Brigade</SelectItem>
                        <SelectItem value="GIRLS_BRIGADE">Girls Brigade</SelectItem>
                        <SelectItem value="CHOIR">Choir</SelectItem>
                        <SelectItem value="CHURCH_SCHOOL">Sunday School</SelectItem>
                        <SelectItem value="MISSION_EVANGELISM">Mission &amp; Evangelism</SelectItem>
                        <SelectItem value="DEVELOPMENT_COMMITTEE">Development Committee</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button className="w-full bg-primary hover:bg-primary/90" onClick={handleCreate}>Create</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
            <Users className="h-5 w-5 text-yellow-500" /> My Ministries
          </h2>
          {myMinistries.length === 0 ? (
            <EmptyState icon={<Users className="h-16 w-16" />} title="No memberships" description="You are not a member of any ministry yet. Explore ministries below and request to join." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {myMinistries.map(m => (
                <Card key={m.id} className="bg-card border-0 shadow-lg hover:shadow-xl transition-shadow">
                  <CardHeader>
                    <CardTitle className="text-white">{m.name}</CardTitle>
                    <Badge className="w-fit">{m.type.replace(/_/g, " ")}</Badge>
                  </CardHeader>
                  <CardContent>
                    {m.description && <p className="text-sm text-gray-400 mb-3">{m.description}</p>}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">{memberCounts[m.id] || 0} members</span>
                      <Link href={`/ministries/${m.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-blue-400 hover:text-blue-300">
                        Open <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* My join requests — visible lifecycle, no silent voids */}
        {(pendingRequests.length > 0 || decidedRequests.length > 0) && (
          <div>
            <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
              <Hourglass className="h-5 w-5 text-orange-400" /> My Requests
            </h2>
            <div className="space-y-2">
              {[...pendingRequests, ...decidedRequests].map(r => (
                <Card key={r.id} className="bg-card border-0 shadow-md">
                  <CardContent className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{r.ministryName}</p>
                      <p className="text-xs text-gray-500">Requested {new Date(r.createdAt).toLocaleDateString()}</p>
                    </div>
                    {r.status === "PENDING" ? (
                      <Badge variant="outline" className="border-orange-500/50 text-orange-300 shrink-0">Pending</Badge>
                    ) : r.status === "APPROVED" ? (
                      <Badge className="bg-[hsl(var(--success))]/15 text-[hsl(var(--success))] border border-[hsl(var(--success))]/40 shrink-0"><Check className="h-3 w-3 mr-1" /> Approved</Badge>
                    ) : (
                      <Badge variant="outline" className="border-red-800/60 text-red-300 shrink-0"><X className="h-3 w-3 mr-1" /> Declined</Badge>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {exploreMinistries.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
              <Compass className="h-5 w-5 text-[hsl(var(--success))]" /> Explore Ministries
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {exploreMinistries.map(m => {
                const pending = requestedIds.has(m.id)
                return (
                  <Card key={m.id} className="bg-card border-0 shadow-lg hover:shadow-xl transition-shadow">
                    <CardHeader>
                      <CardTitle className="text-white">{m.name}</CardTitle>
                      <Badge className="w-fit">{m.type.replace(/_/g, " ")}</Badge>
                    </CardHeader>
                    <CardContent>
                      {m.description && <p className="text-sm text-gray-400 mb-3">{m.description}</p>}
                      <div className="flex items-center justify-between gap-2">
                        <Link href={`/ministries/${m.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-blue-400 hover:text-blue-300">
                          View <ArrowRight className="h-4 w-4" />
                        </Link>
                        <Button
                          size="sm"
                          variant={pending ? "outline" : "default"}
                          disabled={pending}
                          onClick={() => requestJoin(m)}
                          className={pending ? "border-orange-500/50 text-orange-300" : "bg-primary hover:bg-primary/90"}
                        >
                          {pending ? "Request sent" : "Request to join"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
            <Church className="h-5 w-5 text-blue-400" /> Learning &amp; Children
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="bg-card border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">Sunday School</p>
                  <p className="text-sm text-gray-400">Child, parent &amp; teacher views</p>
                </div>
                <Link href="/sunday-school"><Button variant="outline">Open</Button></Link>
              </CardContent>
            </Card>
            <Card className="bg-card border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">Catechism</p>
                  <p className="text-sm text-gray-400">Courses, modules &amp; lessons</p>
                </div>
                <Link href="/catechism"><Button variant="outline">Open</Button></Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PageTransition>
  )
}
