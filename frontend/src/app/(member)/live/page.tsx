"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarClock, Play, Radio, Video } from "lucide-react";
import { toast } from "sonner";
import { PceaMark } from "@/components/brand/pcea-mark";
import { DemoTag, IntegrationState, Pill, SectionHeading } from "@/components/pcea/kit";
import { formatDate } from "@/lib/pcea/data";
import { to12h, toEmbedUrl, useServices } from "@/lib/pcea/directory";
import { usePceaSession } from "@/lib/pcea/session";

const STREAM_URL = process.env.NEXT_PUBLIC_STREAM_URL ?? "";
const STREAM_PROVIDER = process.env.NEXT_PUBLIC_STREAM_PROVIDER ?? "youtube";

const UPCOMING = [
  {
    id: "bc-1",
    title: "Sunday Main Service",
    date: "2026-11-08",
    time: "9:00 AM",
    note: "Holy Communion",
  },
  {
    id: "bc-2",
    title: "Mid-week Bible Study",
    date: "2026-11-11",
    time: "6:00 PM",
    note: "Book of James",
  },
  {
    id: "bc-3",
    title: "Women's Guild Covenant Service",
    date: "2026-11-21",
    time: "10:00 AM",
    note: "Guild",
  },
];

export default function LivePage() {
  const { homeChurch, realData, member } = usePceaSession();
  const [playing, setPlaying] = useState(false);
  const { data: services, loading } = useServices();
  const sermons = services.sermons;

  // Real mode: the broadcast that is live now, else the next scheduled one.
  const liveNow = services.broadcasts.find((b) => b.status === "LIVE");
  const nextUp = services.broadcasts
    .filter((b) => b.status === "SCHEDULED")
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const streamUrl = realData ? (liveNow ? toEmbedUrl(liveNow.embedUrl) : "") : STREAM_URL;
  const churchLabel = realData ? (member.parish ? member.homeChurch : "") : homeChurch.name;
  const upcoming = realData
    ? nextUp.map((b) => ({
        id: b.id,
        title: b.title,
        date: b.scheduledAt.slice(0, 10),
        time: to12h(b.scheduledAt),
        note: [b.preacher, b.language].filter(Boolean).join(" · "),
      }))
    : UPCOMING;
  const nextLabel = realData
    ? nextUp[0]
      ? `${nextUp[0].title} · ${formatDate(nextUp[0].scheduledAt.slice(0, 10))}, ${to12h(nextUp[0].scheduledAt)}`
      : "Nothing scheduled yet"
    : "Sunday Main Service · 9:00 AM";

  return (
    <>
      <div className="royal-panel">
        <div className="pcea-container py-9 sm:py-12">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-white">
              <span className="live-dot size-1.5 rounded-full bg-[#FF5A4E]" aria-hidden="true" />
              Live & recorded
            </span>
            {churchLabel ? <span className="text-xs text-white/60">{churchLabel}</span> : null}
          </div>
          <h1 className="mt-4 max-w-3xl font-display text-[2rem] font-semibold leading-[1.08] text-white sm:text-[2.8rem]">
            Worship with the Church, wherever you are.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-[0.95rem]">
            Sunday services, mid-week teaching and the sermon library - one place to watch,
            listen and catch up.
          </p>
        </div>
      </div>

      <div className="pcea-container py-8 sm:py-10">
        {/* ── Featured broadcast ─────────────────────────────────── */}
        <section className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="overflow-hidden rounded-2xl border border-border bg-navy">
              <div className="relative aspect-video w-full">
                {streamUrl && playing ? (
                  <iframe
                    src={streamUrl}
                    title="PCEA live stream"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full"
                  />
                ) : (
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
                    style={{
                      background:
                        "radial-gradient(90% 120% at 50% 0%, #243BA0 0%, #14236E 45%, #0B1733 100%)",
                    }}
                  >
                    <PceaMark variant="symbol" className="absolute right-4 top-4 h-16 w-auto opacity-20" />
                    {realData ? (
                      liveNow ? (
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-white">
                          <span className="live-dot size-1.5 rounded-full bg-[#FF5A4E]" aria-hidden="true" /> Live now
                        </span>
                      ) : null
                    ) : (
                      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-white/55">
                        {STREAM_PROVIDER === "youtube" ? "YouTube" : "Stream"} integration ·{" "}
                        {STREAM_URL ? "ready" : "not configured"}
                      </p>
                    )}
                    <p className="mt-3 max-w-md font-display text-xl font-semibold text-white sm:text-2xl">
                      {realData && liveNow
                        ? [liveNow.title, liveNow.language].filter(Boolean).join(" · ")
                        : "No live broadcast is running"}
                    </p>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/60">
                      {realData
                        ? liveNow
                          ? liveNow.preacher || "Press play to join the service."
                          : nextUp[0]
                            ? `Next: ${nextLabel}. The player starts here when the church goes live.`
                            : "The player starts here when your church goes live."
                        : STREAM_URL
                          ? "A stream address is configured. Playback starts on request so the page does not autoplay audio."
                          : "The next Sunday service is scheduled for 9:00 AM. A live stream appears here when the parish starts the broadcast."}
                    </p>
                    {realData && liveNow && !streamUrl && liveNow.embedUrl ? (
                      <a
                        href={liveNow.embedUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-royal hover:bg-white/90"
                      >
                        <Play className="size-4" fill="currentColor" aria-hidden="true" /> Watch on the stream page
                      </a>
                    ) : realData && !liveNow ? null : (
                    <button
                      type="button"
                      onClick={() => {
                        if (!streamUrl) {
                          toast.info(
                            "No stream configured. Set NEXT_PUBLIC_STREAM_URL to the authorised provider embed URL."
                          );
                          return;
                        }
                        setPlaying(true);
                      }}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-royal hover:bg-white/90"
                    >
                      <Play className="size-4" fill="currentColor" aria-hidden="true" />
                      {realData ? "Play" : STREAM_URL ? "Play configured stream" : "Stream not configured"}
                    </button>
                    )}
                    {!realData ? (
                      <p className="mt-4 text-[0.65rem] text-white/40">
                        This is not a live broadcast. Demonstration state.
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-navy px-5 py-4">
                <div>
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-white/50">
                    Next broadcast
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">{nextLabel}</p>
                </div>
                {!realData ? (
                  <Link
                    href={`/explore/${homeChurch.slug}`}
                    className="text-xs font-medium text-[#E8B71B] hover:underline"
                  >
                    Service details →
                  </Link>
                ) : null}
              </div>
            </div>

            {!realData ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <IntegrationState status={STREAM_URL ? "ready" : "prepared"}>
                {STREAM_URL
                  ? "Authorised stream embed configured"
                  : "YouTube / provider embed point prepared - credentials not configured"}
              </IntegrationState>
              <DemoTag label="No live signal" />
            </div>
            ) : null}
          </div>

          <aside className="space-y-4">
            <div className="surface p-5">
              <SectionHeading eyebrow="Schedule" title="Upcoming broadcasts" className="mb-4" />
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">No broadcasts scheduled yet.</p>
              ) : null}
              <ul className="space-y-3">
                {upcoming.map((b) => (
                  <li key={b.id} className="flex gap-3">
                    <CalendarClock className="mt-0.5 size-4 shrink-0 text-royal" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">{b.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(b.date)} · {b.time}
                      </p>
                      {b.note ? <p className="text-[0.7rem] text-muted-foreground">{b.note}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
              {!realData ? (
                <p className="mt-4 border-t border-border pt-3 text-[0.65rem] leading-relaxed text-muted-foreground">
                  Sample schedule. Broadcast times are published by the parish.
                </p>
              ) : null}
            </div>

            {!realData ? (
            <div className="surface-ivory p-5">
              <div className="flex items-center gap-2">
                <Radio className="size-4 text-royal" aria-hidden="true" />
                <p className="font-display text-base font-semibold text-foreground">Broadcast providers</p>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                The player accepts an authorised YouTube or church streaming embed. Configure it
                with{" "}
                <code className="rounded bg-card px-1 py-0.5 text-[0.65rem] text-foreground">
                  NEXT_PUBLIC_STREAM_URL
                </code>{" "}
                and{" "}
                <code className="rounded bg-card px-1 py-0.5 text-[0.65rem] text-foreground">
                  NEXT_PUBLIC_STREAM_PROVIDER
                </code>
                . No credentials are bundled into the client.
              </p>
            </div>
            ) : null}
          </aside>
        </section>

        {/* ── Recorded sermons ───────────────────────────────────── */}
        <section className="mt-10">
          <SectionHeading
            eyebrow="Sermon library"
            title="Recent services"
            description="Recorded teaching from the parish. Each recording opens its own page with scripture, speaker and series."
            action={sermons.length > 0 ? { label: `${sermons.length} sermons`, href: "/live" } : undefined}
          />
          {loading ? (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <li key={i} className="h-56 animate-pulse rounded-2xl border border-border bg-muted/60" />
              ))}
            </ul>
          ) : sermons.length === 0 ? (
            <div className="surface px-6 py-10 text-center">
              <p className="font-display text-lg font-semibold text-foreground">No recordings yet</p>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
                Recorded services and sermons appear here once the media team publishes them.
              </p>
            </div>
          ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {sermons.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/live/${s.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:border-royal/30 hover:shadow-[0_20px_45px_-30px_rgba(11,23,51,0.55)]"
                >
                  <div
                    className="relative flex h-32 items-center justify-center"
                    style={{ background: `linear-gradient(145deg, ${s.accent} 0%, #0B1733 100%)` }}
                  >
                    <span className="inline-flex size-10 items-center justify-center rounded-full bg-white/95 text-royal transition-transform group-hover:scale-105">
                      <Play className="ml-0.5 size-4" fill="currentColor" aria-hidden="true" />
                    </span>
                    {s.duration ? (
                      <span className="absolute bottom-2 right-2 rounded bg-black/40 px-1.5 py-0.5 text-[0.6rem] text-white">
                        {s.duration}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-royal">
                      {[s.series, s.language].filter(Boolean).join(" · ")}
                    </p>
                    <h3 className="mt-1.5 font-display text-base font-semibold leading-snug text-foreground">
                      {s.title}
                    </h3>
                    {s.scripture ? <p className="mt-1 text-xs text-muted-foreground">{s.scripture}</p> : null}
                    <p className="mt-auto pt-3 text-[0.7rem] text-muted-foreground">
                      {[s.speaker, s.date ? formatDate(s.date) : ""].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          )}
        </section>

        <section className="mt-10">
          <SectionHeading eyebrow="Media" title="Church video library" />
          <div className="surface flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Video className="mt-0.5 size-5 shrink-0 text-royal" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Services, baptisms, dedications and church events
                </p>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  The video library is being populated. Parish media teams will publish here once
                  consent and safeguarding checks are in place.
                </p>
              </div>
            </div>
            <Pill tone="gold">Content pending</Pill>
          </div>
        </section>
      </div>
    </>
  );
}
