/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope;
declare const __ALW_CACHE_VERSION__: string;
declare const __ALW_PRECACHE_URLS__: readonly string[];

const CACHE_PREFIX = "alw-shell-";
const CACHE_NAME = `${CACHE_PREFIX}${__ALW_CACHE_VERSION__}`;
const PRECACHE_URLS: readonly string[] = __ALW_PRECACHE_URLS__;

export type ServiceWorkerControlMessage =
  | { readonly type: "ACTIVATE_ON_SESSION_END" }
  | { readonly type: "GET_CACHE_VERSION" };

self.addEventListener("install", (event: ExtendableEvent) => {
  // Precache the full app shell into a versioned cache.
  // Deliberately do NOT call self.skipWaiting() here so an active toddler
  // session is NEVER interrupted or swapped mid-game.
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll([...PRECACHE_URLS])),
  );
});

self.addEventListener("activate", (event: ExtendableEvent) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event: ExtendableMessageEvent) => {
  const data = event.data as ServiceWorkerControlMessage | null | undefined;
  if (!data || typeof data !== "object") {
    return;
  }

  if (data.type === "GET_CACHE_VERSION") {
    event.ports[0]?.postMessage({ cacheVersion: __ALW_CACHE_VERSION__ });
    return;
  }

  if (data.type === "ACTIVATE_ON_SESSION_END") {
    // Only promote a waiting worker when no other active windows remain open.
    event.waitUntil(
      self.clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then((clients) => {
          if (clients.length <= 1) {
            return self.skipWaiting();
          }
          return undefined;
        }),
    );
  }
});

self.addEventListener("fetch", (event: FetchEvent) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never intercept API calls or the service worker script itself.
  if (url.pathname.startsWith("/api/") || url.pathname === "/sw.js") {
    return;
  }

  if (request.mode === "navigate") {
    // Offline-first, version-locked navigation: always serve this SW version's
    // precached app shell so offline reloads are instant and an active session
    // never mixes HTML from a newer deploy with JS from the current version.
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached =
          (await cache.match("/index.html", { ignoreVary: true })) ??
          (await cache.match("/", { ignoreVary: true }));
        if (cached) {
          return cached;
        }
        return fetch(request);
      }),
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached =
        (await cache.match(url.pathname, { ignoreVary: true })) ??
        (await cache.match(request, { ignoreVary: true }));
      if (cached) {
        return cached;
      }
      return fetch(request);
    }),
  );
});
