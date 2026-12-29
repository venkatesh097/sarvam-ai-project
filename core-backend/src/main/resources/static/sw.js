const CACHE_NAME = "finenforcer-shell-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/favicon-32x32.png?v=2",
  "/apple-touch-icon.png?v=2",
  "/icon-192.png?v=2",
  "/icon-512.png?v=2",
  "/icon-512-maskable.png?v=2",
  "/manifest.json?v=2",
];

const BYPASSED_HOST_SUFFIXES = [
  "accounts.google.com",
  "apps.sarvam.ai",
  "sarvam.ai",
  "livekit.cloud",
];

function shouldBypassHost(hostname) {
  const host = (hostname || "").toLowerCase();
  return BYPASSED_HOST_SUFFIXES.some(
    (domain) => host === domain || host.endsWith("." + domain)
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never intercept non-GET requests (uploads, logins, budget edits, live calls).
  if (request.method !== "GET") {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Only handle http/https requests; never cache external auth/AI/realtime domains.
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return;
  }
  if (shouldBypassHost(url.hostname)) {
    return;
  }

  const isSameOrigin = url.origin === self.location.origin;

  // Always bypass API, health, assetlinks, and the service worker script itself.
  if (
    isSameOrigin &&
    (url.pathname === "/api" ||
      url.pathname.startsWith("/api/") ||
      url.pathname === "/health" ||
      url.pathname.startsWith("/.well-known/") ||
      url.pathname === "/sw.js")
  ) {
    return;
  }

  // HTML navigations: network-first, falling back to offline.html only when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(OFFLINE_URL);
        return (
          cached ||
          new Response("Offline. Please reconnect and try again.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          })
        );
      })
    );
    return;
  }

  // Same-origin static assets (CSS/JS under /assets/, PNG icons, manifest):
  // network-first so fresh deployments are always picked up immediately,
  // with cache fallback when offline.
  if (
    isSameOrigin &&
    (url.pathname.startsWith("/assets/") ||
      /\.(png|svg|ico|webp|woff2?|json)$/i.test(url.pathname))
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || Response.error();
        })
    );
  }
});
