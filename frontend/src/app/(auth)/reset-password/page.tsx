"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import api from "@/lib/api";

const FIELD =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15";

function ResetPasswordForm() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const token = useSearchParams().get("token") || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/api/auth/reset-password", { token, newPassword });
      router.push("/login");
    } catch (err) {
      const hasResponse = Boolean((err as { response?: unknown })?.response);
      setError(
        hasResponse
          ? "This reset link is invalid or has expired. Please request a new one."
          : "The PCEA identity service is not reachable right now. Please try again shortly."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p className="eyebrow mb-2">Account help</p>
      <h1 className="font-display text-[2rem] font-semibold leading-tight text-foreground">Choose a new password</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Use at least 8 characters. You will sign in with it from now on.
      </p>

      {!token || error ? (
        <p role="alert" className="mt-5 rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-sm text-destructive">
          {error || (
            <>
              This link is missing its reset code. Open the link from your email again, or{" "}
              <Link href="/forgot-password" className="font-semibold underline underline-offset-4">
                request a new one
              </Link>
              .
            </>
          )}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="newPassword" className="mb-1.5 block text-xs font-medium text-foreground">
            New password
          </label>
          <div className="relative">
            <input
              id="newPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={`${FIELD} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="confirmPassword" className="mb-1.5 block text-xs font-medium text-foreground">
            Confirm new password
          </label>
          <input
            id="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={FIELD}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !token}
          className="w-full rounded-lg bg-royal px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-royal-deep disabled:opacity-60"
        >
          {loading ? "Saving…" : "Save new password"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-royal hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to sign in
        </Link>
      </p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p className="py-24 text-center text-sm text-muted-foreground">Loading…</p>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
