"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/pcea/app-shell";
import { usePceaSession } from "@/lib/pcea/session";

/** Pages about one person. Outside demo mode they need a signed-in member. */
const PERSONAL = ["/profile", "/smart-card", "/giving"];

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, authenticated, realData, live } = usePceaSession();
  const personal = PERSONAL.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  // realData without authenticated means a production build with nobody signed in.
  const mustSignIn = personal && ready && realData && !authenticated;

  useEffect(() => {
    if (mustSignIn) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [mustSignIn, pathname, router]);

  // While a signed-in member's data loads, personal pages wait instead of showing placeholders.
  const waiting = personal && (mustSignIn || (realData && authenticated && !live));
  return (
    <AppShell>
      {waiting ? (
        <div className="pcea-container py-10" aria-busy="true">
          <div className="h-40 animate-pulse rounded-2xl bg-muted/60" />
          <div className="mt-6 h-64 animate-pulse rounded-2xl bg-muted/60" />
        </div>
      ) : (
        children
      )}
    </AppShell>
  );
}
