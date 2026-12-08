/*
 * PCEA Connect service worker.
 *
 * What it does:
 *  - Pages: network first. A page that has been opened before still opens
 *    without a connection; any other page shows /offline.html.
 *  - Next.js build files (/_next/static): cache first. Their names change on
 *    every build, so a cached copy is never stale.
 *  - Images, fonts and icons: served from the cache and refreshed in the
 *    background.
 *
 * What it never does: store API responses (/api/...), requests to other sites
 * (such as the backend on its own domain), or anything that is not a GET. Member
 * data therefore always comes fresh from the server.
 *
 * To force every installed copy to update, change VERSION.
 */
const VERSION = "v1";
const STATIC_CACHE = `pcea-static-${VERSION}`;
const PAGE_CACHE = `pcea-pages-${VERSION}`;
const MAX_PAGES = 40;
const PRECACHE = [
  "/offline.html",
  "/pcea-logo-full.png",
  "/pcea-app-icon-192.png",
  "/pcea-app-icon-512.png",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("pcea-") && key !== STATIC_CACHE && key !== PAGE_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function trimPages() {
  const cache = await caches.open(PAGE_CACHE);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_PAGES; i++) await cache.delete(keys[i]);
}

async function pageNetworkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
      const cache = await caches.open(PAGE_CACHE);
      await cache.put(request, response.clone());
      trimPages();
    }
    return response;
  } catch {
    return (
      (await caches.match(request, { ignoreSearch: true })) ||
      (await caches.match("/offline.html")) ||
      Response.error()
    );
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(STATIC_CACHE)).put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached || fresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  // Next.js page data for in-app navigation; left to the network so the app
  // falls back to a full page load (handled below) when offline.
  if (request.headers.get("RSC") || url.searchParams.has("_rsc")) return;

  if (request.mode === "navigate") {
    event.respondWith(pageNetworkFirst(request));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (["image", "font", "manifest"].includes(request.destination)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
