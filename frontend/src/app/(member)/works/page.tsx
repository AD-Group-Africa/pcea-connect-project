"use client";

import { ArrowRight, Briefcase, CheckCircle2, FileText, Lock, Sparkles, UserRound } from "lucide-react";
import { PceaMark } from "@/components/brand/pcea-mark";
import { DemoTag, IntegrationState, Pill, SectionHeading } from "@/components/pcea/kit";
import { WORKS_PREVIEW } from "@/lib/pcea/data";

const WORKS_DEMO_URL = process.env.NEXT_PUBLIC_WORKS_URL;

const ICONS = {
  briefcase: Briefcase,
  sparkles: Sparkles,
  user: UserRound,
  file: FileText,
} as const;

export default function WorksPage() {
  return (
    <>
      <div className="royal-panel relative overflow-hidden">
        <PceaMark variant="symbol" className="pointer-events-none absolute -right-10 -top-6 h-[18rem] w-auto opacity-[0.1]" />
        <div className="pcea-container relative py-10 sm:py-14">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#E8B71B]/40 bg-[#E8B71B]/10 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-[#F3D682]">
              V1.0 demonstration live
            </span>
            <span className="text-xs text-white/60">Separate application · same institution</span>
          </div>
          <h1 className="mt-4 max-w-3xl font-display text-[2rem] font-semibold leading-[1.08] text-white sm:text-[2.9rem]">
            PCEA Works
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-[0.95rem]">
            The employment, skills and economic empowerment extension of PCEA. The V1.0
            demonstration already connects job seekers, professionals and employers through
            verified opportunities, applications, messaging and notifications.
          </p>
          <p className="mt-4 max-w-2xl text-xs leading-relaxed text-white/45">
            PCEA Works runs on its own account system in this demonstration. Shared member
            identity, AI-assisted CV preparation and parish-linked employer scopes follow the
            integration boundary documented below.
          </p>
          {WORKS_DEMO_URL && (
            <a
              href={WORKS_DEMO_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-royal transition hover:bg-white/90"
            >
              Open the PCEA Works demonstration
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      <div className="pcea-container py-9">
        <SectionHeading
          eyebrow="What is coming"
          title="Built for livelihoods, not just listings"
          description="Each Works capability will reuse the PCEA account, verified membership and organisational scope - so trust already exists before a member applies."
        />

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKS_PREVIEW.map((w) => {
            const Icon = ICONS[w.icon as keyof typeof ICONS] ?? Briefcase;
            return (
              <li key={w.title} className="surface p-5">
                <span className="flex size-10 items-center justify-center rounded-lg bg-royal-soft text-royal">
                  <Icon className="size-[1.15rem]" aria-hidden="true" />
                </span>
                <p className="mt-3 font-display text-base font-semibold text-foreground">{w.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{w.description}</p>
                <Pill className="mt-3" tone="gold">Planned</Pill>
              </li>
            );
          })}
        </ul>

        <div className="mt-9 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <section className="surface p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-foreground">Integration boundary</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Works is architected as a separate capability that consumes PCEA identity and
              profile, rather than a second product with its own accounts.
            </p>
            <ul className="mt-4 space-y-3">
              {[
                {
                  title: "Shared identity",
                  body: "The same account, session and verification state. No second login.",
                },
                {
                  title: "Shared account navigation",
                  body: "Works appears inside the member experience, not as a disconnected app.",
                },
                {
                  title: "Profile integration",
                  body: "A professional profile extends the member profile; membership data is never republished.",
                },
                {
                  title: "Permissions",
                  body: "Employer and recruiter access is scoped separately from church roles. Parish data stays with the parish.",
                },
                {
                  title: "API boundary",
                  body: "A versioned service boundary keeps employment data out of the church record schema.",
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-medium text-foreground">{item.title}</span>
                    <span className="block text-sm leading-relaxed text-muted-foreground">
                      {item.body}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <aside className="space-y-4">
            <div className="surface p-5">
              <h2 className="font-display text-lg font-semibold text-foreground">Readiness</h2>
              <ul className="mt-3 space-y-2.5">
                <li>
                  <IntegrationState status="ready">Separate accounts and opportunities</IntegrationState>
                </li>
                <li>
                  <IntegrationState status="unavailable">Shared PCEA identity</IntegrationState>
                </li>
                <li>
                  <IntegrationState status="unavailable">Works API boundary</IntegrationState>
                </li>
                <li>
                  <IntegrationState status="unavailable">AI CV generation</IntegrationState>
                </li>
              </ul>
              <p className="mt-3 flex items-start gap-2 border-t border-border pt-3 text-[0.7rem] leading-relaxed text-muted-foreground">
                <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                AI features will call an authorised server-side provider. No model key is ever
                shipped to the browser.
              </p>
            </div>

            <div className="surface-ivory p-5">
              <h2 className="font-display text-lg font-semibold text-foreground">Demonstration</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                The Works demonstration uses its own demo accounts and records nothing in the
                church database.
              </p>
              {WORKS_DEMO_URL ? (
                <a
                  href={WORKS_DEMO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-royal underline-offset-2 hover:underline"
                >
                  Visit the Works demo <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">
                  Set <code className="rounded bg-black/5 px-1">NEXT_PUBLIC_WORKS_URL</code> to show
                  the direct link.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-dashed border-border p-4">
              <DemoTag label="Preview only" />
              <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                Nothing on this page creates a job, an application or an AI-generated document.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
