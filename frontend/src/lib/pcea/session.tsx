"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ANNOUNCEMENTS,
  CHURCHES,
  EVENTS,
  MEMBER,
  NOTIFICATIONS,
  type Announcement,
  type Church,
  type ChurchEvent,
  type MemberProfile,
  type PceaRole,
} from "./data";
import api from "@/lib/api";
import { DEMO_MODE } from "./demo-mode";
import { loadLiveData, type LiveData, type LiveNotification } from "./live";

/**
 * Demonstration session.
 *
 * PCEA's production identity model lives on the Kotlin backend: a JWT carries
 * the account, verified church membership and administrative roles, and the
 * server enforces every permission. That backend is not required to review
 * this interface, so the app runs a clearly-labelled DEMONSTRATION session:
 *
 *   • the identity is sample data, never a real member;
 *   • the role switcher is local presentation state only — it grants no
 *     authority the server would honour and is disabled when a real JWT is
 *     present;
 *   • nothing here is a production privilege-escalation path, because no
 *     server request is authorised from it.
 */

export interface GivingRecord {
  id: string;
  reference: string;
  amount: number;
  categoryLabel: string;
  churchName: string;
  methodLabel: string;
  /** Never "confirmed" unless a provider/bank reconciliation supplied it. */
  status: "pending" | "confirmed" | "failed";
  createdAt: string;
  demonstration: boolean;
  receiptNo?: string;
}

const STORAGE_KEY = "pcea.demo.session.v1";
const AUTH_EVENT = "pcea:auth-changed";

/** Call after storing or removing the login token so the session reloads. */
export function notifyAuthChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_EVENT));
}

/** A stored JWT only counts while it is still valid. */
function readValidToken(): string | null {
  try {
    const token = localStorage.getItem("token");
    if (!token) return null;
    const payload = JSON.parse(atob(token.split(".")[1] ?? "")) as { exp?: number };
    if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) return null;
    return token;
  } catch {
    return null;
  }
}

interface Persisted {
  role: PceaRole;
  homeChurchSlug: string;
  giving: GivingRecord[];
  readNotifications: string[];
  membershipRequests: { church: string; date: string }[];
}

interface SessionValue {
  ready: boolean;
  /** True when a real backend JWT is present. Demo mode is then disabled. */
  authenticated: boolean;
  /** True once the signed-in member's real data has loaded from the API. */
  live: boolean;
  /**
   * True when screens must read the API instead of the built-in sample content:
   * always in production builds (NEXT_PUBLIC_DEMO_MODE=false), and for any
   * signed-in member in demo builds.
   */
  realData: boolean;
  /** Raw office codes from the server (MEMBER, ELDER, SUPER_ADMIN...). Empty in demo mode. */
  offices: string[];
  announcements: Announcement[];
  events: ChurchEvent[];
  notifications: LiveNotification[];
  credential: LiveData["credential"];
  member: MemberProfile;
  role: PceaRole;
  setRole: (role: PceaRole) => void;
  homeChurch: Church;
  setHomeChurch: (slug: string) => void;
  giving: GivingRecord[];
  addGiving: (record: Omit<GivingRecord, "id" | "createdAt" | "demonstration">) => GivingRecord;
  readNotifications: string[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (ids: string[]) => void;
  membershipRequests: { church: string; date: string }[];
  requestMembership: (churchName: string) => void;
  resetDemo: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

/** Placeholder while a production session has no signed-in member (or is still loading). */
const EMPTY_MEMBER: MemberProfile = {
  fullName: "",
  memberNumber: "",
  accountStatus: "demo-session",
  membershipStatus: "pending",
  homeChurch: "",
  parish: "",
  fellowshipGroups: [],
  ministries: [],
  email: "",
  phone: "",
  joined: "",
};

const seedGiving: GivingRecord[] = [
  {
    id: "seed-1",
    reference: "DEMO-TITHE-1026",
    amount: 5000,
    categoryLabel: "Tithes",
    churchName: "PCEA St. Andrew's Church",
    methodLabel: "M-Pesa",
    status: "confirmed",
    createdAt: "2026-10-04T09:12:00.000Z",
    demonstration: true,
    receiptNo: "RCPT-DEMO-0001",
  },
  {
    id: "seed-2",
    reference: "DEMO-OFFER-1026",
    amount: 1000,
    categoryLabel: "Offerings",
    churchName: "PCEA St. Andrew's Church",
    methodLabel: "M-Pesa",
    status: "confirmed",
    createdAt: "2026-10-18T07:45:00.000Z",
    demonstration: true,
    receiptNo: "RCPT-DEMO-0002",
  },
];

const initial: Persisted = {
  role: "MEMBER",
  homeChurchSlug: "st-andrews-nairobi",
  giving: seedGiving,
  readNotifications: [],
  membershipRequests: [],
};

export function PceaSessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Persisted>(initial);
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [liveData, setLiveData] = useState<LiveData | null>(null);

  const syncAuth = useCallback(() => {
    const token = readValidToken();
    setAuthenticated(Boolean(token));
    if (!token) {
      setLiveData(null);
      return;
    }
    let sub = "";
    let name = "";
    try {
      sub = (JSON.parse(atob(token.split(".")[1] ?? "")) as { sub?: string }).sub ?? "";
      name = (JSON.parse(localStorage.getItem("user") ?? "{}") as { name?: string }).name ?? "";
    } catch {
      /* malformed token or cached user */
    }
    if (sub) loadLiveData(sub, name).then(setLiveData).catch(() => setLiveData(null));
  }, []);

  useEffect(() => {
    window.addEventListener(AUTH_EVENT, syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener(AUTH_EVENT, syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, [syncAuth]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Persisted>;
        setState({
          role: parsed.role ?? initial.role,
          homeChurchSlug: parsed.homeChurchSlug ?? initial.homeChurchSlug,
          giving: Array.isArray(parsed.giving) ? parsed.giving : initial.giving,
          readNotifications: Array.isArray(parsed.readNotifications)
            ? parsed.readNotifications
            : [],
          membershipRequests: Array.isArray(parsed.membershipRequests)
            ? parsed.membershipRequests
            : [],
        });
      }
      // Only a currently-valid token counts as a real session. An expired token
      // left in storage must not lock the demonstration role switcher.
      syncAuth();
    } catch {
      /* first run, storage blocked, or malformed state — use demo defaults */
    }
    setReady(true);
  }, [syncAuth]);

  const persist = useCallback((next: Persisted) => {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage may be unavailable (private mode); state still works in-memory */
    }
  }, []);

