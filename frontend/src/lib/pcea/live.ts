/**
 * Live data for a signed-in member.
 *
 * When a valid backend token is present, the member screens read the real
 * account from the API instead of the sample data in ./data.ts. Each request
 * is independent: if one endpoint fails, that part of the screen falls back
 * to an empty state and the rest still loads.
 */
import api from "@/lib/api";
import type { Announcement, ChurchEvent, MemberProfile, PceaRole } from "./data";
import type { GivingRecord } from "./session";

export interface LiveNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
  href: string;
}

export interface LiveData {
  member: MemberProfile;
  role: PceaRole;
  offices: string[];
  giving: GivingRecord[];
  announcements: Announcement[];
  events: ChurchEvent[];
  notifications: LiveNotification[];
  credential: { value: string; qrCode: string } | null;
}

type Json = Record<string, unknown>;

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await api.get(path);
    return (res.data?.data ?? null) as T | null;
  } catch {
    return null;
  }
}

/** Highest office first, so the header shows the most relevant role. */
const ROLE_PRIORITY: [string, PceaRole][] = [
  ["SUPER_ADMIN", "CHURCH_ADMIN"],
  ["CHURCH_ADMIN", "CHURCH_ADMIN"],
  ["CONGREGATION_ADMIN", "CHURCH_ADMIN"],
  ["REVEREND", "MINISTER"],
  ["PASTOR", "MINISTER"],
  ["MINISTER", "MINISTER"],
  ["FINANCE_OFFICER", "FINANCE_OFFICER"],
  ["TREASURER", "FINANCE_OFFICER"],
  ["ELDER", "ELDER"],
  ["DEACON", "DEACON"],
  ["MINISTRY_LEADER", "MINISTRY_LEADER"],
  ["MEMBER", "MEMBER"],
];

export function primaryRole(offices: string[]): PceaRole {
  const set = new Set(offices.map((o) => o.replace(/^ROLE_/, "").toUpperCase()));
  for (const [office, role] of ROLE_PRIORITY) if (set.has(office)) return role;
  return "VISITOR";
}

const TYPE_LABEL: Record<string, string> = {
  TITHE: "Tithes",
  OFFERING: "Offerings",
  DONATION: "Donation",
  PROJECT: "Development",
  PLEDGE: "Pledge",
};

function title(s: string) {
  return s
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function to12h(iso: string): string {
  const t = iso.split("T")[1];
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m ?? 0).padStart(2, "0")} ${suffix}`;
}

function relative(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "Yesterday" : `${days}d ago`;
}

export async function loadLiveData(userId: string, fallbackName: string): Promise<LiveData> {
  const [card, resp, ministries, contributions, announcements, events, inbox] = await Promise.all([
    get<Json>("/api/membership-card"),
    get<{ offices: string[] }>("/api/auth/me/responsibilities"),
    get<Json[]>("/api/ministries/me"),
    get<Json[]>(`/api/giving/contributions/${userId}`),
    get<Json[]>("/api/communication/announcements"),
    get<Json[]>("/api/events?mine=true"),
    get<Json[]>("/api/notifications/me/inbox"),
  ]);

  const offices = resp?.offices ?? [];
  const congregation = String(card?.congregationName ?? "");
  const groups = (ministries ?? []).map((m) => ({
    name: String(m.name ?? m.ministryName ?? "Ministry"),
    role: title(String(m.position ?? m.role ?? "MEMBER")),
    status: "verified" as const,
  }));

  const member: MemberProfile = {
    fullName: String(card?.fullName ?? fallbackName ?? "Member"),
    memberNumber: `PCEA-${userId.replace(/-/g, "").slice(0, 8).toUpperCase()}`,
    accountStatus: "demo-session",
    membershipStatus: congregation ? "verified" : "pending",
    homeChurch: congregation || "No home church yet",
    parish: congregation,
    fellowshipGroups: groups,
    ministries: groups.map((g) => g.name),
    email: String(card?.email ?? ""),
    phone: String(card?.phone ?? ""),
    joined: String(card?.memberSince ?? ""),
  };

  const giving: GivingRecord[] = (contributions ?? []).map((c) => {
    const status = String(c.status ?? "");
    return {
      id: String(c.id),
      reference: String(c.transactionRef ?? c.id),
      amount: Number(c.amount ?? 0),
      categoryLabel: TYPE_LABEL[String(c.type)] ?? title(String(c.type ?? "Giving")),
      churchName: congregation,
      methodLabel: String(c.method) === "MPESA" ? "M-Pesa" : title(String(c.method ?? "")),
      status: status === "COMPLETED" ? "confirmed" : status === "FAILED" ? "failed" : "pending",
      createdAt: String(c.createdAt ?? new Date().toISOString()),
      demonstration: Boolean(c.simulated),
    };
  });

  return {
    member,
    role: primaryRole(offices),
    offices,
    giving,
    announcements: (announcements ?? []).map((a) => ({
      id: String(a.id),
      title: String(a.title ?? ""),
      body: String(a.content ?? ""),
      date: String(a.publishedAt ?? "").slice(0, 10),
      tag: title(String(a.type ?? "Notice")),
      priority: String(a.type) === "URGENT" ? "important" : "normal",
    })),
    events: (events ?? [])
      .filter((e) => String(e.status ?? "PUBLISHED") === "PUBLISHED")
      .map((e) => ({
        id: String(e.id),
        title: String(e.title ?? ""),
        date: String(e.startTime ?? "").slice(0, 10),
        time: to12h(String(e.startTime ?? "")),
        venue: String(e.location ?? ""),
        category: title(String(e.type ?? "Event")),
        description: String(e.description ?? ""),
        status: "verified" as const,
      }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    notifications: (inbox ?? []).map((n) => ({
      id: String(n.id),
      title: String(n.title ?? ""),
      body: String(n.body ?? ""),
      time: relative(String(n.createdAt ?? "")),
      unread: !n.isRead,
      href: "/notifications",
    })),
    credential: card?.credential
      ? { value: String(card.credential), qrCode: String(card.qrCode ?? "") }
      : null,
  };
}
