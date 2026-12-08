"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js (offline support and faster repeat visits) in production
 * builds only, so local development always shows fresh code.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Not fatal: the app works the same without it, only not offline.
    });
  }, []);
  return null;
}
