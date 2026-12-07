"use client";

import Link from "next/link";
import { ArrowRight, Layers, Users } from "lucide-react";
import { DemoTag, PageHeader, Pill } from "@/components/pcea/kit";
import { MINISTRIES } from "@/lib/pcea/data";

export default function MinistriesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Ministries & fellowships"
        title="One Church, many fellowships"
        description="PCMF, the Women's Guild, Youth and the other PCEA organisations each keep their own identity, calendar and membership — while remaining unmistakably part of the Church."
      >
        <div className="flex flex-wrap items-center gap-2">
          <DemoTag label="Sample ministry content" />
          <Pill tone="royal">
            <Layers className="size-3" aria-hidden="true" /> Reusable ministry module
          </Pill>
        </div>
      </PageHeader>

      <div className="pcea-container py-8">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MINISTRIES.map((m) => (
            <li key={m.id}>
              <Link
                href={`/ministries/${m.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:shadow-[0_22px_45px_-30px_rgba(11,23,51,0.55)]"
              >
                <div
                  className="relative h-32 overflow-hidden p-5"
                  style={{
                    background: `linear-gradient(140deg, ${m.colour} 0%, ${m.colourDeep} 100%)`,
                  }}
                >
                  <span
                    className="absolute inset-0 opacity-20"
                    aria-hidden="true"
                    style={{
                      backgroundImage:
                        m.coverPattern === "rays"
                          ? "repeating-linear-gradient(115deg, rgba(255,255,255,0.5) 0 1px, transparent 1px 18px)"
                          : m.coverPattern === "weave"
                            ? "repeating-linear-gradient(45deg, rgba(255,255,255,0.4) 0 1px, transparent 1px 14px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.25) 0 1px, transparent 1px 14px)"
                            : "radial-gradient(circle at 30% 120%, rgba(255,255,255,0.35), transparent 60%)",
                    }}
                  />
                  <div className="relative flex h-full flex-col justify-between">
                    <span
                      className="w-fit rounded-md px-2 py-1 text-[0.6rem] font-bold uppercase tracking-[0.1em]"
                      style={{ backgroundColor: "rgba(255,255,255,0.16)", color: m.onColour }}
                    >
                      {m.shortName}
                    </span>
                    <p className="font-display text-[1.05rem] font-semibold leading-tight text-white">
                      {m.name}
                    </p>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-sm leading-relaxed text-muted-foreground">{m.tagline}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users className="size-3.5" aria-hidden="true" /> {m.members}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{m.meeting}</p>
                  <span
                    className="mt-auto flex items-center gap-1 pt-4 text-sm font-medium"
                    style={{ color: m.colour }}
                  >
                    Enter fellowship <ArrowRight className="size-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <div className="surface-ivory mt-8 p-6">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Built once, configured per organisation
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Each fellowship is a configuration of the same ministry module: brand colour, logo,
            cover, description, membership rules, leadership roles, events, announcements, media
            and contact details. Governance is not assumed to be identical — reporting and
            appointment rules are configured per organisation and remain subject to church
            approval.
          </p>
        </div>
      </div>
    </>
  );
}
