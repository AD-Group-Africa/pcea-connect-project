"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MapPin, Navigation, Radio, Search, SlidersHorizontal, X } from "lucide-react";
import { toast } from "sonner";
import { DemoTag, PageHeader, Pill } from "@/components/pcea/kit";
import type { Church } from "@/lib/pcea/data";
import { useChurches } from "@/lib/pcea/directory";
import { usePceaSession } from "@/lib/pcea/session";

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export default function ExplorePage() {
  const [query, setQuery] = useState("");
  const [county, setCounty] = useState("All");
  const [liveOnly, setLiveOnly] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const { data: churches, loading, error } = useChurches();
  const { realData } = usePceaSession();

  const counties = useMemo(
    () => ["All", ...Array.from(new Set(churches.map((c) => c.county).filter(Boolean))).sort()],
    [churches]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list: (Church & { distance?: number })[] = churches.filter((c) => {
      const matchesQuery =
        !q ||
        [c.name, c.parish, c.town, c.county, c.presbytery, ...c.organisations]
          .join(" ")
          .toLowerCase()
          .includes(q);
      const matchesCounty = county === "All" || c.county === county;
      const matchesLive = !liveOnly || c.live !== "offline";
      return matchesQuery && matchesCounty && matchesLive;
    });
    if (coords) {
      list = list
        .map((c) => ({ ...c, distance: distanceKm(coords, c.coordinates) }))
        .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
    }
    return list;
  }, [churches, query, county, liveOnly, coords]);

  const findNearMe = () => {
    if (!("geolocation" in navigator)) {
      toast.error("Location is not available in this browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        toast.success("Sorted by distance from your current location.");
      },
      () => {
        setLocating(false);
        toast.error("Location permission was not granted. You can still browse the directory.");
      },
      { timeout: 8000, maximumAge: 300000 }
    );
  };

  const activeFilters = (county !== "All" ? 1 : 0) + (liveOnly ? 1 : 0) + (coords ? 1 : 0);

  return (
    <>
      <PageHeader
        eyebrow="Find a church"
        title="Discover PCEA near you"
        description="Search the PCEA directory by church, parish, town or fellowship. Discovering a church never makes you a member - membership is requested separately and confirmed by the parish."
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <label htmlFor="church-search" className="sr-only">
              Search churches by name, parish or town
            </label>
            <input
              id="church-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search church, parish, town or fellowship…"
              className="h-11 w-full rounded-lg border border-input bg-card pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-royal focus:outline-none focus:ring-3 focus:ring-royal/15"
            />
          </div>
          <button
            type="button"
            onClick={findNearMe}
            disabled={locating}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-royal/40 hover:text-royal disabled:opacity-60"
          >
            <Navigation className="size-4" aria-hidden="true" />
            {locating ? "Locating…" : "Near me"}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-[0.7rem] font-medium text-muted-foreground">
            <SlidersHorizontal className="size-3.5" aria-hidden="true" /> Filter
          </span>
          {counties.length > 1 && counties.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCounty(c)}
              aria-pressed={county === c}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                county === c
                  ? "border-royal bg-royal text-white"
                  : "border-border bg-card text-muted-foreground hover:border-royal/40 hover:text-royal"
              }`}
            >
              {c}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setLiveOnly((v) => !v)}
            aria-pressed={liveOnly}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              liveOnly
                ? "border-flame-red bg-flame-red text-white"
                : "border-border bg-card text-muted-foreground hover:border-flame-red/40 hover:text-flame-red"
            }`}
          >
            Livestream available
          </button>
          {activeFilters > 0 ? (
            <button
              type="button"
              onClick={() => {
                setCounty("All");
                setLiveOnly(false);
                setCoords(null);
              }}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" aria-hidden="true" /> Clear
            </button>
          ) : null}
        </div>
      </PageHeader>

      <div className="pcea-container py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{results.length}</span>{" "}
            {results.length === 1 ? "church" : "churches"}
            {county !== "All" ? ` in ${county}` : " across Kenya"}
            {coords ? " · sorted by distance" : ""}
          </p>
          {!realData ? (
            <div className="flex items-center gap-2">
              <DemoTag label="Directory is sample data" />
            </div>
          ) : null}
        </div>

        {loading ? (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading churches">
            {[0, 1, 2].map((i) => (
              <li key={i} className="h-64 animate-pulse rounded-2xl border border-border bg-muted/60" />
            ))}
          </ul>
        ) : error ? (
          <div className="surface px-6 py-14 text-center">
            <p className="font-display text-xl font-semibold text-foreground">The directory could not be loaded</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              Check your connection and try again in a moment.
            </p>
          </div>
        ) : churches.length === 0 ? (
          <div className="surface px-6 py-14 text-center">
            <p className="font-display text-xl font-semibold text-foreground">No churches listed yet</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              Churches appear here once the parish office adds them to the directory.
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="surface px-6 py-14 text-center">
            <p className="font-display text-xl font-semibold text-foreground">No churches match that search</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              Try a different town, parish or fellowship name, or clear the filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCounty("All");
                setLiveOnly(false);
              }}
              className="mt-4 text-sm font-medium text-royal hover:underline"
            >
              Clear search and filters
            </button>
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {results.map((church) => (
              <li key={church.id}>
                <Link
                  href={`/explore/${church.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:border-royal/30 hover:shadow-[0_20px_45px_-30px_rgba(11,23,51,0.55)]"
                >
                  <div
                    className="relative h-28 overflow-hidden px-5 py-4"
                    style={{
                      background: `linear-gradient(135deg, ${church.accent} 0%, #0B1733 100%)`,
                    }}
                  >
                    <p className="font-display text-lg font-semibold leading-snug text-white">
                      {church.name}
                    </p>
                    {church.parish ? <p className="mt-1 text-xs text-white/70">{church.parish}</p> : null}
                    {church.live !== "offline" ? (
                      <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.08em] text-flame-red">
                        <Radio className="size-3" aria-hidden="true" />
                        {church.live === "live" ? "Live" : "Upcoming"}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      {church.presbytery ? <Pill>{church.presbytery}</Pill> : null}
                      {coords && church.distance != null ? (
                        <Pill tone="royal">{church.distance.toFixed(1)} km away</Pill>
                      ) : null}
                    </div>

                    {church.address || church.town ? (
                      <p className="mt-3 flex items-start gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        {[church.address, church.town].filter(Boolean).join(", ")}
                      </p>
                    ) : null}

                    {church.serviceTimes[0] ? (
                      <p className="mt-2 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {church.serviceTimes[0].day} {church.serviceTimes[0].time}
                        </span>
                        {church.serviceTimes[0].label ? ` · ${church.serviceTimes[0].label}` : ""}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {church.organisations.slice(0, 3).map((o) => (
                        <span
                          key={o}
                          className="rounded-full bg-muted px-2 py-0.5 text-[0.65rem] font-medium text-muted-foreground"
                        >
                          {o}
                        </span>
                      ))}
                      {church.organisations.length > 3 ? (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[0.65rem] text-muted-foreground">
                          +{church.organisations.length - 3}
                        </span>
                      ) : null}
                    </div>

                    <span className="mt-auto pt-4 text-sm font-medium text-royal group-hover:underline">
                      View church profile →
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="surface-ivory mt-8 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-base font-semibold text-foreground">
              Looking for a church that is not listed?
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              The directory is being populated from the Church registry. New parishes are added
              by PCEA administrators after verification.
            </p>
          </div>
          <Link
            href="/support"
            className="shrink-0 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:border-royal/40 hover:text-royal"
          >
            Request a church
          </Link>
        </div>
      </div>
    </>
  );
}
