"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import api from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      // The server answers the same way whether or not the email has an account,
      // so this page never reveals who is registered.
      await api.post("/api/auth/forgot-password", { email });
    } catch {
      // Same message on failure, for the same reason.
    } finally {
      setLoading(false);
      setSent(true);
    }
  };

  return (
    <div>
      <p className="eyebrow mb-2">Account help</p>
      <h1 className="font-display text-[2rem] font-semibold leading-tight text-foreground">Reset your password</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Enter the email address you signed up with and we will send you a link to choose a new password.
      </p>

      {sent ? (
        <div role="status" className="mt-6 rounded-xl border border-success/25 bg-success/5 p-5">
          <p className="flex items-center gap-2 font-medium text-foreground">
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" /> Check your inbox
          </p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            If an account exists for {email}, a reset link is on its way. It can take a few minutes, so check your
            spam folder too.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {error ? (
            <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-foreground">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-lg border border-input bg-card pl-10 pr-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-royal px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-royal-deep disabled:opacity-60"
          >
            {loading ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-royal hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to sign in
        </Link>
      </p>
    </div>
  );
}
