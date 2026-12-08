"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Radio,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PceaMark } from "@/components/brand/pcea-mark";
import { DemoTag, Pill, SectionHeading } from "@/components/pcea/kit";
import api, { apiErrorMessage } from "@/lib/api";
import { EVENTS, MINISTRIES, formatDate } from "@/lib/pcea/data";
import { invalidateDirectory, useChurch, useMinistries } from "@/lib/pcea/directory";
import { notifyAuthChanged, usePceaSession } from "@/lib/pcea/session";
import { useEscapeToClose } from "@/lib/pcea/use-escape";

export default function ChurchProfilePage() {
  const params = useParams<{ slug: string }>();
  const { data: church, loading } = useChurch(String(params.slug));
  const { data: allMinistries } = useMinistries();
  const {
    homeChurch,
    setHomeChurch,
    requestMembership,
    membershipRequests,
    realData,
    authenticated,
    member,
    events,
  } = usePceaSession();
  const [joining, setJoining] = useState(false);
  const [open, setOpen] = useState(false);
  useEscapeToClose(open, () => setOpen(false));
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", note: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (loading) {
    return (
      <div className="pcea-container py-10" aria-busy="true">
        <div className="h-48 animate-pulse rounded-2xl bg-muted/60" />
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-muted/60" />
      </div>
    );
  }
  if (!church) notFound();

  // In real mode the member's home church is the congregation on their account.
  const isHome = realData
    ? Boolean(member.homeChurch) && member.homeChurch === church.name
    : homeChurch.slug === church.slug;
  const hasOtherHome = realData && Boolean(member.parish) && !isHome;
  const alreadyRequested = membershipRequests.some((r) => r.church === church.name);
  const churchMinistries = realData
    ? allMinistries.filter((m) => m.congregationId && m.congregationId === church.congregationId)
    : MINISTRIES.filter((m) =>
        church.organisations.some(
          (o) => m.shortName.toLowerCase() === o.toLowerCase() || m.name.toLowerCase().includes(o.toLowerCase())
        )
      );
  const upcoming = realData ? (isHome ? events.slice(0, 3) : []) : EVENTS.slice(0, 3);

  /** Signed-in members join through the API; the parish sees them on its register. */
  const joinCongregation = async () => {
    if (!church.congregationId) return;
    setJoining(true);
    try {
      await api.put("/api/members/me/congregation", { congregationId: church.congregationId });
      invalidateDirectory();
      notifyAuthChanged();
      toast.success(`${church.name} is now your home church.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not join this church. Please try again."));
    } finally {
      setJoining(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^\+?[0-9 ()-]{9,20}$/.test(form.phone.trim())) {
      setError("Please enter a valid phone number.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    requestMembership(church.name);
    setSent(true);
    toast.success("Membership request recorded for this demonstration.");
  };

  return (
    <>
      <div className="border-b border-border bg-card">
        <div
          className="relative overflow-hidden"
          style={{ background: `linear-gradient(135deg, ${church.accent} 0%, #0B1733 78%)` }}
        >
          <PceaMark variant="symbol" className="pointer-events-none absolute -right-6 top-3 h-48 w-auto opacity-[0.16]" />
          <div className="pcea-container relative py-7 sm:py-9">
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to directory
            </Link>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {church.live !== "offline" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.08em] text-flame-red">
                  <Radio className="size-3" aria-hidden="true" />
                  {church.live === "live" ? "Live now" : "Livestream scheduled"}
                </span>
              ) : null}
              {!realData ? (
                <DemoTag
                  label="Sample parish record"
                  className="border-white/25 bg-white/10 text-white/85"
                />
              ) : null}
            </div>
            <h1 className="mt-3 max-w-3xl font-display text-[1.8rem] font-semibold leading-[1.08] text-white sm:text-[2.5rem]">
              {church.name}
            </h1>
            {church.summary ? (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-[0.95rem]">
                {church.summary}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
              {church.address || church.town ? (
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden="true" />{" "}
                  {[church.address, church.town].filter(Boolean).join(", ")}
                </span>
              ) : null}
              {church.parish ? <span>{church.parish}</span> : null}
              {church.presbytery ? <span>{church.presbytery}</span> : null}
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {realData ? (
                isHome ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-royal">
                    <CheckCircle2 className="size-4" aria-hidden="true" /> Your home church
                  </span>
                ) : !authenticated ? (
                  <Link
                    href="/login"
                    className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-royal hover:bg-white/90"
                  >
                    Sign in to join
                  </Link>
                ) : hasOtherHome ? null : (
                  <button
                    type="button"
                    onClick={joinCongregation}
                    disabled={joining || !church.congregationId}
                    className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-royal hover:bg-white/90 disabled:opacity-60"
                  >
                    {joining ? "Joining..." : "Make this my home church"}
                  </button>
                )
              ) : (
              <button
                type="button"
                onClick={() => {
                  setOpen(true);
                  setSent(alreadyRequested);
                }}
                className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-royal hover:bg-white/90"
              >
                {alreadyRequested ? "Membership requested" : "Request membership"}
              </button>
              )}
              {church.live !== "offline" ? (
                <Link
                  href="/live"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <Radio className="size-4" aria-hidden="true" /> Watch livestream
                </Link>
              ) : null}
              {!realData ? (
                <button
                  type="button"
                  onClick={() => {
                    setHomeChurch(church.slug);
                    toast.success(`${church.name} is now your selected home church (demo).`);
                  }}
                  className="rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  {isHome ? "Selected home church" : "Set as home church"}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="pcea-container grid gap-8 py-9 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-9">
          {church.serviceTimes.length > 0 ? (
          <section>
            <SectionHeading eyebrow="Worship" title="Service times" />
            <ul className="surface divide-y divide-border overflow-hidden">
              {church.serviceTimes.map((s) => (
                <li key={`${s.day}-${s.time}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{s.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.day}
                      {s.language ? ` · ${s.language}` : ""}
                    </p>
                  </div>
                  <p className="font-display text-lg font-semibold text-royal">{s.time}</p>
                </li>
              ))}
            </ul>
            {!realData ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Sample service times. Verified times are published by the parish administrator.
              </p>
            ) : null}
          </section>
          ) : null}

          <section>
            <SectionHeading eyebrow="Leadership" title="Ministers & leadership" />
            {church.minister ? (
              <div className="surface flex items-center gap-4 p-5">
                <span className="flex size-12 items-center justify-center rounded-full bg-royal-soft font-display text-lg font-semibold text-royal">
                  {church.minister.name.charAt(0)}
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">{church.minister.name}</p>
                  <p className="text-xs text-muted-foreground">{church.minister.role}</p>
                  <DemoTag className="mt-2" label="Sample, not an official appointment" />
                </div>
              </div>
            ) : (
              <div className="surface-ivory p-5">
                <p className="text-sm font-medium text-foreground">Leadership details not published</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Minister and elder details are only shown where the parish has authorised
                  publication. Contact the parish office for current leadership information.
                </p>
              </div>
            )}
          </section>

          {churchMinistries.length > 0 ? (
          <section>
            <SectionHeading
              eyebrow="Belonging"
              title="Organisations & fellowships"
              description="Each fellowship keeps its own identity, calendar and membership while remaining part of PCEA."
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {churchMinistries.map((m) => (
                <Link
                  key={m.id}
                  href={`/ministries/${m.slug}`}
                  className="surface flex items-center gap-3 p-4 hover:border-royal/30"
                >
                  <span
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                    style={{ backgroundColor: m.colour }}
                  >
                    {m.shortName.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">{m.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{m.meeting || m.tagline}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
          ) : null}

          {upcoming.length > 0 ? (
          <section>
            <SectionHeading eyebrow="Diary" title="Upcoming at this parish" />
            <ul className="space-y-3">
              {upcoming.map((e) => (
                <li key={e.id} className="surface flex items-start gap-4 p-4">
                  <CalendarDays className="mt-0.5 size-5 shrink-0 text-royal" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{e.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {[formatDate(e.date), e.time, e.venue].filter(Boolean).join(" · ")}
                    </p>
                    {e.description ? (
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{e.description}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
          ) : null}
        </div>

        <aside className="space-y-4">
          <div className="surface p-5">
            <h2 className="font-display text-lg font-semibold text-foreground">Visit & contact</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {church.address || church.town ? (
                <li className="flex gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-royal" aria-hidden="true" />
                  <span className="text-muted-foreground">
                    {church.address}
                    {church.town || church.county ? <br /> : null}
                    {[church.town, church.county].filter(Boolean).join(", ")}
                  </span>
                </li>
              ) : null}
              {church.phone ? (
                <li className="flex gap-2.5">
                  <Phone className="mt-0.5 size-4 shrink-0 text-royal" aria-hidden="true" />
                  <a href={`tel:${church.phone.replace(/\s/g, "")}`} className="text-muted-foreground hover:text-royal">
                    {church.phone}
                  </a>
                </li>
              ) : null}
              {church.email ? (
                <li className="flex gap-2.5">
                  <Mail className="mt-0.5 size-4 shrink-0 text-royal" aria-hidden="true" />
                  <a href={`mailto:${church.email}`} className="break-all text-muted-foreground hover:text-royal">
                    {church.email}
                  </a>
                </li>
              ) : null}
              {church.website ? (
                <li className="flex gap-2.5">
                  <ExternalLink className="mt-0.5 size-4 shrink-0 text-royal" aria-hidden="true" />
                  <a href={church.website} target="_blank" rel="noreferrer noopener" className="break-all text-muted-foreground hover:text-royal">
                    {church.website.replace(/^https?:\/\//, "")}
                  </a>
                </li>
              ) : null}
            </ul>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                church.coordinates.lat && church.coordinates.lng
                  ? `${church.coordinates.lat},${church.coordinates.lng}`
                  : [church.name, church.town, "Kenya"].filter(Boolean).join(", ")
              )}`}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:border-royal/40 hover:text-royal"
            >
              Open in Maps <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            {!realData ? (
              <p className="mt-3 text-[0.65rem] text-muted-foreground">
                Contact details are sample values in this demonstration.
              </p>
            ) : null}
          </div>

          {church.facilities.length > 0 ? (
          <div className="surface p-5">
            <h2 className="font-display text-lg font-semibold text-foreground">Accessibility</h2>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {church.facilities.map((f) => (
                <li key={f}>
                  <Pill>{f}</Pill>
                </li>
              ))}
            </ul>
          </div>
          ) : null}

          {!realData ? (
          <div className="surface-ivory p-5">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-royal" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-foreground">Becoming a member</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              A request is reviewed by the parish. The exact steps - catechism, interview or
              session approval - vary by parish and are configurable, subject to church approval.
            </p>
            <ol className="mt-3 space-y-1.5 text-xs text-muted-foreground">
              <li>1. Submit a membership request</li>
              <li>2. The parish reviews and contacts you</li>
              <li>3. Membership is confirmed by the session</li>
              <li>4. Your digital membership card is issued</li>
            </ol>
            <button
              type="button"
              onClick={() => {
                setOpen(true);
                setSent(alreadyRequested);
              }}
              className="mt-4 w-full rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-soft"
            >
              {alreadyRequested ? "Request already recorded" : "Start a membership request"}
            </button>
          </div>
          ) : null}
        </aside>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 p-0 sm:items-center sm:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="membership-title"
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-card p-6 shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow mb-1">Membership</p>
                <h2 id="membership-title" className="font-display text-xl font-semibold text-foreground">
                  Request membership
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{church.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            {sent ? (
              <div className="mt-6 rounded-xl border border-success/25 bg-success/5 p-5">
                <CheckCircle2 className="size-6 text-success" aria-hidden="true" />
                <p className="mt-2 font-display text-lg font-semibold text-foreground">Request recorded</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  This demonstration saved your request locally. In production the parish office
                  receives it and confirms membership - the app never grants membership by itself.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-4 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                <div>
                  <label htmlFor="m-name" className="mb-1 block text-xs font-medium text-foreground">
                    Full name
                  </label>
                  <input
                    id="m-name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="h-10 w-full rounded-lg border border-input px-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                    placeholder="e.g. John Kamau"
                    autoComplete="name"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="m-phone" className="mb-1 block text-xs font-medium text-foreground">
                      Phone
                    </label>
                    <input
                      id="m-phone"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="h-10 w-full rounded-lg border border-input px-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                      placeholder="+254 7…"
                      inputMode="tel"
                      autoComplete="tel"
                    />
                  </div>
                  <div>
                    <label htmlFor="m-email" className="mb-1 block text-xs font-medium text-foreground">
                      Email
                    </label>
                    <input
                      id="m-email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="h-10 w-full rounded-lg border border-input px-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                      placeholder="you@example.com"
                      inputMode="email"
                      autoComplete="email"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="m-note" className="mb-1 block text-xs font-medium text-foreground">
                    Anything the parish should know? (optional)
                  </label>
                  <textarea
                    id="m-note"
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                    rows={3}
                    className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                    placeholder="e.g. I have recently moved to the parish"
                  />
                </div>
                {error ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {error}
                  </p>
                ) : null}
                <p className="text-[0.7rem] leading-relaxed text-muted-foreground">
                  Submitting this form does not make you a member. It records a request for the
                  parish to review.
                </p>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-royal-deep"
                >
                  Submit request
                </button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
