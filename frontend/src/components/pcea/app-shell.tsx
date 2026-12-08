"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  ChevronDown,
  Compass,
  HandCoins,
  Home,
  MapPin,
  Radio,
  UserRound,
  X,
  Check,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { PceaMark } from "@/components/brand/pcea-mark";
import { MoreMenu } from "@/components/pcea/more-menu";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { ROLES } from "@/lib/pcea/data";
import { DEMO_MODE } from "@/lib/pcea/demo-mode";
import { churchHref, useHomeChurch } from "@/lib/pcea/directory";
import { usePceaSession } from "@/lib/pcea/session";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Explore", href: "/explore", icon: Compass },
  { label: "Live", href: "/live", icon: Radio },
  { label: "Giving", href: "/giving", icon: HandCoins },
  { label: "Profile", href: "/profile", icon: UserRound },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function RoleSwitcher() {
  const { role, setRole, authenticated, resetDemo } = usePceaSession();
  const [open, setOpen] = useState(false);
  const current = ROLES.find((r) => r.id === role) ?? ROLES[1];
  // Production builds have no demo roles; a signed-in member still sees their role.
  if (!DEMO_MODE && !authenticated) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Change demonstration role - currently ${current.label}`}
        disabled={authenticated}
        className={cn(
          "flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3 text-left transition-colors",
          "hover:border-royal/30 hover:bg-royal-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          authenticated && "cursor-default opacity-70"
        )}
        title={
          authenticated
            ? "Roles are issued by the server session"
            : "Demonstration role switcher - presentation only"
        }
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-navy text-white">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
        </span>
        <span className="hidden flex-col leading-none lg:flex">
          <span className="text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">
            {authenticated ? "Signed in" : "Demo role"}
          </span>
          <span className="mt-0.5 text-[0.8rem] font-semibold text-foreground">{current.label}</span>
        </span>
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="menu"
            aria-label="Demonstration roles"
            className="fixed inset-x-3 top-[4.75rem] z-50 overflow-hidden sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[21rem] rounded-2xl border border-border bg-card shadow-[0_24px_60px_-20px_rgba(11,23,51,0.35)]"
          >
            <div className="border-b border-border bg-ivory-deep/60 px-4 py-3">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-flame-red">
                Demonstration only
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Presentation state. Production permissions are issued by the PCEA server
                from the signed-in account and its organisational scope.
              </p>
            </div>
            <div className="max-h-[22rem] overflow-y-auto py-1">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={r.id === role}
                  onClick={() => {
                    setRole(r.id);
                    setOpen(false);
                  }}
                  className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-muted/60 focus-visible:bg-muted focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                      r.id === role ? "border-royal bg-royal text-white" : "border-input"
                    )}
                  >
                    {r.id === role ? <Check className="size-2.5" /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{r.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {r.scope} · {r.summary}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                resetDemo();
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 border-t border-border px-4 py-2.5 text-xs font-medium text-muted-foreground hover:bg-muted/60"
            >
              <RotateCcw className="size-3.5" /> Reset demonstration data
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const { notifications, live, readNotifications, markAllNotificationsRead } = usePceaSession();

  return (
    <div className="fixed inset-x-3 top-[4.75rem] z-50 overflow-hidden sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[22rem] rounded-2xl border border-border bg-card shadow-[0_24px_60px_-20px_rgba(11,23,51,0.35)]">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="text-sm font-semibold text-foreground">Notifications</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => markAllNotificationsRead(notifications.map((n) => n.id))}
            className="text-xs font-medium text-royal hover:underline"
          >
            Mark all read
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="rounded-full p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
      <ul className="divide-y divide-border">
        {notifications.length === 0 ? (
          <li className="px-4 py-8 text-center text-sm text-muted-foreground">
            You are all caught up.
          </li>
        ) : null}
        {notifications.slice(0, 8).map((n) => {
          const unread = n.unread && !readNotifications.includes(n.id);
          return (
            <li key={n.id}>
              <Link
                href={n.href}
                onClick={onClose}
                className="flex gap-3 px-4 py-3 hover:bg-muted/50"
              >
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    unread ? "bg-flame-red" : "bg-border"
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">{n.title}</span>
                    <span className="shrink-0 text-[0.65rem] text-muted-foreground">{n.time}</span>
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    {n.body}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {live ? (
        <Link
          href="/notifications"
          onClick={onClose}
          className="block border-t border-border px-4 py-2.5 text-center text-xs font-medium text-royal hover:bg-muted/50"
        >
          See all notifications
        </Link>
      ) : (
        <p className="border-t border-border bg-ivory-deep/50 px-4 py-2 text-[0.65rem] text-muted-foreground">
          Sample notifications for the demonstration environment.
        </p>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { readNotifications, notifications, live, member, realData } = usePceaSession();
  const home = useHomeChurch();
  const initials = member.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  const [notifOpen, setNotifOpen] = useState(false);
  const unread = useMemo(
    () => notifications.filter((n) => n.unread && !readNotifications.includes(n.id)).length,
    [notifications, readNotifications]
  );

  useEffect(() => {
    setNotifOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="pcea-container">
          <div className="flex h-[4.5rem] items-center justify-between gap-3">
            <Link
              href="/"
              aria-label="PCEA home"
              className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <PceaMark className="h-10 w-auto" priority />
              <span className="flex flex-col leading-none">
                <span className="font-display text-[1.3rem] font-semibold tracking-tight text-foreground">
                  PCEA
                </span>
                <span className="mt-1 hidden text-[0.55rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground min-[400px]:block">
                  Digital Church
                </span>
              </span>
            </Link>

            <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
              {TABS.map((tab) => {
                const active = isActive(pathname, tab.href);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "text-royal"
                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                    )}
                  >
                    {tab.label}
                    {active ? (
                      <span className="absolute inset-x-3 -bottom-[1.15rem] h-[2px] rounded-full bg-royal" />
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {home ? (
                <Link
                  href={churchHref(home)}
                  className="hidden max-w-[12rem] items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:border-royal/30 hover:text-royal lg:flex"
                >
                  <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{home.town || home.name}</span>
                </Link>
              ) : null}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
                  aria-expanded={notifOpen}
                  className="relative flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-royal/30 hover:text-royal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <Bell className="size-4" aria-hidden="true" />
                  {unread > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-flame-red text-[0.55rem] font-bold text-white">
                      {unread}
                    </span>
                  ) : null}
                </button>
                {notifOpen ? (
                  <>
                    <button
                      type="button"
                      aria-hidden="true"
                      tabIndex={-1}
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setNotifOpen(false)}
                    />
                    <NotificationsPanel onClose={() => setNotifOpen(false)} />
                  </>
                ) : null}
              </div>

              <ThemeToggle />

              <RoleSwitcher />

              <MoreMenu />

              <Link
                href="/profile"
                className="hidden size-9 items-center justify-center rounded-full bg-royal text-sm font-semibold text-white lg:flex"
                aria-label="Your profile"
              >
                {initials || "Me"}
              </Link>
            </div>
          </div>
        </div>

        {/* Demonstration strip: shown only when browsing sample data, never for a signed-in member */}
        {realData ? null : (
        <div className="border-t border-gold/25 bg-gold-soft/60">
          <div className="pcea-container flex items-center justify-between gap-3 py-1.5">
            <p className="flex items-center gap-1.5 text-[0.65rem] font-medium leading-tight text-gold-ink sm:text-[0.7rem]">
              <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Demonstration environment · sample church and member data · payments never
                settle
              </span>
            </p>
            <Link
              href="/works"
              className="hidden shrink-0 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-gold-ink hover:underline sm:block"
            >
              PCEA Works preview
            </Link>
          </div>
        </div>
        )}
      </header>

      <main id="main" className="pcea-page flex-1">
        {children}
      </main>

      <footer className="mt-10 border-t border-border bg-card">
        <div className="pcea-container py-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5">
                <PceaMark className="h-9 w-auto" />
                <div>
                  <p className="font-display text-lg font-semibold text-foreground">PCEA</p>
                  <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
                    Presbyterian Church of East Africa
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Faith · Love · Hope. A digital home for worship, fellowship and service
                across the Church.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm sm:grid-cols-3">
              <Link href="/explore" className="text-muted-foreground hover:text-royal">
                Find a church
              </Link>
              <Link href="/live" className="text-muted-foreground hover:text-royal">
                Watch live
              </Link>
              <Link href="/giving" className="text-muted-foreground hover:text-royal">
                Giving
              </Link>
              <Link href="/ministries" className="text-muted-foreground hover:text-royal">
                Ministries
              </Link>
              <Link href="/works" className="text-muted-foreground hover:text-royal">
                PCEA Works
              </Link>
              <Link href="/smart-card" className="text-muted-foreground hover:text-royal">
                Smart card
              </Link>
              <Link href="/privacy" className="text-muted-foreground hover:text-royal">
                Privacy
              </Link>
              <Link href="/terms" className="text-muted-foreground hover:text-royal">
                Terms
              </Link>
              <Link href="/support" className="text-muted-foreground hover:text-royal">
                Support
              </Link>
            </div>
          </div>
          <div className="mt-7 flex flex-col gap-2 border-t border-border pt-4 text-[0.7rem] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Presbyterian Church of East Africa. All rights reserved.</p>
            {realData ? null : <p>Demonstration build · service times and contacts require church verification.</p>}
          </div>
        </div>
      </footer>

      {/* Mobile tab bar - the same five destinations as desktop */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(pathname, tab.href);
            return (
              <li key={tab.href} className="flex-1">
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-[3.75rem] flex-col items-center justify-center gap-1 text-[0.65rem] font-medium transition-colors",
                    active ? "text-royal" : "text-muted-foreground"
                  )}
                >
                  {active ? (
                    <span className="absolute top-0 h-[2px] w-8 rounded-full bg-royal" />
                  ) : null}
                  <Icon className={cn("size-5", active && "text-royal")} aria-hidden="true" />
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <InstallPrompt />
    </div>
  );
}
