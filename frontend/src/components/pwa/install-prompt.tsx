"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";

/** Chrome and Edge fire this when the app can be installed. Not in the DOM types yet. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "pcea.installDismissed";
const QUIET_DAYS = 30;

function isInstalled() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function recentlyDismissed() {
  const at = Number(localStorage.getItem(DISMISSED_KEY) || 0);
  return Date.now() - at < QUIET_DAYS * 24 * 60 * 60 * 1000;
}

/** iPhone and iPad Safari: no install event, members add it from the Share menu. */
function isIosSafari() {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
}

/**
 * A small card offering to install PCEA Connect on the phone or computer.
 * Shown only when the browser can install it, never inside the installed app,
 * and not again for 30 days after "Not now".
 */
export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    if (isInstalled() || recentlyDismissed()) return;

    const onPrompt = (event: Event) => {
      event.preventDefault(); // show our own card instead of the browser's bar
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setIosHint(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const timer = isIosSafari() ? window.setTimeout(() => setIosHint(true), 4000) : undefined;
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.clearTimeout(timer);
    };
  }, []);

  if (!installEvent && !iosHint) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    setInstallEvent(null);
    setIosHint(false);
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === "dismissed") localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    setInstallEvent(null);
  };

  return (
    <div
      role="region"
      aria-label="Install PCEA Connect"
      className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-2xl border border-border bg-card p-4 shadow-[0_24px_60px_-20px_rgba(11,23,51,0.45)] md:inset-x-auto md:bottom-6 md:right-6 md:w-[24rem]"
    >
      <div className="flex items-start gap-3">
        <Image src="/pcea-app-icon.png" alt="" width={48} height={48} className="shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground">Install PCEA Connect</p>
          {installEvent ? (
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              Add it to your home screen. It opens like an app and pages you have visited work without a connection.
            </p>
          ) : (
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              Tap <Share className="inline size-4 -translate-y-px" aria-label="Share" /> in Safari, then choose{" "}
              <strong className="font-semibold text-foreground">Add to Home Screen</strong>.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close"
          className="-mr-1 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={dismiss}
          className="rounded-lg px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Not now
        </button>
        {installEvent ? (
          <button
            type="button"
            onClick={install}
            className="rounded-lg bg-royal px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-royal-deep"
          >
            Install
          </button>
        ) : null}
      </div>
    </div>
  );
}
