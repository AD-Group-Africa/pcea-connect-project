/**
 * Real church directory, ministries and services from the API.
 *
 * Each hook returns the built-in sample content while the session is in demo
 * mode, and the API data otherwise (see `realData` in session.tsx). API data is
 * mapped onto the same shapes as the sample content so the screens keep one
 * layout. Fields the API does not have yet are left empty and the screens hide
 * them instead of inventing values.
 */
"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import {
  CHURCHES,
  MINISTRIES,
  SERMONS,
  type Church,
  type MinistryTheme,
  type Sermon,
  type ServiceTime,
} from "./data";
import { usePceaSession } from "./session";

type Json = Record<string, unknown>;

/* ---------- small cache so moving between pages does not refetch ---------- */

const TTL_MS = 60_000;
const cache = new Map<string, { at: number; value: Promise<unknown> }>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as Promise<T>;
  const value = load().catch((err) => {
    cache.delete(key);
    throw err;
  });
  cache.set(key, { at: Date.now(), value });
  return value;
}

/** Drop cached lists, for example after joining a ministry. */
export function invalidateDirectory(prefix = "") {
  for (const key of Array.from(cache.keys())) if (key.startsWith(prefix)) cache.delete(key);
}

async function getList(path: string): Promise<Json[]> {
  const res = await api.get(path);
  const data = res.data?.data;
  return Array.isArray(data) ? (data as Json[]) : [];
}

async function getListOrEmpty(path: string): Promise<Json[]> {
  try {
    return await getList(path);
  } catch {
    return [];
  }
}

const str = (v: unknown) => (v == null ? "" : String(v));

/* --------------------------------- churches -------------------------------- */

/** "Sunday 8:00 AM & 10:30 AM, Midweek Wednesday 6:00 PM" into rows. */
export function parseServiceTimes(text: string): ServiceTime[] {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return text
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .flatMap((part) => {
      const day = days.find((d) => part.toLowerCase().includes(d.toLowerCase())) ?? "";
      const times = part.match(/\d{1,2}(:\d{2})?\s*(AM|PM|am|pm)/g) ?? [];
      const label = part
        .replace(new RegExp(day, "i"), "")
        .replace(/\d{1,2}(:\d{2})?\s*(AM|PM|am|pm)/g, "")
        .replace(/[&]/g, "")
        .trim();
      const fallback = day ? `${day} service` : "Service";
      if (times.length === 0) return [{ day, time: "", label: label || part }];
      return times.map((time) => ({
        day,
        time: time.toUpperCase().replace(/\s+/, " "),
        label: label || fallback,
      }));
    });
}

function toChurch(loc: Json, congregation: Json | undefined, organisations: string[], live: Church["live"]): Church {
  const parish = (congregation?.parish ?? null) as Json | null;
  const presbytery = (parish?.presbytery ?? null) as Json | null;
  const address = str(loc.address);
  const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  return {
    id: str(loc.id),
    slug: str(loc.id),
    name: str(loc.name),
    parish: str(parish?.name),
    presbytery: str(presbytery?.name),
    town: parts.length > 1 ? parts[parts.length - 1] : "",
    county: "",
    address: parts.length > 1 ? parts.slice(0, -1).join(", ") : address,
    phone: str(loc.phone),
    email: str(loc.email),
    verification: "verified",
    serviceTimes: parseServiceTimes(str(loc.serviceTimes)),
    minister: null,
    organisations,
    live,
    coordinates: { lat: Number(loc.latitude ?? 0), lng: Number(loc.longitude ?? 0) },
    summary: "",
    accent: "#1B2E8C",
    facilities: [],
    congregationId: str(loc.congregationId),
    livestreamUrl: str(loc.livestreamUrl),
    website: str(loc.website),
  };
}

