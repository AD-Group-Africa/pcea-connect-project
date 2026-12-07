"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { ArrowLeft, BookOpen, Clock, Play, User } from "lucide-react";
import { PceaCrest } from "@/components/brand/pcea-crest";
import { DemoTag, IntegrationState, Pill } from "@/components/pcea/kit";
import { SERMONS, formatDate, sermonBySlug } from "@/lib/pcea/data";

const STREAM_URL = process.env.NEXT_PUBLIC_STREAM_URL ?? "";

export default function SermonPage() {
  const params = useParams<{ slug: string }>();
  const sermon = sermonBySlug(String(params.slug));
  if (!sermon) notFound();

  const related = SERMONS.filter((s) => s.slug !== sermon.slug).slice(0, 3);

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
          <div
            className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-2xl px-6 text-center"
            style={{ background: `linear-gradient(145deg, ${sermon.accent} 0%, #0B1733 100%)` }}
          >
            <PceaCrest className="absolute right-4 top-4 h-20 w-auto opacity-20" />
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-white/95 text-royal">
              <Play className="ml-1 size-6" fill="currentColor" aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-lg font-semibold text-white">
              Recording not attached
            </p>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/60">
              This is a demonstration sermon record. Playback activates when the parish attaches
              an authorised recording.
            </p>
            <p className="mt-3 text-[0.6rem] text-white/40">
              {STREAM_URL ? "Provider configured — recording ID still required" : "Provider not configured"}
            </p>
          </div>

          <div className="mt-4">
            <IntegrationState status={STREAM_URL ? "prepared" : "prepared"}>
              {STREAM_URL
                ? "Streaming provider configured; this recording has no media reference"
                : "No media provider configured — set NEXT_PUBLIC_STREAM_URL"}
            </IntegrationState>
          </div>

          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="royal">{sermon.series}</Pill>
              <DemoTag label="Sample sermon" />
            </div>
            <h1 className="mt-3 font-display text-[1.9rem] font-semibold leading-[1.1] text-foreground sm:text-[2.4rem]">
              {sermon.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <User className="size-4" aria-hidden="true" /> {sermon.speaker} · {sermon.role}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="size-4" aria-hidden="true" /> {sermon.duration}
              </span>
              <span className="flex items-center gap-1.5">
                <BookOpen className="size-4" aria-hidden="true" /> {sermon.scripture}
              </span>
            </div>

            <p className="mt-5 max-w-2xl text-[0.95rem] leading-relaxed text-muted-foreground">
              {sermon.summary}
            </p>

            <div className="surface mt-6 p-5">
              <p className="eyebrow mb-2">Sermon notes</p>
              <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                <li>• God&apos;s presence accompanies the congregation through difficulty, not around it.</li>
                <li>• The flame is a sign of guidance and purification, not spectacle.</li>
                <li>• Faithfulness is measured in daily obedience and shared responsibility.</li>
              </ul>
              <p className="mt-3 text-[0.65rem] text-muted-foreground">
                Demonstration outline — not a transcript of a delivered sermon.
              </p>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="surface p-5">
            <p className="eyebrow mb-2">Recorded</p>
            <p className="text-sm font-medium text-foreground">{formatDate(sermon.date)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{sermon.duration} · Video</p>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Sermon recordings are published by the parish media team. Where a recording is not
              available, the page states so rather than showing an empty player.
            </p>
          </div>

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
                        {s.scripture} · {s.duration}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
