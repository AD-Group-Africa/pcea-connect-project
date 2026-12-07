"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileText,
  HandCoins,
  Info,
  Lock,
  Smartphone,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DemoTag, IntegrationState, PageHeader, Pill } from "@/components/pcea/kit";
import {
  CHURCHES,
  GIVING_CATEGORIES,
  GIVING_METHODS,
  formatDate,
  formatKes,
} from "@/lib/pcea/data";
import { useChurches } from "@/lib/pcea/directory";
import { usePceaSession, type GivingRecord } from "@/lib/pcea/session";
import api, { apiErrorMessage } from "@/lib/api";
import { useEscapeToClose } from "@/lib/pcea/use-escape";

const PRESETS = [500, 1000, 2500, 5000, 10000];

/** Local reference for a demonstration gift; the server issues the real one. */
function demoReference(category: string): string {
  return `DEMO-${category.toUpperCase().slice(0, 4)}-${Date.now().toString().slice(-8)}`;
}

/** Maps a UI category to the backend ContributionType enum. */
const CONTRIBUTION_TYPES: Record<string, string> = {
  tithe: "TITHE",
  offering: "OFFERING",
  development: "PROJECT",
  donation: "DONATION",
  appeal: "DONATION",
};

function statusPill(status: GivingRecord["status"]) {
  if (status === "confirmed") return <Pill tone="success">Completed (simulation)</Pill>;
  if (status === "failed") return <Pill tone="flame">Simulation failed</Pill>;
  return <Pill tone="gold">Simulation pending</Pill>;
}

