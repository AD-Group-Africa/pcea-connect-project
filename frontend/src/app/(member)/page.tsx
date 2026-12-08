"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  CreditCard,
  HandCoins,
  MapPin,
  Play,
  Radio,
  Users,
} from "lucide-react";
import { PceaMark } from "@/components/brand/pcea-mark";
import { DemoTag, Pill, SectionHeading } from "@/components/pcea/kit";
import { churchHref, useHomeChurch } from "@/lib/pcea/directory";
import { usePceaSession } from "@/lib/pcea/session";
import {
  MINISTRIES,
  ROLES,
  SERMONS,
  formatDate,
  formatKes,
  ministrySlugFor,
} from "@/lib/pcea/data";

/**
 * Role-scoped workspace. Each role sees a different summary of its
 * responsibilities - presentation only in the demonstration session, but the
 * shape matches how production permissions will scope the home screen.
 */
const ROLE_WORKSPACE: Record<
  string,
  { title: string; note: string; items: { label: string; value: string }[]; action: { label: string; href: string } }
> = {
  VISITOR: {
    title: "You are exploring as a visitor",
    note: "Nothing here makes you a member. Discover a congregation, then request membership when you are ready.",
    items: [
      { label: "Churches listed", value: "8 (sample)" },
      { label: "Membership", value: "Not claimed" },
    ],
    action: { label: "Find a church", href: "/explore" },
  },
  MEMBER: {
    title: "Your member workspace",
    note: "Your parish record, fellowship life and giving in one place.",
    items: [
      { label: "Home parish", value: "St. Andrew's" },
      { label: "Fellowships", value: "2" },
    ],
    action: { label: "Open membership card", href: "/smart-card" },
  },
  ELDER: {
    title: "Elder · pastoral district",
    note: "Communion preparation and pastoral follow-up for your district. Member records are scoped to your district server-side.",
    items: [
      { label: "Communion Sunday", value: "8 Nov" },
      { label: "Care follow-ups", value: "3 open (sample)" },
    ],
    action: { label: "Prayer & care guidance", href: "/support" },
  },
  DEACON: {
    title: "Deacon · mercy ministry",
    note: "Welfare requests and home visits are coordinated with the parish pastoral team.",
    items: [
      { label: "Welfare cases", value: "2 open (sample)" },
      { label: "Visits this week", value: "4" },
    ],
    action: { label: "Household mercy fund", href: "/ministries/womens-guild" },
  },
  MINISTER: {
    title: "Minister · parish",
    note: "Worship content, membership requests and pastoral oversight for the congregation.",
    items: [
      { label: "Membership requests", value: "1 pending" },
      { label: "Next service", value: "Sun 9:00 AM" },
    ],
    action: { label: "Manage worship content", href: "/live" },
  },
  CHURCH_ADMIN: {
    title: "Church administrator · parish office",
    note: "Parish profile, notices and events. Administrative access never includes financial approval.",
    items: [
      { label: "Published notices", value: "4" },
      { label: "Upcoming events", value: "5" },
    ],
    action: { label: "Review parish activities", href: "/ministries" },
  },
  FINANCE_OFFICER: {
    title: "Finance officer · parish finance",
    note: "Giving records and reconciliation. A payment is only marked confirmed after provider settlement.",
    items: [
      { label: "Pending confirmations", value: "0" },
      { label: "M-Pesa", value: "Prepared" },
    ],
    action: { label: "Open giving ledger", href: "/giving" },
  },
  MINISTRY_LEADER: {
    title: "Ministry leader · PCMF",
    note: "Your scope is the fellowship you lead. Other ministries and parish finance remain out of scope.",
    items: [
      { label: "Ikobi ria gai", value: "62% pledged" },
      { label: "Next meeting", value: "14 Nov" },
    ],
    action: { label: "Open PCMF space", href: "/ministries/pcmf" },
  },
};

const QUICK_ACTIONS = [
  {
    label: "Give",
    hint: "Tithes & offerings",
    href: "/giving",
    icon: HandCoins,
    tone: "bg-royal-soft text-royal",
  },
  {
    label: "Smart card",
    hint: "Digital membership",
    href: "/smart-card",
    icon: CreditCard,
    tone: "bg-gold-soft text-gold-ink",
  },
  {
    label: "Find a church",
    hint: "Search the directory",
    href: "/explore",
    icon: MapPin,
    tone: "bg-[#E9F5EE] text-success",
  },
  {
    label: "Fellowships",
    hint: "PCMF, Guild & more",
    href: "/ministries",
    icon: Users,
    tone: "bg-[#FBEDEE] text-flame-red",
  },
];

