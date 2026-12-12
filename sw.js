const CACHE_NAME = "sorpresa-cache-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./assets/css/style.css",
  "./assets/js/script.js",
  "./manifest.webmanifest",
  "./assets/images/plane-icon.svg",
  "./assets/images/scene-sunset.svg",
  "./assets/images/scene-beach.svg",
  "./assets/images/marco.jpg",
  "./assets/images/giulia.jpg",
  "./assets/images/gallery-sunset.jpg",
  "./assets/images/gallery-beach.jpg",
  "./assets/images/gallery-city.jpg",
  "./assets/images/gallery-park.jpg",
  "./assets/images/ticket-bg.jpg",
  "./assets/images/flight-bg.jpg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// HTML/CSS/JS drive the page logic, so they must never be served stale:
// always try the network first and only fall back to the cache offline.
// Images/icons rarely change, so those stay cache-first for speed.
const NETWORK_FIRST = ["document", "script", "style"];

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  if (NETWORK_FIRST.includes(event.request.destination)) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