async function loadChurches(signedIn: boolean): Promise<Church[]> {
  const [locations, congregations, ministries, streams] = await Promise.all([
    getList("/api/locator"),
    // The congregation details need sign-in; visitors get the public directory only.
    signedIn ? getListOrEmpty("/api/church/congregations") : Promise.resolve([]),
    signedIn ? getListOrEmpty("/api/ministries") : Promise.resolve([]),
    signedIn ? getListOrEmpty("/api/livestream") : Promise.resolve([]),
  ]);
  const byId = new Map(congregations.map((c) => [str(c.id), c]));
  return locations
    .map((loc) => {
      const congregationId = str(loc.congregationId);
      const orgs = ministries
        .filter((m) => str(m.congregationId) === congregationId)
        .map((m) => str(m.name));
      // Only this church's own streams decide its live status.
      const own = streams.filter((s) => congregationId && str(s.congregationId) === congregationId);
      const liveNow = own.some((s) => str(s.status) === "LIVE");
      const upcoming = own.some((s) => str(s.status) === "SCHEDULED");
      const live: Church["live"] = !str(loc.livestreamUrl) && own.length === 0
        ? "offline"
        : liveNow
          ? "live"
          : upcoming
            ? "upcoming"
            : "offline";
      return toChurch(loc, byId.get(congregationId), orgs, live);
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export interface Loadable<T> {
  data: T;
  loading: boolean;
  error: boolean;
}

function useLoad<T>(key: string, enabled: boolean, sample: T, empty: T, load: () => Promise<T>): Loadable<T> {
  const [state, setState] = useState<{ key: string; data: T; error: boolean } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    cached(key, load)
      .then((data) => alive && setState({ key, data, error: false }))
      .catch(() => alive && setState({ key, data: empty, error: true }));
    return () => {
      alive = false;
    };
    // `load` and `empty` are stable for a given key.
  }, [key, enabled]);
  if (!enabled) return { data: sample, loading: false, error: false };
  if (!state || state.key !== key) return { data: empty, loading: true, error: false };
  return { data: state.data, loading: false, error: state.error };
}

/** All churches in the directory. */
export function useChurches(): Loadable<Church[]> {
  const { ready, realData, authenticated } = usePceaSession();
  const real = ready && realData;
  const result = useLoad(`churches:${authenticated}`, real, CHURCHES, [] as Church[], () =>
    loadChurches(authenticated)
  );
  return ready ? result : { data: [], loading: true, error: false };
}

/** One church by slug (sample slug in demo mode, directory id otherwise). */
export function useChurch(slug: string): Loadable<Church | undefined> {
  const { data, loading, error } = useChurches();
  return { data: data.find((c) => c.slug === slug), loading, error };
}

/* -------------------------------- ministries ------------------------------- */

/** Backend ministry type to the design theme it borrows colours from. */
const THEME_FOR_TYPE: Record<string, string> = {
  PCMF: "pcmf",
  YPCMF: "ypcmf",
  WOMANS_GUILD: "womens-guild",
  YOUTH_FELLOWSHIP: "youth",
  CHURCH_SCHOOL: "church-school",
  BOYS_BRIGADE: "boys-and-girls-brigade",
  GIRLS_BRIGADE: "boys-and-girls-brigade",
  MISSION_EVANGELISM: "evangelism",
  JPRC_COMMITTEE: "jprc",
  CHOIR: "choir",
};

const NEUTRAL_THEME: Pick<MinistryTheme, "colour" | "colourDeep" | "onColour" | "accentSoft" | "coverPattern"> = {
  colour: "#374151",
  colourDeep: "#1F2937",
  onColour: "#FFFFFF",
  accentSoft: "#F0F1F3",
  coverPattern: "weave",
};

export interface RealMinistry extends MinistryTheme {
  /** Present only for ministries read from the API. */
  apiId?: string;
  type?: string;
  congregationId?: string;
}

function toMinistry(m: Json): RealMinistry {
  const type = str(m.type);
  const theme = MINISTRIES.find((t) => t.slug === THEME_FOR_TYPE[type]);
  const description = str(m.description);
  const firstSentence = description.split(/(?<=[.!?])\s/)[0] ?? description;
  const name = str(m.name);
  return {
    id: str(m.id),
    slug: str(m.id),
    name,
    shortName: name,
    // The hero shows the first sentence only when the description says more.
    tagline: firstSentence === description ? "" : firstSentence,
    description,
    ...(theme
      ? {
          colour: theme.colour,
          colourDeep: theme.colourDeep,
          onColour: theme.onColour,
          accentSoft: theme.accentSoft,
          coverPattern: theme.coverPattern,
        }
      : NEUTRAL_THEME),
    members: "",
    meeting: "",
    activities: [],
    leadershipNotice: "",
    leaderRoles: [],
    apiId: str(m.id),
    type,
    congregationId: str(m.congregationId),
  };
}

export function useMinistries(): Loadable<RealMinistry[]> {
  const { ready, realData, authenticated } = usePceaSession();
  // The ministry list needs a signed-in member; a production visitor sees an empty state.
  const real = ready && realData;
  const result = useLoad(
    `ministries:${authenticated}`,
    real,
    MINISTRIES as RealMinistry[],
    [] as RealMinistry[],
    async () => (authenticated ? (await getList("/api/ministries")).map(toMinistry) : [])
  );
  return ready ? result : { data: [], loading: true, error: false };
}

export function useMinistry(slug: string): Loadable<RealMinistry | undefined> {
  const { data, loading, error } = useMinistries();
  return { data: data.find((m) => m.slug === slug), loading, error };
}

export interface MinistryDetail {
  events: { id: string; title: string; date: string; time: string; location: string; description: string }[];
  announcements: { id: string; title: string; body: string; date: string }[];
  myRequest: { id: string; status: string } | null;
  isMember: boolean;
}

/** Events, announcements and the member's own join status for one API ministry. */
export function useMinistryDetail(apiId: string | undefined, version = 0): Loadable<MinistryDetail | null> {
  const enabled = Boolean(apiId);
  return useLoad(
    `ministry:${apiId}:${version}`,
    enabled,
    null,
    null,
    async () => {
      const [events, announcements, requests, mine] = await Promise.all([
        getListOrEmpty(`/api/ministries/${apiId}/events`),
        getListOrEmpty(`/api/ministries/${apiId}/announcements`),
        getListOrEmpty("/api/ministries/me/requests"),
        getListOrEmpty("/api/ministries/me"),
      ]);
      const req = requests
        .filter((r) => str(r.ministryId) === apiId)
        .sort((a, b) => str(b.createdAt).localeCompare(str(a.createdAt)))[0];
      return {
        events: events
          .map((e) => {
            const start = str(e.startTime);
            return {
              id: str(e.id),
              title: str(e.title),
              date: start.slice(0, 10),
              time: start.length > 10 ? to12h(start) : "",
              location: str(e.location),
              description: str(e.description),
            };
          })
          .sort((a, b) => a.date.localeCompare(b.date)),
        announcements: announcements.map((a) => ({
          id: str(a.id),
          title: str(a.title),
          body: str(a.content ?? a.body),
          date: str(a.createdAt ?? a.publishedAt).slice(0, 10),
        })),
        myRequest: req ? { id: str(req.id), status: str(req.status) } : null,
        isMember: mine.some((m) => str(m.id ?? m.ministryId) === apiId),
      };
    }
  );
}

export async function requestToJoinMinistry(apiId: string, message = ""): Promise<void> {
  await api.post(`/api/ministries/${apiId}/join-requests`, { message });
  invalidateDirectory(`ministry:${apiId}`);
}

/* ------------------------------ services (Live) ----------------------------- */

export function to12h(iso: string): string {
  const t = iso.split("T")[1];
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m ?? 0).padStart(2, "0")} ${suffix}`;
}

export interface Broadcast {
  id: string;
  title: string;
  description: string;
  preacher: string;
  scripture: string;
  embedUrl: string;
  thumbnailUrl: string;
  scheduledAt: string;
  status: "LIVE" | "SCHEDULED" | "ENDED" | string;
  /** Service language, such as English or Kikuyu. Empty when not set. */
  language: string;
}

export interface ServicesData {
  broadcasts: Broadcast[];
  sermons: Sermon[];
}

function toSermonFromMedia(s: Json): Sermon {
  return {
    id: str(s.id),
    slug: `m-${str(s.id)}`,
    title: str(s.title),
    speaker: str(s.preacher),
    role: "",
    scripture: str(s.scriptureRef),
    date: str(s.publishedAt).slice(0, 10),
    duration: "",
    series: str(s.category),
    summary: str(s.description),
    provider: "youtube",
    videoUrl: str(s.videoUrl),
    language: str(s.language),
    accent: "#1B2E8C",
  };
}

function toSermonFromBroadcast(b: Broadcast): Sermon {
  return {
    id: b.id,
    slug: `b-${b.id}`,
    title: b.title,
    speaker: b.preacher,
    role: "",
    scripture: b.scripture,
    date: b.scheduledAt.slice(0, 10),
    duration: "",
    series: "Recorded service",
    summary: b.description,
    provider: "youtube",
    videoUrl: b.embedUrl,
    language: b.language,
    accent: "#1B2E8C",
  };
}

export function useServices(): Loadable<ServicesData> {
  const { ready, realData } = usePceaSession();
  const real = ready && realData;
  const result = useLoad(
    "services",
    real,
    { broadcasts: [], sermons: SERMONS },
    { broadcasts: [], sermons: [] },
    async () => {
      const [streams, media] = await Promise.all([
        // The member's own church only, so another church's service never shows as theirs.
        getListOrEmpty("/api/livestream?mine=true"),
        // Recordings from the member's church plus national ones.
        getListOrEmpty("/api/media/sermons?mine=true"),
      ]);
      const broadcasts: Broadcast[] = streams.map((s) => ({
        id: str(s.id),
        title: str(s.title),
        description: str(s.description),
        preacher: str(s.preacher),
        scripture: str(s.scriptureRef),
        embedUrl: str(s.embedUrl),
        thumbnailUrl: str(s.thumbnailUrl),
        scheduledAt: str(s.scheduledAt),
        status: str(s.status),
        language: str(s.language),
      }));
      const library = media.map(toSermonFromMedia);
      // Ending a stream already adds it to the library, so skip those to avoid a duplicate card.
      const inLibrary = new Set(library.map((s) => `${s.title}|${s.videoUrl}`));
      const recorded = broadcasts
        .filter((b) => b.status === "ENDED" && b.embedUrl && !inLibrary.has(`${b.title}|${b.embedUrl}`))
        .map(toSermonFromBroadcast);
      const sermons = [...library, ...recorded].sort((a, b) =>
        b.date.localeCompare(a.date)
      );
      return { broadcasts, sermons };
    }
  );
  return ready ? result : { data: { broadcasts: [], sermons: [] }, loading: true, error: false };
}

/**
 * Only https YouTube addresses are embedded in the page. Anything else is shown
 * as a link, so the app never frames an arbitrary site.
 */
export function toEmbedUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return "";
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname.startsWith("/embed/")) return `https://www.youtube.com${u.pathname}${u.search}`;
      const v = u.searchParams.get("v");
      if (u.pathname === "/watch" && v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      if (u.pathname.startsWith("/live/")) return `https://www.youtube.com/embed/${encodeURIComponent(u.pathname.slice(6))}`;
    }
    if (host === "youtu.be" && u.pathname.length > 1) {
      return `https://www.youtube.com/embed/${encodeURIComponent(u.pathname.slice(1))}`;
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * The member's home church as a directory record. Demo mode returns the sample
 * church; real mode finds the member's congregation in the directory, or a
 * minimal record with just the name while the directory loads or when the
 * congregation has no directory entry yet. `null` means no home church.
 */
export function useHomeChurch(): Church | null {
  const { realData, homeChurch, member } = usePceaSession();
  const { data } = useChurches();
  if (!realData) return homeChurch;
  if (!member.parish) return null;
  return (
    data.find((c) => c.name === member.homeChurch) ?? {
      ...EMPTY_CHURCH,
      id: member.homeChurch,
      name: member.homeChurch,
    }
  );
}

const EMPTY_CHURCH: Church = {
  id: "",
  slug: "",
  name: "",
  parish: "",
  presbytery: "",
  town: "",
  county: "",
  address: "",
  phone: "",
  email: "",
  verification: "verified",
  serviceTimes: [],
  minister: null,
  organisations: [],
  live: "offline",
  coordinates: { lat: 0, lng: 0 },
  summary: "",
  accent: "#1B2E8C",
  facilities: [],
};

/** Link to a church's page, or to the directory when it has none. */
export function churchHref(church: Church | null): string {
  return church?.slug ? `/explore/${church.slug}` : "/explore";
}
