"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/pcea/app-shell";

/**
 * Signed-in feature pages (Bible, Services, Events, Communion, Sunday
 * School, administration). They share the one PCEA app shell: the same
 * header, tabs, "All sections" menu and footer as the rest of the app,
 * and still require a backend session token.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.replace("/login");
      return;
    }
    setAllowed(true);
  }, [router]);

  return (
    <AppShell>
      {allowed ? <div className="pcea-container py-6 sm:py-8">{children}</div> : null}
    </AppShell>
  );
}
