"use client";

import { notifyAuthChanged } from "@/lib/pcea/session";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutGrid, LogOut, Search, Settings, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { CommandPalette } from "@/components/command-palette";
import { EXPLORE_SECTIONS, leadershipItemsFor } from "@/lib/navigation";
import { usePceaSession } from "@/lib/pcea/session";
import { cn } from "@/lib/utils";

// Same default as the shared API client (src/lib/api.ts).
const apiHost = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090").replace(/\/+$/, "");

/**
 * "More": every section of the app beyond the five main tabs, grouped.
 * A bottom sheet on phones, a side panel on larger screens. Also hosts
 * quick search (⌘K / Ctrl K) and sign-out.
 */
export function MoreMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const { authenticated, offices, role } = usePceaSession();
  const leadership = leadershipItemsFor(offices, role);
  const sections = leadership.length
    ? [...EXPLORE_SECTIONS, { title: "Leadership tools", items: leadership }]
    : EXPLORE_SECTIONS;
  const [open, setOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  function signOut() {
    const token = localStorage.getItem("token");
    if (token) {
      fetch(`${apiHost}/api/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    notifyAuthChanged();
    setOpen(false);
    router.push("/login");
  }

  return (
    <>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Trigger asChild>
          <button
            type="button"
            aria-label="All sections"
            className="flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-royal/30 hover:text-royal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
          </button>
        </DialogPrimitive.Trigger>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-navy/40 backdrop-blur-[2px] data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
          <DialogPrimitive.Content
            className={cn(
              "fixed z-50 flex flex-col bg-card text-card-foreground shadow-2xl outline-none",
              // phone: bottom sheet
              "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-3xl border-t border-border pb-[env(safe-area-inset-bottom)]",
              "data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:slide-out-to-bottom",
              // tablet / desktop: side panel
              "sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[24rem] sm:rounded-none sm:rounded-l-3xl sm:border-l sm:border-t-0",
              "sm:data-open:slide-in-from-right sm:data-closed:slide-out-to-right"
            )}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between px-5 pb-3 pt-4">
              <div>
                <p className="eyebrow">Everything in PCEA</p>
                <DialogPrimitive.Title className="font-display text-xl font-semibold">
                  All sections
                </DialogPrimitive.Title>
              </div>
              <DialogPrimitive.Close
                aria-label="Close"
                className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
            <DialogPrimitive.Description className="sr-only">
              Browse every section of the app.
            </DialogPrimitive.Description>

            <div className="px-5 pb-3">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setPaletteOpen(true);
                }}
                className="flex h-11 w-full items-center gap-2.5 rounded-xl border border-input bg-background px-3.5 text-sm text-muted-foreground transition-colors hover:border-royal/30"
              >
                <Search className="size-4" aria-hidden="true" />
                Search sections
                <kbd className="ml-auto hidden rounded border border-border px-1.5 py-px text-[10px] font-medium sm:inline">
                  Ctrl K
                </kbd>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-4">
              {sections.map((section) => (
                <section key={section.title} className="mb-2">
                  <p className="eyebrow px-2 pb-1.5 pt-3">{section.title}</p>
                  <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-1 sm:gap-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active =
                        pathname === item.path ||
                        (item.matchPrefix === true && pathname.startsWith(`${item.path}/`));
                      return (
                        <li key={item.path + item.label}>
                          <Link
                            href={item.path}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
                              "border border-border sm:border-transparent",
                              active
                                ? "border-royal/30 bg-royal-soft text-royal"
                                : "text-foreground hover:bg-muted"
                            )}
                          >
                            <span
                              className={cn(
                                "flex size-8 shrink-0 items-center justify-center rounded-lg",
                                active ? "bg-royal text-white" : "bg-muted text-royal"
                              )}
                            >
                              <Icon className="size-4" aria-hidden="true" />
                            </span>
                            <span className="truncate">{item.label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>

            <div className="flex gap-2 border-t border-border px-5 py-3">
              <Link
                href="/settings"
                className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-border text-sm font-medium hover:bg-muted"
              >
                <Settings className="size-4" aria-hidden="true" />
                Settings
              </Link>
              {authenticated ? (
                <button
                  type="button"
                  onClick={signOut}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-destructive/30 text-sm font-medium text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign out
                </button>
              ) : null}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </>
  );
}