  const setRole = useCallback(
    (role: PceaRole) => {
      if (authenticated) return; // real roles come from the server JWT
      persist({ ...state, role });
    },
    [authenticated, persist, state]
  );

  const setHomeChurch = useCallback(
    (slug: string) => {
      if (!CHURCHES.some((c) => c.slug === slug)) return;
      persist({ ...state, homeChurchSlug: slug });
    },
    [persist, state]
  );

  const addGiving = useCallback<SessionValue["addGiving"]>(
    (record) => {
      const created: GivingRecord = {
        ...record,
        id: `give-${Date.now()}`,
        createdAt: new Date().toISOString(),
        demonstration: !liveData,
      };
      if (liveData) {
        // Signed in: the server already recorded it; show it at the top of the real history.
        setLiveData({ ...liveData, giving: [created, ...liveData.giving] });
      } else {
        persist({ ...state, giving: [created, ...state.giving] });
      }
      return created;
    },
    [liveData, persist, state]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      if (liveData) {
        api.post(`/api/notifications/me/${id}/read`).catch(() => {});
        setLiveData({
          ...liveData,
          notifications: liveData.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)),
        });
        return;
      }
      if (state.readNotifications.includes(id)) return;
      persist({ ...state, readNotifications: [...state.readNotifications, id] });
    },
    [liveData, persist, state]
  );

  const markAllNotificationsRead = useCallback(
    (ids: string[]) => {
      if (liveData) {
        api.post("/api/notifications/me/read-all").catch(() => {});
        setLiveData({ ...liveData, notifications: liveData.notifications.map((n) => ({ ...n, unread: false })) });
        return;
      }
      persist({
        ...state,
        readNotifications: Array.from(new Set([...state.readNotifications, ...ids])),
      });
    },
    [persist, state]
  );

  const requestMembership = useCallback(
    (churchName: string) => {
      if (state.membershipRequests.some((r) => r.church === churchName)) return;
      persist({
        ...state,
        membershipRequests: [
          { church: churchName, date: new Date().toISOString() },
          ...state.membershipRequests,
        ],
      });
    },
    [persist, state]
  );

  const resetDemo = useCallback(() => {
    persist(initial);
  }, [persist]);

  const value = useMemo<SessionValue>(() => {
    const homeChurch =
      CHURCHES.find((c) => c.slug === state.homeChurchSlug) ?? CHURCHES[0];
    const live = Boolean(authenticated && liveData);
    return {
      ready,
      authenticated,
      live,
      realData: authenticated || !DEMO_MODE,
      offices: liveData?.offices ?? [],
      // Outside demo mode nothing falls back to sample content.
      announcements: live ? liveData!.announcements : DEMO_MODE ? ANNOUNCEMENTS : [],
      events: live ? liveData!.events : DEMO_MODE ? EVENTS : [],
      notifications: live ? liveData!.notifications : DEMO_MODE ? NOTIFICATIONS : [],
      credential: liveData?.credential ?? null,
      member: live ? liveData!.member : DEMO_MODE ? MEMBER : EMPTY_MEMBER,
      role: live ? liveData!.role : authenticated ? "MEMBER" : state.role,
      setRole,
      homeChurch,
      setHomeChurch,
      giving: live ? liveData!.giving : DEMO_MODE ? state.giving : [],
      addGiving,
      readNotifications: state.readNotifications,
      markNotificationRead,
      markAllNotificationsRead,
      membershipRequests: state.membershipRequests,
      requestMembership,
      resetDemo,
    };
  }, [
    authenticated,
    liveData,
    ready,
    state,
    setRole,
    setHomeChurch,
    addGiving,
    markNotificationRead,
    markAllNotificationsRead,
    requestMembership,
    resetDemo,
  ]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function usePceaSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("usePceaSession must be used inside <PceaSessionProvider>");
  }
  return ctx;
}