export default function GivingPage() {
  const { homeChurch, giving, addGiving, realData, member } = usePceaSession();
  const { data: churches, loading: churchesLoading } = useChurches();
  const [amount, setAmount] = useState("1000");
  const [category, setCategory] = useState(GIVING_CATEGORIES[0].id);
  const [churchSlug, setChurchSlug] = useState(homeChurch.slug);
  const [method, setMethod] = useState("mpesa");
  const [phone, setPhone] = useState("");
  const [appealCode, setAppealCode] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<GivingRecord | null>(null);
  useEscapeToClose(receipt !== null, () => setReceipt(null));
  const [lastRecord, setLastRecord] = useState<GivingRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // The server credits giving to the member's own congregation, whatever the form
  // says, so real mode offers that church only.
  const churchList = realData ? churches.filter((c) => c.name === member.homeChurch) : CHURCHES;
  const defaultChurch = realData
    ? churchList.find((c) => c.name === member.homeChurch) ?? churchList[0]
    : CHURCHES[0];
  const selectedChurch = churchList.find((c) => c.slug === churchSlug) ?? defaultChurch;
  const selectedCategory = GIVING_CATEGORIES.find((c) => c.id === category)!;
  const selectedMethod = GIVING_METHODS.find((m) => m.id === method)!;
  const numericAmount = Number(amount);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!Number.isFinite(numericAmount) || numericAmount < 10) {
      next.amount = "Enter an amount of at least KES 10.";
    }
    if (numericAmount > 1_000_000) {
      next.amount = "For amounts above KES 1,000,000 please contact the parish finance office.";
    }
    if (method === "mpesa" && !/^(?:\+?254|0)7\d{8}$/.test(phone.replace(/\s/g, ""))) {
      next.phone = "Enter a valid Safaricom number, e.g. 0712 345 678.";
    }
    if (category === "appeal" && appealCode.trim().length < 3) {
      next.appeal = "Enter the approved appeal reference given by the parish.";
    }
    if (!selectedChurch) {
      next.church = "Join a church in Explore before giving.";
    }
    if (method === "card") {
      next.method = "Card acquiring is not enabled. Choose M-Pesa or envelope giving.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);

    let reference = demoReference(category);
    let status: GivingRecord["status"] = "pending";

    try {
      // A signed-in session submits to the backend simulation adapter, which records the
      // contribution and returns the explicit simulation outcome. No M-Pesa request is made
      // while PAYMENT_MODE=SIMULATION.
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null;
      if (token) {
        const res = await api.post("/api/giving/contribute", {
          type: CONTRIBUTION_TYPES[category] ?? "DONATION",
          amount: numericAmount,
          method: method === "mpesa" ? "MPESA" : "CASH",
          phoneNumber: method === "mpesa" ? phone.replace(/\s/g, "") : "",
          description: `${selectedCategory.label}, ${selectedChurch?.name ?? ""}`,
          simulatedOutcome: "SUCCESS",
        });
        const data = res.data?.data;
        if (data?.transactionRef) reference = data.transactionRef;
        if (data?.status === "COMPLETED") status = "confirmed";
        else if (data?.status === "FAILED") status = "failed";
      }
    } catch (err) {
      setSubmitting(false);
      setErrors({ submit: apiErrorMessage(err, "The giving service could not record this request. Please try again.") });
      return;
    }

    const record = addGiving({
      reference,
      amount: numericAmount,
      categoryLabel: selectedCategory.label,
      churchName: selectedChurch?.name ?? "",
      methodLabel: selectedMethod.label,
      status,
    });

    setSubmitting(false);
    setLastRecord(record);
    if (status === "confirmed") {
      toast.info("Simulation complete — no money moved and no M-Pesa request was sent.");
    } else if (status === "failed") {
      toast.error("Simulation returned a failed outcome. Nothing was charged.");
    } else {
      toast.info("Simulation recorded as pending. No money has moved in this demonstration.");
    }
  };

  const downloadReceipt = (record: GivingRecord) => {
    const text = [
      "PCEA — DEMONSTRATION RECEIPT",
      "==============================================",
      "This is NOT a valid financial receipt.",
      "No payment was processed and no funds were transferred.",
      "",
      `Receipt no.: ${record.receiptNo ?? "Not issued (unconfirmed)"}`,
      `Reference:   ${record.reference}`,
      `Date:        ${new Date(record.createdAt).toLocaleString("en-GB")}`,
      `Church:      ${record.churchName}`,
      `Category:    ${record.categoryLabel}`,
      `Method:      ${record.methodLabel}`,
      `Amount:      ${formatKes(record.amount)}`,
      `Status:      ${record.status}`,
      "",
      "A receipt is issued only after the payment provider or parish finance",
      "office confirms settlement.",
    ].join("\n");

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `PCEA-demo-${record.reference}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        eyebrow="Giving"
        title="Give with confidence"
        description="Tithes, offerings and approved appeals for your parish. Every request receives a reference; settlement is confirmed by the payment provider and reconciled by the finance office — never assumed by the app."
      >
        <div className="flex flex-wrap items-center gap-2">
          {!realData ? <DemoTag label="Demonstration payments" /> : null}
          <Pill tone="gold">
            <Lock className="size-3" aria-hidden="true" /> No settlement in this environment
          </Pill>
        </div>
      </PageHeader>

      <div className="pcea-container grid gap-8 py-8 lg:grid-cols-[1.35fr_1fr]">
        {/* ── Form ───────────────────────────────────────────────── */}
        <form onSubmit={submit} className="space-y-6" noValidate>
          <section className="surface p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-foreground">Amount</h2>
              <span className="text-xs text-muted-foreground">Kenyan Shillings</span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(String(p))}
                  aria-pressed={amount === String(p)}
                  className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                    amount === String(p)
                      ? "border-royal bg-royal text-white"
                      : "border-border bg-card text-foreground hover:border-royal/40"
                  }`}
                >
                  {formatKes(p)}
                </button>
              ))}
            </div>

            <div className="mt-4">
              <label htmlFor="amount" className="mb-1 block text-xs font-medium text-foreground">
                Custom amount
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                  KES
                </span>
                <input
                  id="amount"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                  aria-invalid={Boolean(errors.amount)}
                  className="h-11 w-full rounded-lg border border-input bg-card pl-12 pr-3 text-base font-semibold text-foreground focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                />
              </div>
              {errors.amount ? (
                <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="size-3.5" /> {errors.amount}
                </p>
              ) : null}
            </div>
          </section>

          <section className="surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-foreground">Giving details</h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="category" className="mb-1 block text-xs font-medium text-foreground">
                  Category
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                >
                  {GIVING_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[0.7rem] text-muted-foreground">
                  {selectedCategory.description}
                </p>
              </div>

              <div>
                <label htmlFor="church" className="mb-1 block text-xs font-medium text-foreground">
                  Church
                </label>
                <select
                  id="church"
                  value={selectedChurch?.slug ?? ""}
                  disabled={churchesLoading || churchList.length === 0}
                  onChange={(e) => setChurchSlug(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                >
                  {churchList.length === 0 ? (
                    <option value="">{churchesLoading ? "Loading..." : "No home church yet"}</option>
                  ) : null}
                  {churchList.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {selectedChurch && (selectedChurch.parish || selectedChurch.town) ? (
                  <p className="mt-1 text-[0.7rem] text-muted-foreground">
                    {[selectedChurch.parish, selectedChurch.town].filter(Boolean).join(", ")}
                  </p>
                ) : null}
                {realData && !churchesLoading && churchList.length === 0 ? (
                  <p className="mt-1 text-[0.7rem] text-muted-foreground">
                    Giving goes to your home church.{" "}
                    <Link href="/explore" className="font-medium text-royal hover:underline">
                      Find and join your church
                    </Link>{" "}
                    first.
                  </p>
                ) : null}
                {errors.church ? (
                  <p role="alert" className="mt-1 text-xs font-medium text-destructive">
                    {errors.church}
                  </p>
                ) : null}
              </div>
            </div>

            {category === "appeal" ? (
              <div className="mt-4">
                <label htmlFor="appeal" className="mb-1 block text-xs font-medium text-foreground">
                  Approved appeal reference
                </label>
                <input
                  id="appeal"
                  value={appealCode}
                  onChange={(e) => setAppealCode(e.target.value)}
                  placeholder="e.g. IKOBI-2026-11"
                  aria-invalid={Boolean(errors.appeal)}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                />
                {errors.appeal ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {errors.appeal}
                  </p>
                ) : (
                  <p className="mt-1 text-[0.7rem] text-muted-foreground">
                    Special appeals are only accepted with a reference issued by the parish.
                  </p>
                )}
              </div>
            ) : null}

            {selectedCategory.restricted ? (
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-ivory-deep p-3 text-xs leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {selectedCategory.restricted}
              </p>
            ) : null}
          </section>

          <section className="surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-foreground">Payment method</h2>
            <div className="mt-3 space-y-2">
              {GIVING_METHODS.map((m) => {
                const disabled = m.status === "unavailable";
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                      method === m.id
                        ? "border-royal bg-royal-soft/40"
                        : "border-border bg-card hover:border-royal/30"
                    } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
                  >
                    <input
                      type="radio"
                      name="method"
                      value={m.id}
                      checked={method === m.id}
                      disabled={disabled}
                      onChange={() => setMethod(m.id)}
                      className="mt-1 size-4 accent-[#1B2E8C]"
                    />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{m.label}</span>
                        {m.status === "ready" ? (
                          <Pill tone="success">Integration prepared</Pill>
                        ) : m.status === "unavailable" ? (
                          <Pill>Not enabled</Pill>
                        ) : (
                          <Pill>Manual record</Pill>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{m.hint}</span>
                      <span className="mt-1 block text-[0.7rem] leading-relaxed text-muted-foreground">
                        {m.note}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            {method === "mpesa" ? (
              <div className="mt-4">
                <label htmlFor="phone" className="mb-1 block text-xs font-medium text-foreground">
                  M-Pesa phone number
                </label>
                <div className="relative">
                  <Smartphone
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0712 345 678"
                    aria-invalid={Boolean(errors.phone)}
                    className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
                  />
                </div>
                {errors.phone ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {errors.phone}
                  </p>
                ) : null}
              </div>
            ) : null}

            {errors.method ? (
              <p role="alert" className="mt-3 text-xs font-medium text-destructive">
                {errors.method}
              </p>
            ) : null}
          </section>

          <div className="surface-ivory p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  You are giving
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-foreground">
                  {Number.isFinite(numericAmount) ? formatKes(numericAmount) : "—"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {selectedCategory.label} · {selectedChurch?.name}
                </p>
              </div>
              <HandCoins className="size-6 text-royal" aria-hidden="true" />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="mt-4 w-full rounded-lg bg-royal px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-royal-deep focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-royal/30 disabled:opacity-60"
            >
              {submitting
                ? "Recording simulation…"
                : method === "mpesa"
                  ? "Run simulation payment"
                  : "Record this giving"}
            </button>
            {errors.submit ? (
              <p role="alert" className="mt-2 flex items-start gap-1 text-xs text-destructive">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" /> {errors.submit}
              </p>
            ) : null}
            <p className="mt-2 text-center text-[0.65rem] leading-relaxed text-muted-foreground">
              Simulation mode: no M-Pesa request is sent and no money moves. A reference is created
              so the confirmation flow can be demonstrated end to end.
            </p>
          </div>
        </form>

        {/* ── Right column ───────────────────────────────────────── */}
        <aside className="space-y-5">
          {lastRecord ? (
            <div className="surface border-gold/50 p-5">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 size-5 shrink-0 text-[#8a6a08]" aria-hidden="true" />
                <div>
                  <p className="font-display text-lg font-semibold text-foreground">
                    {lastRecord.status === "confirmed"
                      ? "Simulation completed"
                      : lastRecord.status === "failed"
                        ? "Simulation failed"
                        : "Simulation pending"}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {lastRecord.status === "confirmed" ? (
                      <>
                        The demonstration recorded a successful outcome.{" "}
                        <strong>No money moved and no M-Pesa request was sent.</strong>
                      </>
                    ) : (
                      <>
                        Your request was recorded, but the payment is <strong>not confirmed</strong>.
                        In production, confirmation arrives from the payment provider callback.
                      </>
                    )}
                  </p>
                </div>
              </div>
              <dl className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Reference</dt>
                  <dd className="font-mono text-xs font-medium text-foreground">{lastRecord.reference}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd className="font-medium text-foreground">{formatKes(lastRecord.amount)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd>{statusPill(lastRecord.status)}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => setReceipt(lastRecord)}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-royal hover:underline"
              >
                View demo acknowledgement <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="surface p-5">
              <p className="font-display text-lg font-semibold text-foreground">How confirmation works</p>
              <ol className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                <li className="flex gap-2">
                  <span className="font-semibold text-royal">1.</span> You submit a giving request.
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-royal">2.</span> The provider confirms
                  settlement through a signed callback.
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-royal">3.</span> The finance office reconciles
                  and issues a receipt.
                </li>
              </ol>
              <p className="mt-3 text-[0.7rem] leading-relaxed text-muted-foreground">
                {realData
                  ? "A request is never displayed as successful before step 2. Until M-Pesa is switched on, requests go through the payment simulation and stop at step 1."
                  : "A request is never displayed as successful before step 2. This demonstration stops at step 1."}
              </p>
            </div>
          )}

          <div className="surface p-5">
            <p className="eyebrow mb-2">Integration readiness</p>
            <ul className="space-y-2.5">
              <li>
                <IntegrationState status="prepared">Safaricom Daraja (STK Push)</IntegrationState>
              </li>
              <li>
                <IntegrationState status="prepared">Signed callback + reconciliation</IntegrationState>
              </li>
              <li>
                <IntegrationState status="unavailable">Card acquiring</IntegrationState>
              </li>
            </ul>
            <p className="mt-3 border-t border-border pt-3 text-[0.7rem] leading-relaxed text-muted-foreground">
              Production requires an approved Daraja shortcode, passkey and consumer credentials
              configured server-side. They are never exposed to the browser.
            </p>
          </div>

          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <p className="font-display text-lg font-semibold text-foreground">Recent giving</p>
              <Pill>{giving.length}</Pill>
            </div>
            <ul className="mt-3 divide-y divide-border">
              {giving.slice(0, 4).map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{g.categoryLabel}</p>
                    <p className="text-[0.7rem] text-muted-foreground">
                      {formatDate(g.createdAt.slice(0, 10))} · {g.methodLabel}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-foreground">{formatKes(g.amount)}</p>
                    <p className="text-[0.65rem] text-muted-foreground">
                      {g.status === "pending" ? "Pending" : g.status === "confirmed" ? "Confirmed" : "Failed"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-3 rounded-lg bg-ivory-deep p-3">
              <p className="flex items-start gap-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                <FileText className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {realData
                  ? "Your recent requests. Full history and official receipts live in Profile."
                  : "Demonstration records only. Full history and official receipts live in Profile."}
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* ── Receipt dialog ─────────────────────────────────────── */}
      {receipt ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-title"
            className="w-full max-w-md rounded-2xl bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow mb-1">Acknowledgement</p>
                <h2 id="receipt-title" className="font-display text-xl font-semibold text-foreground">
                  {receipt.status === "confirmed" ? "Receipt" : "Pending acknowledgement"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                aria-label="Close"
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-dashed border-border p-4">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Reference</dt>
                  <dd className="font-mono text-xs font-medium text-foreground">{receipt.reference}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Church</dt>
                  <dd className="text-right font-medium text-foreground">{receipt.churchName}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Category</dt>
                  <dd className="font-medium text-foreground">{receipt.categoryLabel}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Method</dt>
                  <dd className="font-medium text-foreground">{receipt.methodLabel}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd className="font-semibold text-foreground">{formatKes(receipt.amount)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd>{statusPill(receipt.status)}</dd>
                </div>
              </dl>
            </div>

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              This document is a demonstration acknowledgement, not a financial receipt. No funds
              were transferred.
            </p>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => downloadReceipt(receipt)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-soft"
              >
                <Download className="size-4" aria-hidden="true" /> Download
              </button>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
