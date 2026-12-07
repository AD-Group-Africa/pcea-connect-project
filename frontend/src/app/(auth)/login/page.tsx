"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, Smartphone } from "lucide-react";
import { notifyAuthChanged } from "@/lib/pcea/session";
import { applyPendingChurch } from "@/lib/pcea/pending-church";
import api from "@/lib/api";
import { DEMO_MODE } from "@/lib/pcea/demo-mode";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [backendDown, setBackendDown] = useState(false);
  const router = useRouter();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBackendDown(false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Enter your password (at least 6 characters).");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/api/auth/login", { email, password });
      const data = res.data?.data;
      if (data?.accessToken) {
        localStorage.setItem("token", data.accessToken);
        localStorage.setItem(
          "user",
          JSON.stringify({ id: data.userId, name: data.fullName || email.split("@")[0] })
        );
        // A church chosen while registering becomes the home church on first sign-in.
        await applyPendingChurch(email);
        notifyAuthChanged();
        // Return to the page that asked for sign-in; only same-site paths are accepted.
        const next = new URLSearchParams(window.location.search).get("next") ?? "";
        router.push(next.startsWith("/") && !next.startsWith("//") ? next : "/");
      } else {
        setError("Sign-in failed. Please try again.");
      }
    } catch (err) {
      const response = (err as { response?: { data?: { message?: string } } })?.response;
      if (!response) {
        setBackendDown(true);
        setError("The PCEA identity service is not reachable right now.");
      } else {
        setError(response.data?.message || "Invalid email or password.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="eyebrow mb-2">Welcome back</p>
      <h1 className="font-display text-[2rem] font-semibold leading-tight text-foreground">
        Sign in to PCEA
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Use the email and password linked to your church account.
      </p>

      {error ? (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          <p className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
          {backendDown && DEMO_MODE ? (
            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4"
            >
              Continue in demonstration mode <ArrowRight className="size-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-lg border border-input bg-card pl-10 pr-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-xs font-medium text-foreground">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs font-medium text-royal hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              className="h-11 w-full rounded-lg border border-input bg-card pl-10 pr-10 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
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

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-royal px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-royal-deep disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">or</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      {/* Side by side from small screens up, to keep the page short. */}
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled
          aria-label="Continue with Google (prepared, not enabled yet)"
          title="Google sign-in is configured-ready; credentials are not enabled in this release."
          className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-sm font-medium text-foreground opacity-70"
        >
          <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.8z" />
            <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2a7 7 0 0 1-6.6-4.8H1.4v3.1A12 12 0 0 0 12 24z" />
            <path fill="#FBBC05" d="M5.4 14.5a7.2 7.2 0 0 1 0-4.6V6.8H1.4a12 12 0 0 0 0 10.8l4-3.1z" />
            <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.8l4 3.1A7 7 0 0 1 12 4.8z" />
          </svg>
          Google
          <span className="rounded-full border border-gold/40 bg-gold-soft px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-[0.06em] text-gold-ink">
            Prepared
          </span>
        </button>

        <button
          type="button"
          disabled
          aria-label="Continue with phone OTP (prepared, not enabled yet)"
          title="Phone OTP is configured-ready; SMS credentials are not enabled in this release."
          className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-sm font-medium text-foreground opacity-70"
        >
          <Smartphone className="size-4 text-muted-foreground" aria-hidden="true" />
          Phone OTP
          <span className="rounded-full border border-gold/40 bg-gold-soft px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-[0.06em] text-gold-ink">
            Prepared
          </span>
        </button>
      </div>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        New to PCEA?{" "}
        <Link href="/register" className="font-semibold text-royal hover:underline">
          Create an account
        </Link>
      </p>

      {DEMO_MODE ? (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-border bg-ivory-deep px-3.5 py-2.5">
        <p className="text-xs text-muted-foreground">Just looking? Try it with sample data, no account needed.</p>
        <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-royal hover:underline">
          Open the demonstration <ArrowRight className="size-3" aria-hidden="true" />
        </Link>
      </div>
      ) : null}
    </div>
  );
}
