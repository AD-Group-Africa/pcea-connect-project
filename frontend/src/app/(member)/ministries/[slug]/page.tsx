"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  HandHeart,
  Info,
  Mail,
  MapPin,
  Megaphone,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DemoTag, Pill, SectionHeading } from "@/components/pcea/kit";
import { ANNOUNCEMENTS, EVENTS, ministryBySlug } from "@/lib/pcea/data";
import { usePceaSession } from "@/lib/pcea/session";

export default function MinistryPage() {
  const params = useParams<{ slug: string }>();
  const ministry = ministryBySlug(String(params.slug));
  const { homeChurch } = usePceaSession();
  const [joined, setJoined] = useState(false);
  const [pledgeOpen, setPledgeOpen] = useState(false);
  const [pledges, setPledges] = useState<{ item: string; quantity: number }[]>([]);
  const [selectedItem, setSelectedItem] = useState("");
  const [quantity, setQuantity] = useState("1");

  if (!ministry) notFound();

  const relatedEvents = EVENTS.filter((e) => e.ministry === ministry.shortName);
  const relatedNews = ANNOUNCEMENTS.filter((a) => a.ministry === ministry.shortName);

  const submitPledge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) {
      toast.error("Choose an item to pledge.");
      return;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty < 1) {
      toast.error("Enter a quantity of at least 1.");
      return;
    }
    setPledges((prev) => [...prev, { item: selectedItem, quantity: qty }]);
    setPledgeOpen(false);
    setQuantity("1");
    setSelectedItem("");
    toast.success("Pledge recorded for this demonstration. The fellowship confirms pledges.");
  };

  return (
    <>
      {/* ── Ministry identity ──────────────────────────────────── */}
      <div
        className="relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${ministry.colour} 0%, ${ministry.colourDeep} 100%)`,
        }}
      >
        <span
          className="absolute inset-0 opacity-20"
          aria-hidden="true"
          style={{
            backgroundImage:
              ministry.coverPattern === "rays"
                ? "repeating-linear-gradient(115deg, rgba(255,255,255,0.5) 0 1px, transparent 1px 22px)"
                : ministry.coverPattern === "weave"
                  ? "repeating-linear-gradient(45deg, rgba(255,255,255,0.35) 0 1px, transparent 1px 18px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.2) 0 1px, transparent 1px 18px)"
                  : "radial-gradient(circle at 20% 130%, rgba(255,255,255,0.4), transparent 62%)",
          }}
        />
        <div className="pcea-container relative py-8 sm:py-10">
          <Link
            href="/ministries"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> All ministries
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-white/15 px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-white">
              {ministry.shortName}
            </span>
            <DemoTag
              label="Sample ministry page"
              className="border-white/25 bg-white/10 text-white/85"
            />
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-[1.8rem] font-semibold leading-[1.08] text-white sm:text-[2.6rem]">
            {ministry.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-[0.95rem]">
            {ministry.tagline}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/70">
            <span className="flex items-center gap-1.5">
              <Users className="size-3.5" aria-hidden="true" /> {ministry.members}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5" aria-hidden="true" /> {ministry.meeting}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5" aria-hidden="true" /> {homeChurch.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setJoined(true);
              toast.success(
                joined ? "Membership already recorded." : "Join request recorded (demonstration)."
              );
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-card px-4 py-2.5 text-sm font-semibold"
            style={{ color: ministry.colourDeep }}
          >
            {joined ? (
              <>
                <CheckCircle2 className="size-4" aria-hidden="true" /> Joined (awaiting confirmation)
              </>
            ) : (
              "Join this fellowship"
            )}
          </button>
        </div>
      </div>

      <div className="pcea-container grid gap-8 py-9 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-9">
          <section>
            <SectionHeading eyebrow="About" title={`Inside ${ministry.shortName}`} />
            <p className="max-w-2xl text-[0.95rem] leading-relaxed text-muted-foreground">
              {ministry.description}
            </p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {ministry.activities.map((a) => (
                <li key={a} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span
                    className="mt-1.5 size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: ministry.colour }}
                    aria-hidden="true"
                  />
                  {a}
                </li>
              ))}
            </ul>
          </section>

          {ministry.initiatives ? (
            <section
              className="overflow-hidden rounded-2xl border"
              style={{ borderColor: `${ministry.colour}33` }}
            >
              <div className="p-5 sm:p-6" style={{
                  // Tint the card with the ministry colour so it reads in both themes.
                  backgroundColor: `color-mix(in srgb, ${ministry.colour} 12%, hsl(var(--card)))`,
                }}>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="gold">Community initiative</Pill>
                  <DemoTag label="Sample pledges" />
                </div>
                <h2 className="mt-2.5 font-display text-xl font-semibold text-foreground">
                  {ministry.initiatives.name}
                  {ministry.initiatives.localName ? (
                    <span className="ml-2 font-sans text-sm font-normal text-muted-foreground">
                      “{ministry.initiatives.localName}”
                    </span>
                  ) : null}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {ministry.initiatives.description}
                </p>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{ministry.initiatives.goal}</span>
                    <span className="text-muted-foreground">{ministry.initiatives.raised}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-card">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${ministry.initiatives.progress}%`,
                        backgroundColor: ministry.colour,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-card p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Items needed
                </p>
                <ul className="mt-3 space-y-2.5">
                  {ministry.initiatives.needs.map((n) => (
                    <li key={n.item} className="text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-foreground">{n.item}</span>
                        <span className="text-xs text-muted-foreground">
                          {n.pledged} / {n.target} pledged
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(
                              100,
                              (Number(n.pledged) / Math.max(1, Number(n.target))) * 100
                            )}%`,
                            backgroundColor: ministry.colour,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>

                {pledges.length > 0 ? (
                  <div className="mt-4 rounded-lg bg-ivory-deep p-3">
                    <p className="text-xs font-semibold text-foreground">Your pledges (this session)</p>
                    <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                      {pledges.map((p, i) => (
                        <li key={`${p.item}-${i}`}>
                          {p.quantity} × {p.item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedItem(ministry.initiatives!.needs[0]?.item ?? "");
                    setPledgeOpen(true);
                  }}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: ministry.colour }}
                >
                  <HandHeart className="size-4" aria-hidden="true" /> Make a pledge
                </button>
                <p className="mt-2 text-[0.65rem] leading-relaxed text-muted-foreground">
                  Pledges are demonstration records. The fellowship confirms collection and
                  distribution; no money changes hands here.
                </p>
              </div>
            </section>
          ) : null}

          {relatedEvents.length > 0 ? (
            <section>
              <SectionHeading eyebrow="Diary" title="Upcoming in this fellowship" />
              <ul className="space-y-3">
                {relatedEvents.map((e) => (
                  <li key={e.id} className="surface flex items-start gap-4 p-4">
                    <CalendarDays
                      className="mt-0.5 size-5 shrink-0"
                      style={{ color: ministry.colour }}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-foreground">{e.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {e.date} · {e.time} · {e.venue}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {e.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4">
          <div className="surface p-5">
            <div className="flex items-center gap-2">
              <Megaphone className="size-4" style={{ color: ministry.colour }} aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-foreground">Announcements</h2>
            </div>
            {relatedNews.length > 0 ? (
              <ul className="mt-3 space-y-3">
                {relatedNews.map((a) => (
                  <li key={a.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
                    <p className="text-sm font-medium text-foreground">{a.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{a.body}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                No announcements published for this fellowship. Authorised ministry leaders post
                updates here.
              </p>
            )}
          </div>

          <div className="surface p-5">
            <h2 className="font-display text-lg font-semibold text-foreground">Leadership</h2>
            <ul className="mt-3 space-y-2">
              {ministry.leaderRoles.length > 0 ? (
                ministry.leaderRoles.map((l) => (
                  <li key={l.role} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                    <span className="text-sm text-foreground">{l.role}</span>
                    <span className="text-[0.65rem] text-muted-foreground">{l.scope}</span>
                  </li>
                ))
              ) : (
                <li className="text-sm text-muted-foreground">Configured per parish.</li>
              )}
            </ul>
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-ivory-deep p-3 text-[0.7rem] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {ministry.leadershipNotice}
            </p>
          </div>

          <div className="surface p-5">
            <h2 className="font-display text-lg font-semibold text-foreground">Contact</h2>
            <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="size-4 text-royal" aria-hidden="true" />
              <a href={`mailto:${ministry.slug}@example.pcea.or.ke`} className="break-all hover:text-royal">
                {ministry.slug}@example.pcea.or.ke
              </a>
            </p>
            <p className="mt-2 text-[0.65rem] text-muted-foreground">
              Sample contact. Production contacts are set by the ministry leader.
            </p>
          </div>
        </aside>
      </div>

      {/* ── Pledge dialog ─────────────────────────────────────── */}
      {pledgeOpen && ministry.initiatives ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="pledge-title" className="w-full max-w-md rounded-2xl bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="eyebrow mb-1">{ministry.shortName}</p>
                <h2 id="pledge-title" className="font-display text-xl font-semibold text-foreground">
                  Pledge to {ministry.initiatives.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPledgeOpen(false)}
                aria-label="Close"
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={submitPledge} className="mt-4 space-y-4">
              <div>
                <label htmlFor="pledge-item" className="mb-1 block text-xs font-medium text-foreground">
                  Item
                </label>
                <select
                  id="pledge-item"
                  value={selectedItem}
                  onChange={(e) => setSelectedItem(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {ministry.initiatives.needs.map((n) => (
                    <option key={n.item} value={n.item}>
                      {n.item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pledge-qty" className="mb-1 block text-xs font-medium text-foreground">
                  Quantity
                </label>
                <input
                  id="pledge-qty"
                  inputMode="numeric"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value.replace(/[^\d]/g, ""))}
                  className="h-10 w-full rounded-lg border border-input px-3 text-sm"
                />
              </div>
              <p className="text-[0.7rem] leading-relaxed text-muted-foreground">
                Demonstration pledge. It is stored in this browser only and is not sent to a
                fellowship.
              </p>
              <button
                type="submit"
                className="w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: ministry.colour }}
              >
                Record pledge
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
