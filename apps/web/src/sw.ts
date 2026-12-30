/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope;
declare const __ALW_CACHE_VERSION__: string;
declare const __ALW_PRECACHE_URLS__: readonly string[];

const CACHE_PREFIX = "alw-shell-";
const CACHE_NAME = `${CACHE_PREFIX}${__ALW_CACHE_VERSION__}`;
const VOICE_CACHE_NAME = "alw-voice-v1";
const VOICE_CACHE_PREFIX = "/__alw_voice_cache__/";
const PRECACHE_URLS: readonly string[] = __ALW_PRECACHE_URLS__;

function parseByteRange(
  rangeHeader: string,
  totalSize: number,
): { start: number; end: number } | "unsatisfiable" | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
  if (!match) {
    return null;
  }
  const [, startStr, endStr] = match;
  if (!startStr && !endStr) {
    return null;
  }
  if (!startStr && endStr) {
    const suffix = Number.parseInt(endStr, 10);
    if (!Number.isFinite(suffix) || suffix <= 0 || totalSize === 0) {
      return "unsatisfiable";
    }
    const len = Math.min(suffix, totalSize);
    return { start: totalSize - len, end: totalSize - 1 };
  }
  const start = Number.parseInt(startStr!, 10);
  if (!Number.isFinite(start) || start >= totalSize) {
    return "unsatisfiable";
  }
  if (!endStr) {
    return { start, end: totalSize - 1 };
  }
  const end = Number.parseInt(endStr, 10);
  if (!Number.isFinite(end) || end < start) {
    return "unsatisfiable";
  }
  return { start, end: Math.min(end, totalSize - 1) };
}

async function handleVoiceCacheRequest(
  request: Request,
  pathname: string,
): Promise<Response> {
  const cache = await caches.open(VOICE_CACHE_NAME);
  const cached = await cache.match(pathname, { ignoreVary: true });
  if (!cached) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const contentType = cached.headers.get("Content-Type") || "audio/mpeg";
  const rangeHeader = request.headers.get("range");
  if (rangeHeader) {
    const buffer = await cached.arrayBuffer();
    const parsed = parseByteRange(rangeHeader, buffer.byteLength);
    if (parsed === "unsatisfiable") {
      return new Response("Range Not Satisfiable", {
        status: 416,
        headers: {
          "Content-Range": `bytes */${buffer.byteLength}`,
          "Cache-Control": "no-store",
        },
      });
    }
    if (parsed) {
      const slice = buffer.slice(parsed.start, parsed.end + 1);
      return new Response(slice, {
        status: 206,
        headers: {
          "Content-Type": contentType,
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${parsed.start}-${parsed.end}/${buffer.byteLength}`,
          "Content-Length": String(slice.byteLength),
          "Cache-Control": "private, max-age=300",
        },
      });
    }
  }

  const headers = new Headers(cached.headers);
  headers.set("Content-Type", contentType);
  headers.set("Accept-Ranges", "bytes");
  if (!headers.has("Cache-Control")) {
    headers.set("Cache-Control", "private, max-age=300");
  }
  return new Response(cached.body, { status: 200, headers });
}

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

  // Serve offline voice assets from logical-key Cache Storage with Range 206 support.
  // Never falls back to network so unpaired or uncached paths stay fail-closed.
  if (url.pathname.startsWith(VOICE_CACHE_PREFIX)) {
    event.respondWith(handleVoiceCacheRequest(request, url.pathname));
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
