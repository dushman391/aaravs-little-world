import {
  VOICE_PACK_CACHE_NAME,
  VOICE_PACK_CACHE_PATH_PREFIX,
  VOICE_PACK_P1_CLIP_KEYS,
  validateVoicePackManifest,
  type VoicePackManifest,
} from "@alw/shared";

export const VOICE_MANIFEST_META_STORAGE_KEY = "alw:voice-manifest-meta";

export interface VoicePackObjectEntry {
  readonly kind: "rhymes" | "animals" | "p1";
  readonly clipId?: string;
  readonly objectKey: string;
  readonly signedUrl?: string;
}

export interface VoiceCacheSyncProgress {
  readonly cached: number;
  readonly total: number;
}

export interface VoiceCacheSyncResult {
  readonly cached: number;
  readonly total: number;
  readonly failed: number;
}

export type StorageLike = Pick<Storage, "getItem"> &
  Partial<Pick<Storage, "setItem" | "removeItem">>;

export interface SyncVoicePackCacheOptions {
  readonly fetchImpl?: typeof fetch | undefined;
  readonly storage?: StorageLike | null | undefined;
  readonly cacheStorage?: CacheStorage | null | undefined;
  readonly signal?: AbortSignal | undefined;
  readonly onProgress?: ((progress: VoiceCacheSyncProgress) => void) | undefined;
}

function getStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) {
    return storage;
  }
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function getCacheStorage(
  cacheStorage?: CacheStorage | null,
): CacheStorage | null {
  if (cacheStorage !== undefined) {
    return cacheStorage;
  }
  if (typeof caches === "undefined") {
    return null;
  }
  return caches;
}

export function isServiceWorkerControlled(): boolean {
  try {
    return (
      typeof navigator !== "undefined" &&
      Boolean(navigator.serviceWorker?.controller)
    );
  } catch {
    return false;
  }
}

function isSafeObjectKey(key: string): boolean {
  return (
    key.length > 0 &&
    !key.startsWith("/") &&
    !key.includes("..") &&
    !key.includes("\\") &&
    !key.includes("\0") &&
    !/^[a-z]+:/i.test(key)
  );
}

