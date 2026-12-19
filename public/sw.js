const CACHE_PREFIX = "todo-app-";
const CACHE_NAME = `${CACHE_PREFIX}v2`;
const APP_SHELL_URL = new URL("index.html", self.registration.scope).href;
const PRECACHE_URLS = [
  APP_SHELL_URL,
  new URL("manifest.json", self.registration.scope).href,
  new URL("icon.svg", self.registration.scope).href,
  new URL("icon-192.svg", self.registration.scope).href,
];
const STATIC_DESTINATIONS = new Set(["script", "style", "image", "font", "manifest"]);
const HASHED_ASSET = /-[a-z0-9_-]{8,}\.(?:js|css)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(APP_SHELL_URL, response.clone());
          }
          return response;
        })
        .catch(async () => {
          const cachedPage =
            (await caches.match(request)) || (await caches.match(APP_SHELL_URL));
          return (
            cachedPage ||
            new Response("This page is unavailable offline.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        })
    );
    return;
  }

  if (!STATIC_DESTINATIONS.has(request.destination)) return;

  if (HASHED_ASSET.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cachedAsset) => cachedAsset || fetchAndCache(request)
      )
    );
    return;
  }

  event.respondWith(
    fetchAndCache(request).catch(async () => {
      const cachedAsset = await caches.match(request);
      if (cachedAsset) return cachedAsset;
      throw new Error(`Offline asset unavailable: ${url.pathname}`);
    })
  );
});

async function fetchAndCache(request) {
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}
