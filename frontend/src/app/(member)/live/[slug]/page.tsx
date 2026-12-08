"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { ArrowLeft, BookOpen, Clock, Play, User } from "lucide-react";
import { PceaMark } from "@/components/brand/pcea-mark";
import { DemoTag, IntegrationState, Pill } from "@/components/pcea/kit";
import { formatDate } from "@/lib/pcea/data";
import { toEmbedUrl, useServices } from "@/lib/pcea/directory";
import { usePceaSession } from "@/lib/pcea/session";

const STREAM_URL = process.env.NEXT_PUBLIC_STREAM_URL ?? "";

export default function SermonPage() {
  const params = useParams<{ slug: string }>();
  const { realData } = usePceaSession();
  const { data, loading } = useServices();
  const sermon = data.sermons.find((s) => s.slug === String(params.slug));
  if (loading) {
    return (
      <div className="pcea-container py-10" aria-busy="true">
        <div className="aspect-video w-full animate-pulse rounded-2xl bg-muted/60 lg:w-2/3" />
      </div>
    );
  }
  if (!sermon) notFound();

  const related = data.sermons.filter((s) => s.slug !== sermon.slug).slice(0, 3);
  const embed = sermon.videoUrl ? toEmbedUrl(sermon.videoUrl) : "";

  return (
    <div className="pcea-container py-8 sm:py-10">
      <Link
        href="/live"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-royal"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to Live
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          {embed ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-navy">
              <iframe
                src={embed}
                title={sermon.title}
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
                className="absolute inset-0 h-full w-full"
              />
            </div>
          ) : (
          <div
            className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-2xl px-6 text-center"
            style={{ background: `linear-gradient(145deg, ${sermon.accent} 0%, #0B1733 100%)` }}
          >
            <PceaMark variant="symbol" className="absolute right-4 top-4 h-16 w-auto opacity-20" />
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-white/95 text-royal">
              <Play className="ml-1 size-6" fill="currentColor" aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-lg font-semibold text-white">
              Recording not attached
            </p>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/60">
              {realData
                ? "The media team has not attached a playable recording to this item yet."
                : "This is a demonstration sermon record. Playback activates when the parish attaches an authorised recording."}
            </p>
            {realData && sermon.videoUrl ? (
              <a
                href={sermon.videoUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-royal hover:bg-white/90"
              >
                Open the recording
              </a>
            ) : null}
            {!realData ? (
              <p className="mt-3 text-[0.6rem] text-white/40">
                {STREAM_URL ? "Provider configured, recording ID still required" : "Provider not configured"}
              </p>
            ) : null}
          </div>
          )}

          {!realData ? (
          <div className="mt-4">
            <IntegrationState status={STREAM_URL ? "prepared" : "prepared"}>
              {STREAM_URL
                ? "Streaming provider configured; this recording has no media reference"
                : "No media provider configured, set NEXT_PUBLIC_STREAM_URL"}
            </IntegrationState>
          </div>
          ) : null}

          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              {sermon.series ? <Pill tone="royal">{sermon.series}</Pill> : null}
              {sermon.language ? <Pill tone="royal">{sermon.language}</Pill> : null}
              {!realData ? <DemoTag label="Sample sermon" /> : null}
            </div>
            <h1 className="mt-3 font-display text-[1.9rem] font-semibold leading-[1.1] text-foreground sm:text-[2.4rem]">
              {sermon.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {sermon.speaker ? (
                <span className="flex items-center gap-1.5">
                  <User className="size-4" aria-hidden="true" />{" "}
                  {[sermon.speaker, sermon.role].filter(Boolean).join(" · ")}
                </span>
              ) : null}
              {sermon.duration ? (
                <span className="flex items-center gap-1.5">
                  <Clock className="size-4" aria-hidden="true" /> {sermon.duration}
                </span>
              ) : null}
              {sermon.scripture ? (
                <span className="flex items-center gap-1.5">
                  <BookOpen className="size-4" aria-hidden="true" /> {sermon.scripture}
                </span>
              ) : null}
            </div>

            <p className="mt-5 max-w-2xl text-[0.95rem] leading-relaxed text-muted-foreground">
              {sermon.summary}
            </p>

            {!realData ? (
            <div className="surface mt-6 p-5">
              <p className="eyebrow mb-2">Sermon notes</p>
              <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                <li>• God&apos;s presence accompanies the congregation through difficulty, not around it.</li>
                <li>• The flame is a sign of guidance and purification, not spectacle.</li>
                <li>• Faithfulness is measured in daily obedience and shared responsibility.</li>
              </ul>
              <p className="mt-3 text-[0.65rem] text-muted-foreground">
                Demonstration outline, not a transcript of a delivered sermon.
              </p>
            </div>
            ) : null}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="surface p-5">
            <p className="eyebrow mb-2">Recorded</p>
            <p className="text-sm font-medium text-foreground">{sermon.date ? formatDate(sermon.date) : "Date not set"}</p>
            <p className="mt-1 text-xs text-muted-foreground">{[sermon.duration, "Video"].filter(Boolean).join(" · ")}</p>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Sermon recordings are published by the parish media team. Where a recording is not
              available, the page states so rather than showing an empty player.
            </p>
          </div>

          {related.length > 0 ? (
          <div className="surface p-5">
            <p className="font-display text-lg font-semibold text-foreground">More from this library</p>
            <ul className="mt-3 space-y-3">
              {related.map((s) => (
                <li key={s.id}>
                  <Link href={`/live/${s.slug}`} className="group flex gap-3">
                    <span
                      className="mt-0.5 h-10 w-14 shrink-0 rounded-md"
                      style={{ background: `linear-gradient(135deg, ${s.accent}, #0B1733)` }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium leading-snug text-foreground group-hover:text-royal">
                        {s.title}
                      </span>
                      <span className="mt-0.5 block text-[0.7rem] text-muted-foreground">
                        {[s.scripture, s.duration].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
