const CACHE_NAME = "teyvat-station-v33";
const APP_SHELL = [
  "./manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/banner-char.png",
  "./assets/banner-weapon.png",
  "./assets/banner-standard.png",
  "./assets/banner-chronicled.png",
  "./assets/scenes/default.png",
  "./assets/scenes/mondstadt.png",
  "./assets/scenes/liyue.png",
  "./assets/scenes/inazuma.png",
  "./assets/scenes/sumeru.png",
  "./assets/scenes/fontaine.png",
  "./assets/scenes/natlan.png",
  "./assets/scenes/snezhnaya.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(APP_SHELL.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.endsWith(".ps1") || url.pathname.endsWith(".exe") || url.pathname.endsWith("/firebase-config.json")) {
    return;
  }

  const isAssetImage = url.pathname.includes("/assets/");
  if (isAssetImage) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return resp;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(req.url, { cache: "no-cache" })
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return resp;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