export function toVoiceCacheUrl(objectKey: string): string {
  if (!isSafeObjectKey(objectKey)) {
    throw new Error(`Unsafe voice object key: ${objectKey}`);
  }
  const encoded = objectKey
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${VOICE_PACK_CACHE_PATH_PREFIX}${encoded}`;
}

export function collectVoicePackObjects(
  manifest: VoicePackManifest,
): readonly VoicePackObjectEntry[] {
  const entries: VoicePackObjectEntry[] = [];

  if (isSafeObjectKey(manifest.rhymesSprite.objectKey)) {
    entries.push({
      kind: "rhymes",
      objectKey: manifest.rhymesSprite.objectKey,
      ...(manifest.rhymesSprite.url !== undefined
        ? { signedUrl: manifest.rhymesSprite.url }
        : {}),
    });
  }

  if (isSafeObjectKey(manifest.animalsSprite.objectKey)) {
    entries.push({
      kind: "animals",
      objectKey: manifest.animalsSprite.objectKey,
      ...(manifest.animalsSprite.url !== undefined
        ? { signedUrl: manifest.animalsSprite.url }
        : {}),
    });
  }

  const keySources = new Set<string>([
    ...Object.keys(manifest.p1ClipKeys ?? {}),
    ...Object.keys(manifest.p1ClipUrls ?? {}),
  ]);

  for (const clipId of keySources) {
    const objectKey =
      manifest.p1ClipKeys?.[clipId] ?? VOICE_PACK_P1_CLIP_KEYS[clipId];
    if (!objectKey || !isSafeObjectKey(objectKey)) {
      continue;
    }
    const signedUrl = manifest.p1ClipUrls?.[clipId];
    entries.push({
      kind: "p1",
      clipId,
      objectKey,
      ...(signedUrl !== undefined ? { signedUrl } : {}),
    });
  }

  return entries;
}

/**
 * Strips all signed URLs, signatures, and expiration params so only logical
 * R2 object keys and sprite offset metadata are stored locally.
 */
export function stripSignedUrls(manifest: VoicePackManifest): VoicePackManifest {
  const p1ClipKeys: Record<string, string> = {};
  for (const entry of collectVoicePackObjects(manifest)) {
    if (entry.kind === "p1" && entry.clipId) {
      p1ClipKeys[entry.clipId] = entry.objectKey;
    }
  }

  return {
    rhymesSprite: {
      objectKey: manifest.rhymesSprite.objectKey,
    },
    animalsSprite: {
      objectKey: manifest.animalsSprite.objectKey,
      ...(manifest.animalsSprite.clips
        ? { clips: manifest.animalsSprite.clips }
        : {}),
    },
    p1ClipsPrefix: manifest.p1ClipsPrefix,
    ...(Object.keys(p1ClipKeys).length > 0 ? { p1ClipKeys } : {}),
  };
}

export function saveManifestMeta(
  manifest: VoicePackManifest,
  storage?: StorageLike | null,
): void {
  const store = getStorage(storage);
  if (!store?.setItem) return;
  try {
    store.setItem(
      VOICE_MANIFEST_META_STORAGE_KEY,
      JSON.stringify(stripSignedUrls(manifest)),
    );
  } catch {
    // Storage quota or privacy mode — ignore safely
  }
}

export function readManifestMeta(
  storage?: StorageLike | null,
): VoicePackManifest | null {
  const store = getStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(VOICE_MANIFEST_META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return validateVoicePackManifest(parsed).ok
      ? (parsed as VoicePackManifest)
      : null;
  } catch {
    return null;
  }
}

export function clearManifestMeta(storage?: StorageLike | null): void {
  const store = getStorage(storage);
  if (!store?.removeItem) return;
  try {
    store.removeItem(VOICE_MANIFEST_META_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export async function readCachedVoicePathSet(
  cacheStorage?: CacheStorage | null,
): Promise<ReadonlySet<string>> {
  const cs = getCacheStorage(cacheStorage);
  if (!cs) {
    return new Set();
  }
  try {
    const names = await cs.keys();
    if (!names.includes(VOICE_PACK_CACHE_NAME)) {
      return new Set();
    }
    const cache = await cs.open(VOICE_PACK_CACHE_NAME);
    const reqs = await cache.keys();
    const paths = new Set<string>();
    for (const req of reqs) {
      try {
        paths.add(new URL(req.url).pathname);
      } catch {
        // Ignore malformed cache keys
      }
    }
    return paths;
  } catch {
    return new Set();
  }
}

/**
 * Rewrites manifest URLs to logical Cache Storage paths (`/__alw_voice_cache__/...`)
 * for every object already present in `alw-voice-v1`.
 */
export function resolveVoicePackWithCache(
  manifest: VoicePackManifest,
  cachedPaths: ReadonlySet<string>,
  useCacheUrls: boolean,
): VoicePackManifest {
  if (!useCacheUrls || cachedPaths.size === 0) {
    return manifest;
  }

  const pickUrl = (objectKey: string, liveUrl?: string): string | undefined => {
    if (!isSafeObjectKey(objectKey)) {
      return liveUrl;
    }
    const cachePath = toVoiceCacheUrl(objectKey);
    if (cachedPaths.has(cachePath)) {
      return cachePath;
    }
    return liveUrl;
  };

  const rhymesUrl = pickUrl(
    manifest.rhymesSprite.objectKey,
    manifest.rhymesSprite.url,
  );
  const animalsUrl = pickUrl(
    manifest.animalsSprite.objectKey,
    manifest.animalsSprite.url,
  );

  const p1ClipKeys: Record<string, string> = {};
  const p1ClipUrls: Record<string, string> = {};
  const keySources = new Set<string>([
    ...Object.keys(manifest.p1ClipKeys ?? {}),
    ...Object.keys(manifest.p1ClipUrls ?? {}),
  ]);

  for (const clipId of keySources) {
    const objectKey =
      manifest.p1ClipKeys?.[clipId] ?? VOICE_PACK_P1_CLIP_KEYS[clipId];
    if (!objectKey || !isSafeObjectKey(objectKey)) {
      continue;
    }
    p1ClipKeys[clipId] = objectKey;
    const url = pickUrl(objectKey, manifest.p1ClipUrls?.[clipId]);
    if (url !== undefined) {
      p1ClipUrls[clipId] = url;
    }
  }

  return {
    rhymesSprite: {
      objectKey: manifest.rhymesSprite.objectKey,
      ...(rhymesUrl !== undefined ? { url: rhymesUrl } : {}),
    },
    animalsSprite: {
      objectKey: manifest.animalsSprite.objectKey,
      ...(animalsUrl !== undefined ? { url: animalsUrl } : {}),
      ...(manifest.animalsSprite.clips
        ? { clips: manifest.animalsSprite.clips }
        : {}),
    },
    p1ClipsPrefix: manifest.p1ClipsPrefix,
    ...(Object.keys(p1ClipKeys).length > 0 ? { p1ClipKeys } : {}),
    ...(Object.keys(p1ClipUrls).length > 0 ? { p1ClipUrls } : {}),
  };
}

export async function loadOfflineVoicePackManifest(options?: {
  readonly storage?: StorageLike | null | undefined;
  readonly cacheStorage?: CacheStorage | null | undefined;
  readonly swControlled?: boolean | undefined;
}): Promise<VoicePackManifest | null> {
  const swControlled = options?.swControlled ?? isServiceWorkerControlled();
  if (!swControlled) {
    return null;
  }

  const meta = readManifestMeta(options?.storage);
  if (!meta) {
    return null;
  }

  const cachedPaths = await readCachedVoicePathSet(options?.cacheStorage);
  if (cachedPaths.size === 0) {
    return null;
  }

  const resolved = resolveVoicePackWithCache(meta, cachedPaths, true);
  const hasAnyUrl =
    Boolean(resolved.rhymesSprite.url) ||
    Boolean(resolved.animalsSprite.url) ||
    Object.keys(resolved.p1ClipUrls ?? {}).length > 0;

  return hasAnyUrl ? resolved : null;
}

export async function getVoiceCacheStatus(options?: {
  readonly manifest?: VoicePackManifest | null | undefined;
  readonly storage?: StorageLike | null | undefined;
  readonly cacheStorage?: CacheStorage | null | undefined;
}): Promise<VoiceCacheSyncProgress> {
  const manifest = options?.manifest ?? readManifestMeta(options?.storage);
  if (!manifest) {
    return { cached: 0, total: 0 };
  }
  const entries = collectVoicePackObjects(manifest);
  const cachedPaths = await readCachedVoicePathSet(options?.cacheStorage);
  let cached = 0;
  for (const entry of entries) {
    if (cachedPaths.has(toVoiceCacheUrl(entry.objectKey))) {
      cached += 1;
    }
  }
  return { cached, total: entries.length };
}

function normalizeEtag(etag: string | null): string | null {
  if (!etag) return null;
  const trimmed = etag.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildCacheHeaders(sourceHeaders: Headers): Headers {
  const headers = new Headers();
  const contentType = sourceHeaders.get("Content-Type")?.trim();
  headers.set(
    "Content-Type",
    contentType && contentType.length > 0 ? contentType : "audio/mpeg",
  );
  headers.set("Accept-Ranges", "bytes");
  const etag = normalizeEtag(sourceHeaders.get("ETag"));
  if (etag) {
    headers.set("ETag", etag);
  }
  return headers;
}

/**
 * Downloads private voice pack objects into Cache Storage (`alw-voice-v1`)
 * keyed strictly by logical `objectKey` (`/__alw_voice_cache__/<objectKey>`),
 * never by HMAC-signed URL query strings.
 */
export async function syncVoicePackCache(
  manifest: VoicePackManifest,
  options: SyncVoicePackCacheOptions = {},
): Promise<VoiceCacheSyncResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const cs = getCacheStorage(options.cacheStorage);
  saveManifestMeta(manifest, options.storage);

  const downloadable = collectVoicePackObjects(manifest).filter(
    (entry): entry is VoicePackObjectEntry & { readonly signedUrl: string } =>
      Boolean(entry.signedUrl),
  );
  const total = downloadable.length;

  if (!cs || total === 0) {
    return { cached: 0, total, failed: 0 };
  }

  let cache: Cache;
  try {
    cache = await cs.open(VOICE_PACK_CACHE_NAME);
  } catch {
    return { cached: 0, total, failed: total };
  }

  const expectedPaths = new Set<string>();
  let cached = 0;
  let failed = 0;

  for (const entry of downloadable) {
    if (options.signal?.aborted) {
      break;
    }

    const cachePath = toVoiceCacheUrl(entry.objectKey);
    expectedPaths.add(cachePath);

    let existing: Response | undefined;
    try {
      existing = await cache.match(cachePath);
    } catch {
      existing = undefined;
    }

    if (existing) {
      let needsRefresh = false;
      try {
        const headRes = await fetchImpl(entry.signedUrl, {
          method: "HEAD",
          credentials: "same-origin",
          ...(options.signal ? { signal: options.signal } : {}),
        });
        if (headRes.ok) {
          const remoteEtag = normalizeEtag(headRes.headers.get("ETag"));
          const localEtag = normalizeEtag(existing.headers.get("ETag"));
          if (remoteEtag && localEtag && remoteEtag !== localEtag) {
            needsRefresh = true;
          }
        }
      } catch {
        // Offline or transient HEAD failure — keep existing cached copy.
      }

      if (!needsRefresh) {
        cached += 1;
        options.onProgress?.({ cached, total });
        continue;
      }
    }

    try {
      const res = await fetchImpl(entry.signedUrl, {
        method: "GET",
        credentials: "same-origin",
        ...(options.signal ? { signal: options.signal } : {}),
      });
      const contentType = res.headers.get("Content-Type")?.toLowerCase() ?? "";
      if (!res.ok || res.status !== 200 || contentType.includes("text/html")) {
        if (existing) {
          cached += 1;
        } else {
          failed += 1;
        }
        options.onProgress?.({ cached, total });
        continue;
      }

      const body = await res.arrayBuffer();
      const headers = buildCacheHeaders(res.headers);
      headers.set("Content-Length", String(body.byteLength));
      await cache.put(cachePath, new Response(body, { status: 200, headers }));
      cached += 1;
    } catch {
      if (existing) {
        cached += 1;
      } else {
        failed += 1;
      }
    }

    options.onProgress?.({ cached, total });
  }

  // Prune stale logical keys (e.g. after switching to a versioned R2 prefix).
  if (!options.signal?.aborted && failed === 0 && expectedPaths.size > 0) {
    try {
      const keys = await cache.keys();
      await Promise.all(
        keys
          .filter((req) => {
            try {
              const pathname = new URL(req.url).pathname;
              return (
                pathname.startsWith(VOICE_PACK_CACHE_PATH_PREFIX) &&
                !expectedPaths.has(pathname)
              );
            } catch {
              return false;
            }
          })
          .map((req) => cache.delete(req)),
      );
    } catch {
      // Ignore cleanup errors
    }
  }

  return { cached, total, failed };
}

export async function clearVoicePackCache(options?: {
  readonly storage?: StorageLike | null | undefined;
  readonly cacheStorage?: CacheStorage | null | undefined;
}): Promise<void> {
  clearManifestMeta(options?.storage);
  const cs = getCacheStorage(options?.cacheStorage);
  if (!cs) return;
  try {
    await cs.delete(VOICE_PACK_CACHE_NAME);
  } catch {
    // Ignore deletion errors
  }
}
