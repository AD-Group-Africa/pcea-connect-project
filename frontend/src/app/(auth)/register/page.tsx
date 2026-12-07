"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import api from "@/lib/api";
import { DEMO_MODE } from "@/lib/pcea/demo-mode";
import { useChurches } from "@/lib/pcea/directory";
import { savePendingChurch } from "@/lib/pcea/pending-church";

const FIELD =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15";

export default function RegisterPage() {
  const router = useRouter();
  // The real church directory (sample churches only in demo mode).
  const { data: churches } = useChurches();
  const joinable = churches.filter((c) => c.congregationId);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    church: "",
    terms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (key: keyof typeof form, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.firstName.trim().length < 2 || form.lastName.trim().length < 2) {
      setError("Enter your first and last name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!/^(?:\+?254|0)7\d{8}$/.test(form.phone.replace(/\s/g, ""))) {
      setError("Enter a valid Kenyan mobile number, e.g. 0712 345 678.");
      return;
    }
    if (form.password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("The passwords do not match.");
      return;
    }
    if (!form.terms) {
      setError("Please accept the terms and privacy notice to continue.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/api/auth/register", {
        email: form.email,
        password: form.password,
        phone: form.phone,
        termsAccepted: form.terms,
        fullName: `${form.firstName} ${form.lastName}`.trim(),
      });
      if (res.data?.success) {
        savePendingChurch(form.email, form.church);
        setSuccess("Account created. Check your email to verify, then sign in.");
        setTimeout(() => router.push("/login"), 2200);
      } else {
        setError(res.data?.message || "Registration failed.");
      }
    } catch (err) {
      const response = (err as { response?: { data?: { message?: string } } })?.response;
      setError(
        response?.data?.message ||
          (DEMO_MODE
            ? "The identity service is not reachable. You can still explore the demonstration."
            : "The identity service is not reachable. Please try again shortly.")
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="eyebrow mb-2">Create an account</p>
      <h1 className="font-display text-[1.9rem] font-semibold leading-tight text-foreground">
        Join the PCEA community
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        An account is not the same as church membership. After registering you may request
        membership of a parish, which the parish confirms.
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {error}
        </p>
      ) : null}

      {success ? (
        <div className="mt-6 rounded-xl border border-success/25 bg-success/5 p-5">
          <CheckCircle2 className="size-6 text-success" aria-hidden="true" />
          <p className="mt-2 font-display text-lg font-semibold text-foreground">Account created</p>
          <p className="mt-1 text-sm text-muted-foreground">{success}</p>
          <Link href="/login" className="mt-3 inline-block text-sm font-semibold text-royal hover:underline">
            Go to sign in →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="firstName" className="mb-1.5 block text-xs font-medium text-foreground">
                First name
              </label>
              <input
                id="firstName"
                value={form.firstName}
                onChange={(e) => set("firstName", e.target.value)}
                autoComplete="given-name"
                className={FIELD}
              />
            </div>
            <div>
              <label htmlFor="lastName" className="mb-1.5 block text-xs font-medium text-foreground">
                Last name
              </label>
              <input
                id="lastName"
                value={form.lastName}
                onChange={(e) => set("lastName", e.target.value)}
                autoComplete="family-name"
                className={FIELD}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-foreground">
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
                className={FIELD}
              />
            </div>

            <div>
              <label htmlFor="phone" className="mb-1.5 block text-xs font-medium text-foreground">
                Mobile number
              </label>
              <input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                autoComplete="tel"
                placeholder="0712 345 678"
                className={FIELD}
              />
            </div>
          </div>

          <div>
            <label htmlFor="church" className="mb-1.5 block text-xs font-medium text-foreground">
              Church you are joining from (optional)
            </label>
            <select
              id="church"
              value={form.church}
              onChange={(e) => set("church", e.target.value)}
              className={FIELD}
            >
              <option value="">I will choose later</option>
              {joinable.map((c) => (
                <option key={c.slug} value={c.congregationId}>
                  {c.town ? `${c.name}, ${c.town}` : c.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[0.65rem] text-muted-foreground">
              Becomes your home church when you first sign in. Full membership is confirmed by the parish. You can
              also choose later from Explore.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-foreground">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  autoComplete="new-password"
                  className={`${FIELD} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="confirm" className="mb-1.5 block text-xs font-medium text-foreground">
                Confirm password
              </label>
              <input
                id="confirm"
                type="password"
                value={form.confirm}
                onChange={(e) => set("confirm", e.target.value)}
                autoComplete="new-password"
                className={FIELD}
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
            <input
              type="checkbox"
              checked={form.terms}
              onChange={(e) => set("terms", e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[#1B2E8C]"
            />
            <span>
              I accept the{" "}
              <Link href="/terms" className="font-medium text-royal hover:underline">
                terms of use
              </Link>{" "}
              and the{" "}
              <Link href="/privacy" className="font-medium text-royal hover:underline">
                privacy notice
              </Link>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-royal px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-royal-deep disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-royal hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