export default function HomePage() {
  const { member, role, giving, announcements, events, realData } = usePceaSession();
  // Outside demo mode nothing here falls back to sample content.
  const live = realData;
  const homeChurch = useHomeChurch();
  const churchLink = churchHref(homeChurch);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = live ? events.filter((e) => e.date >= today) : events;
  const nextService = live
    ? upcoming.find((e) => /service|worship/i.test(`${e.category} ${e.title}`)) ?? null
    : null;
  const roleDef = ROLES.find((r) => r.id === role) ?? ROLES[1];
  const featured = SERMONS[0];
  const confirmedThisMonth = giving
    .filter((g) => g.status === "confirmed")
    .reduce((sum, g) => sum + g.amount, 0);

  const fellowshipSpotlights = live
    ? MINISTRIES.filter((m) =>
        member.ministries.some((name) => name.toLowerCase() === m.name.toLowerCase() || name.toLowerCase() === m.shortName?.toLowerCase())
      )
    : MINISTRIES.filter((m) => ["pcmf", "womens-guild"].includes(m.slug));
  const workspace = ROLE_WORKSPACE[role] ?? ROLE_WORKSPACE.MEMBER;
  // Signed in: show the member's real figures, not the sample statistics.
  const workspaceItems = live
    ? [
        { label: "Home church", value: member.homeChurch },
        { label: "Fellowships", value: String(member.ministries.length) },
      ]
    : workspace.items;

  return (
    <div className="pcea-container py-8 sm:py-10">
      {/* ── Greeting ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">
            {homeChurch ? `Your home parish${homeChurch.town ? ` · ${homeChurch.town}` : ""}` : "Welcome"}
          </p>
          <h1 className="font-display text-[1.9rem] font-semibold leading-[1.08] text-foreground sm:text-[2.6rem]">
            {member.fullName.trim() ? `Welcome back, ${member.fullName.trim().split(" ")[0]}.` : "Welcome back."}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">
            {homeChurch
              ? `You are at home in ${homeChurch.parish || homeChurch.name}. Here is what is happening in the life of the congregation this week.`
              : "You have not joined a church yet. Find your congregation in Explore to see its services and news here."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="royal">{roleDef.label}</Pill>
          <Pill>{roleDef.scope}</Pill>
          {live ? null : <DemoTag label="Demo session" />}
        </div>
      </div>

      {/* ── Next service + home church ───────────────────────────── */}
      <div className="mt-7 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <section className="royal-panel relative overflow-hidden rounded-2xl p-6 sm:p-8">
          <PceaMark variant="symbol" className="pointer-events-none absolute -right-8 -top-4 h-[13rem] w-auto opacity-[0.13]" />
          <div className="relative">
            <div className="flex items-center gap-2">
              <span className="live-dot size-2 rounded-full bg-[#FF5A4E]" aria-hidden="true" />
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-white/70">
                Next service
              </p>
            </div>
            <h2 className="mt-3 font-display text-[1.7rem] font-semibold leading-tight text-white sm:text-[2.1rem]">
              {nextService ? nextService.title : realData ? "No service scheduled yet" : "Sunday Main Service"}
            </h2>
            <p className="mt-1.5 text-sm text-white/70">
              {nextService
                ? [nextService.venue, member.homeChurch].filter(Boolean).join(" · ")
                : realData
                  ? "Your church publishes its services here."
                  : `Holy Communion · ${homeChurch?.name ?? ""}`}
            </p>

            {nextService || !realData ? (
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white">
              <span className="flex items-center gap-2">
                <CalendarDays className="size-4 text-[#E8B71B]" aria-hidden="true" />
                {nextService
                  ? new Date(`${nextService.date}T00:00:00`).toLocaleDateString("en-GB", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })
                  : "Sunday, 8 November"}
              </span>
              <span className="flex items-center gap-2">
                <span className="font-display text-lg font-semibold">{nextService ? nextService.time : "9:00 AM"}</span>
                {!realData ? <span className="text-white/60">English / Kiswahili</span> : null}
              </span>
            </div>
            ) : null}

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/live"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-royal transition-colors hover:bg-white/90"
              >
                <Radio className="size-4" aria-hidden="true" /> Watch live
              </Link>
              <Link
                href={churchLink}
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                {homeChurch ? "Service details" : "Find your church"} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="surface p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow mb-2">Home church</p>
              <h2 className="font-display text-xl font-semibold leading-snug text-foreground">
                {homeChurch ? homeChurch.name : "Not chosen yet"}
              </h2>
              {homeChurch?.parish ? <p className="mt-1 text-sm text-muted-foreground">{homeChurch.parish}</p> : null}
            </div>
            <span
              className="mt-1 size-9 shrink-0 rounded-lg"
              style={{ backgroundColor: homeChurch?.accent ?? "#1B2E8C" }}
              aria-hidden="true"
            />
          </div>

          <dl className="mt-5 space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Presbytery</dt>
              <dd className="text-right font-medium text-foreground">{homeChurch?.presbytery || "Not listed"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Location</dt>
              <dd className="text-right font-medium text-foreground">{homeChurch?.town || homeChurch?.address || "Not listed"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Membership</dt>
              <dd className="text-right">
                <Pill tone={member.membershipStatus === "verified" ? "success" : "neutral"}>
                  {member.membershipStatus === "verified" ? "Verified member" : homeChurch ? "Pending" : "Not joined"}
                </Pill>
              </dd>
            </div>
          </dl>

          {homeChurch && homeChurch.serviceTimes.length > 0 ? (
          <div className="mt-5 border-t border-border pt-4">
            <p className="text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
              Service times
            </p>
            <ul className="mt-2 space-y-1.5">
              {homeChurch.serviceTimes.slice(0, 2).map((s) => (
                <li key={`${s.day}-${s.time}`} className="flex justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">
                    {s.day} · {s.label}
                  </span>
                  <span className="font-medium text-foreground">{s.time}</span>
                </li>
              ))}
            </ul>
          </div>
          ) : null}

          <Link
            href={churchLink}
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-royal hover:underline"
          >
            {homeChurch ? "View parish" : "Find your church"} <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      </div>

      {/* ── Quick actions ────────────────────────────────────────── */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="group surface flex items-center gap-3 p-3.5 transition-colors hover:border-royal/30 hover:bg-card"
            >
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${action.tone}`}>
                <Icon className="size-[1.15rem]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {action.label}
                </span>
                <span className="block truncate text-[0.7rem] text-muted-foreground">
                  {action.hint}
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      {/* ── Role-scoped workspace ────────────────────────────────── */}
      <section className="surface mt-6 overflow-hidden">
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1.4fr_1fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Your workspace</p>
              {live ? null : <DemoTag label="Demo role" />}
            </div>
            <h2 className="mt-2 font-display text-lg font-semibold text-foreground sm:text-xl">
              {(ROLE_WORKSPACE[role] ?? ROLE_WORKSPACE.MEMBER).title}
            </h2>
            <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
              {(ROLE_WORKSPACE[role] ?? ROLE_WORKSPACE.MEMBER).note}
            </p>
          </div>
          <dl className="flex gap-6">
            {workspaceItems.map((item) => (
              <div key={item.label}>
                <dt className="text-[0.6rem] uppercase tracking-[0.1em] text-muted-foreground">
                  {item.label}
                </dt>
                <dd className="mt-0.5 font-display text-base font-semibold text-foreground">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          <Link
            href={(ROLE_WORKSPACE[role] ?? ROLE_WORKSPACE.MEMBER).action.href}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-royal/40 hover:text-royal"
          >
            {(ROLE_WORKSPACE[role] ?? ROLE_WORKSPACE.MEMBER).action.label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ── Announcements + events ───────────────────────────────── */}
      <div className="mt-10 grid gap-8 lg:grid-cols-[1.35fr_1fr]">
        <section>
          <SectionHeading
            eyebrow="From the parish office"
            title="Announcements"
            description={live ? "Notices published for your congregation by the parish office." : "Notices published for the congregation. In production these are posted by authorised parish administrators."}
          />
          <ul className="space-y-3">
            {announcements.length === 0 ? (
              <li className="surface p-5 text-sm text-muted-foreground">
                No announcements have been published for your congregation yet.
              </li>
            ) : null}
            {announcements.slice(0, 3).map((a) => (
              <li key={a.id} className="surface p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {a.priority === "important" ? <Pill tone="flame">Important</Pill> : null}
                  <Pill>{a.tag}</Pill>
                  <span className="text-[0.7rem] text-muted-foreground">{formatDate(a.date)}</span>
                </div>
                <h3 className="mt-2.5 font-display text-[1.05rem] font-semibold text-foreground">
                  {a.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{a.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionHeading
            eyebrow="Diary"
            title="Upcoming events"
            action={{ label: "Ministries", href: "/ministries" }}
          />
          <ul className="space-y-3">
            {upcoming.length === 0 ? (
              <li className="surface p-5 text-sm text-muted-foreground">
                No upcoming events are scheduled.
              </li>
            ) : null}
            {upcoming.slice(0, 3).map((e) => {
              const d = new Date(`${e.date}T00:00:00`);
              return (
                <li key={e.id}>
                  <Link
                    href={
                      e.ministry && ministrySlugFor(e.ministry)
                        ? `/ministries/${ministrySlugFor(e.ministry)}`
                        : "/ministries"
                    }
                    className="surface flex gap-4 p-4 transition-colors hover:border-royal/30"
                  >
                    <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-ivory-deep text-foreground">
                      <span className="text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                        {d.toLocaleDateString("en-GB", { month: "short" })}
                      </span>
                      <span className="font-display text-xl font-semibold leading-none">
                        {d.getDate()}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-snug text-foreground">
                        {e.title}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {e.time} · {e.venue}
                      </span>
                      <span className="mt-1.5 flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
                        {e.ministry ? <Pill>{e.ministry}</Pill> : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {live ? null : (
      <>
      {/* ── Featured sermon ──────────────────────────────────────── */}
      <section className="mt-10">
        <SectionHeading
          eyebrow="This week's word"
          title="Featured sermon"
          action={{ label: "Sermon library", href: "/live" }}
        />
        <Link
          href={`/live/${featured.slug}`}
          className="group surface grid overflow-hidden rounded-2xl md:grid-cols-[1.1fr_1fr]"
        >
          <div
            className="relative flex min-h-[13rem] items-end p-6"
            style={{
              background: `linear-gradient(150deg, ${featured.accent} 0%, #0B1733 100%)`,
            }}
          >
            <PceaMark variant="symbol" className="absolute right-4 top-3 h-20 w-auto opacity-20" />
            <span className="inline-flex size-12 items-center justify-center rounded-full bg-white/95 text-royal shadow-lg transition-transform group-hover:scale-105">
              <Play className="ml-0.5 size-5" fill="currentColor" aria-hidden="true" />
            </span>
            <div className="absolute bottom-5 right-5 rounded-md bg-black/40 px-2 py-1 text-[0.65rem] font-medium text-white">
              {featured.duration}
            </div>
          </div>
          <div className="p-6">
            <Pill tone="royal">{featured.series}</Pill>
            <h3 className="mt-3 font-display text-[1.4rem] font-semibold leading-snug text-foreground">
              {featured.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{featured.summary}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{featured.speaker}</span>
              <span>·</span>
              <span>{featured.role}</span>
              <span>·</span>
              <span>{featured.scripture}</span>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-royal">
              Watch sermon <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </div>
        </Link>
      </section>

      </>
      )}

      {/* ── Fellowship + giving ─────────────────────────────────── */}
      <div className="mt-10 grid gap-8 lg:grid-cols-[1.35fr_1fr]">
        <section>
          <SectionHeading
            eyebrow="Fellowship"
            title="Your organisations"
            action={{ label: "All ministries", href: "/ministries" }}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {fellowshipSpotlights.length === 0 ? (
              <Link
                href="/ministries"
                className="surface p-5 text-sm text-muted-foreground transition-colors hover:border-royal/30 sm:col-span-2"
              >
                You have not joined a fellowship yet.{" "}
                <span className="font-medium text-royal">Explore ministries</span>
              </Link>
            ) : null}
            {fellowshipSpotlights.map((m) => (
              <Link
                key={m.id}
                href={`/ministries/${m.slug}`}
                className="group overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-[0_18px_40px_-28px_rgba(11,23,51,0.5)]"
              >
                <div className="h-1.5 w-full" style={{ backgroundColor: m.colour }} />
                <div className="p-5">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em]" style={{ color: m.colour }}>
                    {m.shortName}
                  </p>
                  <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-foreground">
                    {m.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {m.tagline}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium" style={{ color: m.colour }}>
                    Open fellowship <ChevronRight className="size-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <SectionHeading eyebrow="Stewardship" title="Your giving" />
          <div className="surface p-5">
            <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
              Confirmed giving on record
            </p>
            <p className="mt-1 font-display text-[2rem] font-semibold leading-none text-foreground">
              {formatKes(confirmedThisMonth)}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {live
                ? "Only gifts confirmed by the payment provider and reconciled by the parish finance office are counted."
                : "Demonstration records only. Live giving is confirmed by the payment provider and reconciled by the parish finance office."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/giving"
                className="inline-flex items-center gap-1.5 rounded-lg bg-royal px-3.5 py-2 text-sm font-medium text-white hover:bg-royal-deep"
              >
                <HandCoins className="size-4" aria-hidden="true" /> Give now
              </Link>
              <Link
                href="/profile#giving"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                Giving history
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
