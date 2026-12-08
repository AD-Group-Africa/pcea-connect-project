"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Nfc,
  QrCode,
  RotateCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { PceaMark } from "@/components/brand/pcea-mark";
import { DemoTag, IntegrationState, Pill } from "@/components/pcea/kit";
import { usePceaSession } from "@/lib/pcea/session";
import { useHomeChurch } from "@/lib/pcea/directory";

/**
 * The QR payload is an opaque verification reference: no phone number, national
 * ID, date of birth or giving data. A steward resolves it against the parish
 * record with their own authorised credentials.
 */
const CARD_TOKEN = "PCEA-CARD-V1:DEMO-004821:7F3A9C1D";

export default function SmartCardPage() {
  const { member, role, live, credential } = usePceaSession();
  const home = useHomeChurch();
  const homeChurch = {
    name: home?.name || "No home church yet",
    parish: home?.parish ?? "",
    presbytery: home?.presbytery ?? "",
  };
  const affiliations = live
    ? [...member.ministries, homeChurch.parish].filter(Boolean)
    : ["Women's Guild", "Christian Education", homeChurch.parish];
  const [demoQr, setQr] = useState<string | null>(null);
  // Signed in: show the server-signed membership credential (verifiable by stewards).
  const qr = live ? credential?.qrCode || null : demoQr;
  const reference = live ? credential?.value || "Not issued yet" : CARD_TOKEN;
  const [flipped, setFlipped] = useState(false);
  const [checkIns, setCheckIns] = useState<{ id: string; label: string; time: string }[]>([]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(CARD_TOKEN, {
      margin: 1,
      width: 320,
      errorCorrectionLevel: "M",
      color: { dark: "#0B1733", light: "#FFFFFF" },
    })
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        if (!cancelled) setQr(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const checkIn = () => {
    const now = new Date();
    setCheckIns((prev) => [
      {
        id: `ci-${now.getTime()}`,
        label: "Sunday Main Service",
        time: now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
    toast.success(live
      ? "Check-in noted on this device. Parish attendance records are not connected yet."
      : "Check-in recorded locally (demonstration, not sent to a parish system).");
  };

  return (
    <div className="pcea-container py-8 sm:py-10">
      <Link
        href="/profile"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-royal"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to profile
      </Link>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">Membership identity</p>
          <h1 className="font-display text-[1.9rem] font-semibold leading-tight text-foreground sm:text-[2.4rem]">
            PCEA Smart Card
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Your digital membership identity - one card for worship, fellowship, events and
            authorised parish services.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {live ? <Pill tone="success">Signed credential</Pill> : <DemoTag label="Demo card" />}
          <Pill tone="gold">
            <Nfc className="size-3" aria-hidden="true" /> NFC reserved
          </Pill>
        </div>
      </div>

      <div className="mt-7 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        {/* ── Card ─────────────────────────────────────────────── */}
        <div>
          <div className="[perspective:1400px]">
            <div
              className="relative h-[19.5rem] w-full transition-transform duration-500 sm:h-[19rem]"
              style={{
                transformStyle: "preserve-3d",
                transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
              }}
            >
              {/* Front */}
              <div
                className="absolute inset-0 overflow-hidden rounded-2xl p-6 text-white shadow-[0_28px_60px_-30px_rgba(11,23,51,0.8)]"
                style={{
                  backfaceVisibility: "hidden",
                  background:
                    "radial-gradient(120% 140% at 85% 0%, #2C43A8 0%, #1B2E8C 38%, #14236E 66%, #0B1733 100%)",
                }}
              >
                <div className="absolute inset-0 opacity-[0.16] paper-texture" aria-hidden="true" />
                <PceaMark variant="symbol" className="pointer-events-none absolute -bottom-24 -left-20 h-40 w-auto opacity-[0.07]" />

                <div className="relative flex h-full flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <PceaMark variant="symbol" className="h-10 w-auto" />
                      <div>
                        <p className="font-display text-lg font-semibold leading-none">PCEA</p>
                        <p className="mt-1 text-[0.5rem] font-semibold uppercase tracking-[0.18em] text-white/60">
                          Presbyterian Church of East Africa
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-[#E8B71B]/40 bg-[#E8B71B]/10 px-2.5 py-1 text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-[#F3D682]">
                      Member
                    </span>
                  </div>

                  <div>
                    <p className="text-[0.55rem] font-semibold uppercase tracking-[0.18em] text-white/45">
                      Member name
                    </p>
                    <p className="mt-1 font-display text-[1.45rem] font-semibold leading-tight">
                      {member.fullName}
                    </p>
                    <p className="mt-1 text-xs text-white/60">
                      {[homeChurch.name, homeChurch.parish].filter(Boolean).join(" · ")}
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-[0.55rem] font-semibold uppercase tracking-[0.18em] text-white/45">
                        Member number
                      </p>
                      <p className="mt-1 font-mono text-sm tracking-wide">{member.memberNumber}</p>
                      <p className="mt-3 text-[0.55rem] font-semibold uppercase tracking-[0.18em] text-white/45">
                        Issued
                      </p>
                      <p className="text-xs text-white/70">{live ? "PCEA Connect digital card" : "2026 · Demonstration issue"}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFlipped(true)}
                      className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[0.65rem] font-medium text-white/80 hover:bg-white/20"
                    >
                      <RotateCw className="size-3" aria-hidden="true" /> Verify face
                    </button>
                  </div>
                </div>
              </div>

              {/* Back */}
              <div
                className="force-light absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl bg-white p-6 shadow-[0_28px_60px_-30px_rgba(11,23,51,0.8)]"
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  border: "1px solid #e6e0d2",
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[0.55rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Membership verification
                    </p>
                    <p className="mt-1 font-display text-lg font-semibold leading-tight text-foreground">
                      {member.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[member.memberNumber, homeChurch.parish].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-2">
                      <Pill tone="success">Verified member</Pill>
                    </div>
                  </div>
                  <div className="shrink-0 rounded-lg border border-border bg-white p-1.5">
                    {qr ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={qr} alt="Membership verification QR code" width={104} height={104} />
                    ) : (
                      <div className="flex size-[104px] items-center justify-center text-muted-foreground">
                        <QrCode className="size-8" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="rounded-lg bg-ivory-deep px-3 py-2">
                    <p className="text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Verification reference
                    </p>
                    <p className="mt-0.5 break-all font-mono text-[0.65rem] text-foreground">{reference}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <p className="text-[0.6rem] leading-relaxed text-muted-foreground">
                      Contains no phone number, ID number or financial data.
                    </p>
                    <button
                      type="button"
                      onClick={() => setFlipped(false)}
                      className="shrink-0 rounded-full border border-border px-2.5 py-1 text-[0.6rem] font-medium text-foreground hover:bg-muted"
                    >
                      Front
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={checkIn}
              className="inline-flex items-center gap-2 rounded-lg bg-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-royal-deep"
            >
              <CheckCircle2 className="size-4" aria-hidden="true" /> Simulate event check-in
            </button>
            <button
              type="button"
              onClick={() => {
                setFlipped((v) => !v);
                toast.info("This is the face a steward scans for verification.");
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:border-royal/40 hover:text-royal"
            >
              <QrCode className="size-4" aria-hidden="true" /> Show verification face
            </button>
          </div>

          {checkIns.length > 0 ? (
            <div className="surface mt-4 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Session check-ins (local only)
              </p>
              <ul className="mt-2 space-y-1.5">
                {checkIns.map((c) => (
                  <li key={c.id} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{c.label}</span>
                    <span className="text-muted-foreground">{c.time}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[0.65rem] text-muted-foreground">
                {live
                  ? "Attendance is kept on this device only until parish attendance records are connected."
                  : "Attendance is not sent to a parish system in this demonstration."}
              </p>
            </div>
          ) : null}
        </div>

        {/* ── Readiness ────────────────────────────────────────── */}
        <div className="space-y-5">
          <section className="surface p-5">
            <h2 className="font-display text-lg font-semibold text-foreground">Card readiness</h2>
            <ul className="mt-3 space-y-2.5">
              <li>
                <IntegrationState status="ready">Digital membership card</IntegrationState>
              </li>
              <li>
                <IntegrationState status="ready">QR verification reference</IntegrationState>
              </li>
              <li>
                <IntegrationState status="prepared">Event check-in records</IntegrationState>
              </li>
              <li>
                <IntegrationState status="prepared">NFC identifier (reserved, hardware not tested)</IntegrationState>
              </li>
              <li>
                <IntegrationState status="prepared">Authorised service access</IntegrationState>
              </li>
            </ul>
            <p className="mt-3 border-t border-border pt-3 text-[0.65rem] leading-relaxed text-muted-foreground">
              NFC support requires a physical card programme and verified readers. This build
              reserves the identifier field only; no NFC hardware integration has been tested.
            </p>
          </section>

          <section className="surface p-5">
            <h2 className="font-display text-lg font-semibold text-foreground">Affiliations</h2>
            <ul className="mt-3 space-y-2">
              {affiliations.length === 0 ? (
                <li className="text-sm text-muted-foreground">No ministries or parish on record yet.</li>
              ) : null}
              {affiliations.map((a) => (
                <li key={a} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                  <span className="text-sm text-foreground">{a}</span>
                  {!live ? <DemoTag label="Sample" /> : null}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.65rem] leading-relaxed text-muted-foreground">
              {live
                ? "Taken from your ministries and your home parish."
                : "Affiliations shown are demonstration values. Production affiliations come from the parish record via the membership service."}
            </p>
          </section>

          <section className="royal-panel rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-[#E8B71B]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-white">What the card unlocks</h2>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-white/75">
              <li>• Membership verification at parish events</li>
              <li>• Service attendance and communion preparation</li>
              <li>• Fellowship membership confirmation</li>
              <li>• Authorised access to parish services</li>
            </ul>
            <p className="mt-3 flex items-start gap-2 border-t border-white/15 pt-3 text-[0.65rem] leading-relaxed text-white/50">
              <Sparkles className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              Stewards see only what their role permits; a scanned code never exposes personal
              contact or financial records.
            </p>
          </section>

          <section className="surface p-5">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-royal" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-foreground">Current role</h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Viewing as <span className="font-medium text-foreground">{role.replace(/_/g, " ").toLowerCase()}</span>.
              Card privileges follow the signed-in member, not the device.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
