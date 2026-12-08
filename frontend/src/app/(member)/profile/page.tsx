"use client";

import { notifyAuthChanged } from "@/lib/pcea/session";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Bell,
  ChevronRight,
  CreditCard,
  Download,
  Eye,
  KeyRound,
  LogOut,
  Pencil,
  Shield,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PceaMark } from "@/components/brand/pcea-mark";
import { DemoTag, Pill } from "@/components/pcea/kit";
import api, { apiErrorMessage } from "@/lib/api";
import { ROLES, formatDate, formatKes } from "@/lib/pcea/data";
import { usePceaSession } from "@/lib/pcea/session";
import { useHomeChurch } from "@/lib/pcea/directory";
import { useEscapeToClose } from "@/lib/pcea/use-escape";

type Tab = "overview" | "membership" | "giving" | "settings";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "membership", label: "Membership" },
  { id: "giving", label: "Giving" },
  { id: "settings", label: "Settings" },
];

function Toggle({
  id,
  label,
  description,
  defaultOn,
}: {
  id: string;
  label: string;
  description: string;
  defaultOn: boolean;
}) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3.5 last:border-0">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => {
          setOn(!on);
          toast.success(`${label} ${!on ? "enabled" : "disabled"} for this demo session.`);
        }}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
          on ? "bg-royal" : "bg-border"
        }`}
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${
            on ? "left-[1.4rem]" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { member, role, giving, resetDemo, membershipRequests, live } = usePceaSession();
  const home = useHomeChurch();
  const homeChurch = {
    name: home?.name || "No home church yet",
    parish: home?.parish ?? "",
    presbytery: home?.presbytery ?? "",
  };
  const roleDef = ROLES.find((r) => r.id === role) ?? ROLES[1];
  const [tab, setTab] = useState<Tab>("overview");
  const [editing, setEditing] = useState(false);
  useEscapeToClose(editing, () => setEditing(false));
  const [profile, setProfile] = useState({
    name: member.fullName,
    email: member.email,
    phone: member.phone,
  });
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);

  // Real member data arrives after the first render; keep the card in step with it.
  useEffect(() => {
    if (!editing) setProfile({ name: member.fullName, email: member.email, phone: member.phone });
  }, [member.fullName, member.email, member.phone, editing]);
  const [linkCode, setLinkCode] = useState("");
  const [linked, setLinked] = useState(false);

  // Deep links such as /profile#giving open the matching panel.
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash === "giving" || hash === "settings" || hash === "membership") {
      setTab(hash);
    }
  }, []);

  const confirmed = giving.filter((g) => g.status === "confirmed");
  const totalGiven = confirmed.reduce((s, g) => s + g.amount, 0);

  const signOut = () => {
    try {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      notifyAuthChanged();
    } catch {
      /* storage unavailable */
    }
    if (!live) resetDemo();
    toast.success(live ? "You have been signed out." : "Signed out of the demonstration session.");
    router.push("/login");
  };

  const exportData = () => {
    const payload = {
      note: live ? "PCEA Connect member data export." : "PCEA demonstration export, not a real member record.",
      member: { ...member, role: roleDef.label, homeChurch: homeChurch.name },
      giving,
      membershipRequests,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pcea-demo-profile.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pcea-container py-8 sm:py-10">
      {/* ── Identity header ─────────────────────────────────────── */}
      <div className="surface flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <span className="relative flex size-16 shrink-0 items-center justify-center rounded-full bg-royal font-display text-2xl font-semibold text-white">
            {profile.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
            <span className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full border-2 border-white bg-success">
              <BadgeCheck className="size-3.5 text-white" aria-hidden="true" />
            </span>
          </span>
          <div>
            <h1 className="font-display text-2xl font-semibold leading-tight text-foreground">
              {profile.name}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {[member.memberNumber, homeChurch.name].filter(Boolean).join(" · ")}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Pill tone={member.membershipStatus === "verified" ? "success" : "neutral"}>{member.membershipStatus === "verified" ? "Verified member" : "Membership pending"}</Pill>
              <Pill tone="royal">{roleDef.label}</Pill>
              {live ? null : <DemoTag label="Demo identity" />}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:border-royal/40 hover:text-royal"
          >
            <Pencil className="size-3.5" aria-hidden="true" /> Edit details
          </button>
          <Link
            href="/smart-card"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-sm font-medium text-white hover:bg-navy-soft"
          >
            <CreditCard className="size-3.5" aria-hidden="true" /> Smart card
          </Link>
        </div>
      </div>

      {/* ── Tabs ────────────────────────────────────────────────── */}
      <div
        role="tablist"
        aria-label="Profile sections"
        className="mt-6 flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`relative whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === t.id ? "text-royal" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
            {tab === t.id ? (
              <span className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-royal" />
            ) : null}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {/* ── Overview ─────────────────────────────────────────── */}
        {tab === "overview" ? (
          <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="space-y-5">
              <section className="surface p-5">
                <h2 className="font-display text-lg font-semibold text-foreground">Personal information</h2>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  {[
                    ["Full name", profile.name],
                    ["Email", profile.email],
                    ["Phone", profile.phone],
                    ["Home parish", member.parish],
                    ["Member since", member.joined],
                    ["Preferred language", "English"],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">
                        {label}
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-foreground">{value || "Not set"}</dd>
                    </div>
                  ))}
                </dl>
                {!live ? (
                  <p className="mt-4 border-t border-border pt-3 text-[0.65rem] leading-relaxed text-muted-foreground">
                    Name, phone and email changes are saved to this demonstration session only. In
                    production, a member record change is applied to the parish record.
                  </p>
                ) : null}
              </section>

              <section className="surface p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-foreground">Fellowships & ministries</h2>
                  <Link href="/ministries" className="text-xs font-medium text-royal hover:underline">
                    Browse
                  </Link>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {member.fellowshipGroups.map((g) => (
                    <li key={g.name} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                      <div className="flex items-center gap-3">
                        <Users className="size-4 text-royal" aria-hidden="true" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{g.name}</p>
                          <p className="text-xs text-muted-foreground">{g.role}</p>
                        </div>
                      </div>
                      {!live ? <DemoTag label="Sample" /> : null}
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="space-y-5">
              <section className="surface p-5">
                <h2 className="font-display text-lg font-semibold text-foreground">Your access</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {roleDef.scope} · {roleDef.summary}
                </p>
                <p className="mt-4 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-success">
                  Allowed
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                  {roleDef.can.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
                <p className="mt-3 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Not permitted
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                  {roleDef.cannot.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
                <p className="mt-4 rounded-lg bg-ivory-deep p-3 text-[0.65rem] leading-relaxed text-muted-foreground">
                  Production permissions are enforced by the PCEA server; the demo role switcher
                  changes presentation only.
                </p>
              </section>

              <section className="surface p-5">
                <h2 className="font-display text-lg font-semibold text-foreground">Quick links</h2>
                <ul className="mt-2 divide-y divide-border">
                  {[
                    { label: "Digital smart card", href: "/smart-card" },
                    { label: "Giving history", href: "#giving" },
                    { label: "Notifications", href: "#settings" },
                    { label: "Help & support", href: "/support" },
                  ].map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        onClick={() => {
                          if (l.href === "#giving") setTab("giving");
                          if (l.href === "#settings") setTab("settings");
                        }}
                        className="flex items-center justify-between py-2.5 text-sm text-foreground hover:text-royal"
                      >
                        {l.label}
                        <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        ) : null}

        {/* ── Membership ───────────────────────────────────────── */}
        {tab === "membership" ? (
          <div role="tabpanel" id="panel-membership" aria-labelledby="tab-membership" className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6">
              <PceaMark variant="symbol" className="pointer-events-none absolute -right-4 -top-2 h-32 w-auto opacity-[0.07]" />
              <p className="eyebrow mb-2">Membership record</p>
              <h2 className="font-display text-xl font-semibold text-foreground">{homeChurch.name}</h2>
              <p className="text-sm text-muted-foreground">
                {[homeChurch.parish, homeChurch.presbytery].filter(Boolean).join(" · ")}
              </p>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">Member number</dt>
                  <dd className="mt-0.5 font-mono text-sm text-foreground">{member.memberNumber}</dd>
                </div>
                <div>
                  <dt className="text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">Status</dt>
                  <dd className="mt-0.5">
                    <Pill tone={member.membershipStatus === "verified" ? "success" : "neutral"}>{member.membershipStatus === "verified" ? (live ? "Verified member" : "Verified (demonstration)") : "Awaiting parish verification"}</Pill>
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">Baptised</dt>
                  <dd className="mt-0.5 text-sm text-foreground">Record held by parish</dd>
                </div>
                <div>
                  <dt className="text-[0.65rem] uppercase tracking-[0.1em] text-muted-foreground">Communicant</dt>
                  <dd className="mt-0.5 text-sm text-foreground">{live ? "Record held by parish" : "Confirmed"}</dd>
                </div>
              </dl>
              <div className="mt-5 rounded-lg bg-ivory-deep p-3">
                <p className="text-[0.7rem] leading-relaxed text-muted-foreground">
                  Sacramental records are held by the parish and are not editable in the app.
                  Membership status is confirmed by the Parish Session.
                </p>
              </div>
            </section>

            <div className="space-y-5">
              <section className="surface p-5">
                <h2 className="font-display text-lg font-semibold text-foreground">Link an existing membership</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  If you were a member before creating this account, link your parish record. The
                  parish verifies the link before it becomes active.
                </p>
                <label htmlFor="member-link" className="mt-3 block text-xs font-medium text-foreground">
                  Member number
                </label>
                <input
                  id="member-link"
                  value={linkCode}
                  onChange={(e) => setLinkCode(e.target.value)}
                  placeholder="e.g. PCEA-2019-00123"
                  className="mt-1 h-10 w-full rounded-lg border border-input bg-card px-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (linkCode.trim().length < 6) {
                      toast.error("Enter a member number to continue.");
                      return;
                    }
                    setLinked(true);
                    toast.success("Link request recorded for parish verification (demo).");
                  }}
                  className="mt-3 w-full rounded-lg bg-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-royal-deep"
                >
                  Request link
                </button>
                {linked ? (
                  <p className="mt-2 text-xs text-success">
                    Requested. The parish office verifies before membership is linked.
                  </p>
                ) : null}
              </section>

              {membershipRequests.length > 0 ? (
                <section className="surface p-5">
                  <h2 className="font-display text-lg font-semibold text-foreground">Requests you made</h2>
                  <ul className="mt-2 space-y-2">
                    {membershipRequests.map((r) => (
                      <li key={`${r.church}-${r.date}`} className="text-sm text-muted-foreground">
                        {r.church} ·{" "}
                        <span className="text-foreground">awaiting parish review</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* ── Giving ───────────────────────────────────────────── */}
        {tab === "giving" ? (
          <div role="tabpanel" id="panel-giving" aria-labelledby="tab-giving" className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <section className="surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">Giving history</h2>
                  <p className="text-xs text-muted-foreground">
                    {giving.length} records{live ? "" : " · demonstration only"}
                  </p>
                </div>
                <Link
                  href="/giving"
                  className="rounded-lg bg-royal px-3.5 py-2 text-xs font-semibold text-white hover:bg-royal-deep"
                >
                  Give now
                </Link>
              </div>
              {giving.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground">No giving records yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-ivory-deep/60 text-[0.65rem] uppercase tracking-[0.08em] text-muted-foreground">
                      <tr>
                        <th className="px-5 py-2.5 font-medium">Date</th>
                        <th className="px-5 py-2.5 font-medium">Category</th>
                        <th className="px-5 py-2.5 font-medium">Method</th>
                        <th className="px-5 py-2.5 font-medium">Status</th>
                        <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {giving.map((g) => (
                        <tr key={g.id}>
                          <td className="px-5 py-3 text-muted-foreground">
                            {formatDate(g.createdAt.slice(0, 10))}
                          </td>
                          <td className="px-5 py-3 font-medium text-foreground">{g.categoryLabel}</td>
                          <td className="px-5 py-3 text-muted-foreground">{g.methodLabel}</td>
                          <td className="px-5 py-3">
                            {g.status === "confirmed" ? (
                              <Pill tone="success">Confirmed</Pill>
                            ) : g.status === "pending" ? (
                              <Pill tone="gold">Pending</Pill>
                            ) : (
                              <Pill tone="flame">Failed</Pill>
                            )}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-foreground">
                            {formatKes(g.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <aside className="space-y-5">
              <div className="royal-panel rounded-2xl p-6">
                <p className="text-[0.65rem] uppercase tracking-[0.14em] text-white/60">
                  Confirmed on record
                </p>
                <p className="mt-2 font-display text-[2.2rem] font-semibold leading-none text-white">
                  {formatKes(totalGiven)}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-white/60">
                  Demonstration totals. Official statements are issued by the parish finance
                  office.
                </p>
              </div>
              <div className="surface p-5">
                <h3 className="font-display text-base font-semibold text-foreground">Receipts</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  A receipt is issued only after settlement is confirmed. Pending requests show an
                  acknowledgement instead.
                </p>
                <Link href="/giving" className="mt-3 inline-block text-sm font-medium text-royal hover:underline">
                  Open giving & receipts →
                </Link>
              </div>
            </aside>
          </div>
        ) : null}

        {/* ── Settings ─────────────────────────────────────────── */}
        {tab === "settings" ? (
          <div role="tabpanel" id="panel-settings" aria-labelledby="tab-settings" className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="space-y-5">
              <section className="surface p-5">
                <div className="flex items-center gap-2">
                  <Bell className="size-4 text-royal" aria-hidden="true" />
                  <h2 className="font-display text-lg font-semibold text-foreground">Notifications</h2>
                </div>
                <div className="mt-2">
                  <Toggle id="n-service" label="Service reminders" description="A reminder before Sunday and mid-week services." defaultOn />
                  <Toggle id="n-events" label="Events & fellowships" description="Updates from PCMF, Guild and other ministries you belong to." defaultOn />
                  <Toggle id="n-giving" label="Giving confirmations" description="Notify me when a payment is confirmed and a receipt is issued." defaultOn />
                  <Toggle id="n-general" label="General announcements" description="Parish notices and church-wide communication." defaultOn={false} />
                </div>
              </section>

              <section className="surface p-5">
                <div className="flex items-center gap-2">
                  <Eye className="size-4 text-royal" aria-hidden="true" />
                  <h2 className="font-display text-lg font-semibold text-foreground">Privacy</h2>
                </div>
                <div className="mt-2">
                  <Toggle id="p-directory" label="Show me in the parish directory" description="Allow other members of your parish to find your name." defaultOn={false} />
                  <Toggle id="p-fellowship" label="Share fellowship memberships" description="Show your PCMF or Guild membership to that organisation's leaders." defaultOn />
                  <Toggle id="p-card" label="Allow smart card verification" description="Let authorised stewards verify your membership at church events." defaultOn />
                </div>
                <p className="mt-3 text-[0.65rem] leading-relaxed text-muted-foreground">
                  Privacy choices are stored per account. In production they are enforced
                  server-side, not by hiding interface elements.
                </p>
              </section>
            </div>

            <div className="space-y-5">
              <section className="surface p-5">
                <div className="flex items-center gap-2">
                  <Shield className="size-4 text-royal" aria-hidden="true" />
                  <h2 className="font-display text-lg font-semibold text-foreground">Account & security</h2>
                </div>
                <ul className="mt-3 space-y-2 text-sm">
                  <li className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Email</span>
                    <span className="font-medium text-foreground">{member.email}</span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Password</span>
                    <Link href="/forgot-password" className="font-medium text-royal hover:underline">
                      Reset
                    </Link>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Session</span>
                    <Pill tone="gold">Demo session</Pill>
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={() => toast.info("Two-factor authentication is prepared but not enabled in this release.")}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:border-royal/40 hover:text-royal"
                >
                  <KeyRound className="size-3.5" aria-hidden="true" /> Two-factor authentication
                  <Pill>Prepared</Pill>
                </button>
              </section>

              <section className="surface p-5">
                <h2 className="font-display text-lg font-semibold text-foreground">Your data</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Download a copy of what this demonstration holds for you.
                </p>
                <button
                  type="button"
                  onClick={exportData}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:border-royal/40 hover:text-royal"
                >
                  <Download className="size-3.5" aria-hidden="true" /> Download my data
                </button>
              </section>

              <button
                type="button"
                onClick={signOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-semibold text-destructive hover:bg-destructive/10"
              >
                <LogOut className="size-4" aria-hidden="true" /> Sign out
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* ── Edit details dialog ────────────────────────────────── */}
      {editing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="edit-title" className="w-full max-w-md rounded-2xl bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="eyebrow mb-1">Personal information</p>
                <h2 id="edit-title" className="font-display text-xl font-semibold text-foreground">
                  Edit your details
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="Close"
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <form
              className="mt-4 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                if (form.name.trim().length < 2) {
                  toast.error("Enter your full name.");
                  return;
                }
                if (!live && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
                  toast.error("Enter a valid email address.");
                  return;
                }
                if (form.phone.trim() && !/^\+?[0-9 ]{9,18}$/.test(form.phone.trim())) {
                  toast.error("Enter a valid phone number.");
                  return;
                }
                if (live) {
                  setSaving(true);
                  try {
                    await api.put("/api/auth/me", { fullName: form.name.trim(), phone: form.phone.trim() });
                    setProfile({ ...form, email: profile.email });
                    setEditing(false);
                    notifyAuthChanged();
                    toast.success("Your details have been saved.");
                  } catch (err) {
                    toast.error(apiErrorMessage(err, "Could not save your details. Please try again."));
                  } finally {
                    setSaving(false);
                  }
                  return;
                }
                setProfile(form);
                setEditing(false);
                toast.success("Details updated for this demonstration session.");
              }}
            >
              {[
                { id: "fullName", label: "Full name", key: "name" as const, type: "text" },
                { id: "email", label: "Email", key: "email" as const, type: "email" },
                { id: "phone", label: "Phone", key: "phone" as const, type: "tel" },
              ].map((f) => (
                <div key={f.id}>
                  <label htmlFor={f.id} className="mb-1 block text-xs font-medium text-foreground">
                    {f.label}
                  </label>
                  <input
                    id={f.id}
                    type={f.type}
                    value={form[f.key]}
                    readOnly={live && f.key === "email"}
                    aria-describedby={live && f.key === "email" ? "email-note" : undefined}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm read-only:bg-muted read-only:text-muted-foreground focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                  />
                </div>
              ))}
              <p id="email-note" className="text-[0.7rem] leading-relaxed text-muted-foreground">
                {live
                  ? "Your email is your sign-in, so it cannot be changed here. Contact the church office to change it."
                  : "Demonstration only. This does not change a parish record."}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-royal-deep disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
