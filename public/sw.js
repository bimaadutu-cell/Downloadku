/* DownloadKu Service Worker — Offline Cache & Fast Loading
   Developed by BimzOfficial */
const VERSION = "downloadku-v1";
const CORE = ["/", "/index.html", "/manifest.webmanifest", "/icons/icon-512.png"];
const RUNTIME = "downloadku-runtime-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(CORE))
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
            .filter((k) => k !== VERSION && k !== RUNTIME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Never cache downloader engine traffic
  if (url.origin !== self.location.origin) {
    if (url.hostname.includes("instances.cobalt")) {
      // network-first with cache fallback for instance discovery
      event.respondWith(
        fetch(req)
          .then((res) => {
            const clone = res.clone();
            caches.open(RUNTIME).then((c) => c.put(req, clone));
            return res;
          })
          .catch(() => caches.match(req))
      );
    }
    return;
  }

  // Navigation requests: network-first, fallback to cached shell (offline ready)
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(VERSION).then((c) => c.put("/index.html", clone));
          return res;
        })
        .catch(() => caches.match("/index.html"))
    );
    return;
  }

  // Static assets: stale-while-revalidate
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(RUNTIME).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
