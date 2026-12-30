import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  VOICE_PACK_CACHE_NAME,
  VOICE_PACK_CACHE_PATH_PREFIX,
  VOICE_PACK_OBJECT_KEYS,
  VOICE_PACK_P1_CLIP_KEYS,
  type VoicePackManifest,
} from "@alw/shared";
import { describe, expect, it, vi } from "vitest";
import {
  VOICE_MANIFEST_META_STORAGE_KEY,
  clearVoicePackCache,
  getVoiceCacheStatus,
  loadOfflineVoicePackManifest,
  readManifestMeta,
  resolveVoicePackWithCache,
  stripSignedUrls,
  syncVoicePackCache,
  toVoiceCacheUrl,
} from "./voiceCache.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

function createMemoryCacheStorage() {
  const buckets = new Map<string, Map<string, Response>>();

  const makeCache = (name: string): Cache => {
    let entries = buckets.get(name);
    if (!entries) {
      entries = new Map<string, Response>();
      buckets.set(name, entries);
    }
    const normalizeUrl = (req: RequestInfo | URL) =>
      typeof req === "string"
        ? req.startsWith("http")
          ? req
          : `https://example.test${req}`
        : req instanceof URL
          ? req.toString()
          : req.url;
    return {
      match: async (req: RequestInfo | URL) => {
        const res = entries!.get(normalizeUrl(req));
        return res ? res.clone() : undefined;
      },
      put: async (req: RequestInfo | URL, res: Response) => {
        entries!.set(normalizeUrl(req), res.clone());
      },
      delete: async (req: RequestInfo | URL) => entries!.delete(normalizeUrl(req)),
      keys: async () => Array.from(entries!.keys()).map((u) => new Request(u)),
    } as unknown as Cache;
  };

  return {
    buckets,
    cacheStorage: {
      keys: async () => Array.from(buckets.keys()),
      open: async (name: string) => makeCache(name),
      delete: async (name: string) => buckets.delete(name),
    } as unknown as CacheStorage,
  };
}

function buildManifest(prefix = "assets/voice/"): VoicePackManifest {
  const signed = (key: string) =>
    `https://example.test/api/voice-pack/object/${key}?exp=9999999999&sig=${"a".repeat(64)}`;
  return {
    rhymesSprite: {
      objectKey: `${prefix}rhymes.mp3`,
      url: signed(`${prefix}rhymes.mp3`),
    },
    animalsSprite: {
      objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite,
      url: signed(VOICE_PACK_OBJECT_KEYS.animalsSprite),
      clips: { cow: { start: 0, dur: 1.2 } },
    },
    p1ClipsPrefix: `${prefix}p1/`,
    p1ClipKeys: {
      "num-1": `${prefix}p1/num-1.mp3`,
      shh: `${prefix}p1/shh.mp3`,
    },
    p1ClipUrls: {
      "num-1": signed(`${prefix}p1/num-1.mp3`),
      shh: signed(`${prefix}p1/shh.mp3`),
    },
  };
}

describe("voiceCache (logical objectKey Cache Storage)", () => {
  it("keeps sw.ts cache name and path prefix in sync with @alw/shared", () => {
    const swSource = readFileSync(path.resolve(__dirname, "../sw.ts"), "utf8");
    expect(swSource).toContain(`const VOICE_CACHE_NAME = "${VOICE_PACK_CACHE_NAME}";`);
    expect(swSource).toContain(`const VOICE_CACHE_PREFIX = "${VOICE_PACK_CACHE_PATH_PREFIX}";`);
  });

  it("strips signed URLs and query parameters before persisting manifest metadata", () => {
    const manifest = buildManifest();
    const stripped = stripSignedUrls(manifest);
    const json = JSON.stringify(stripped);
    expect(json).not.toContain("exp=");
    expect(json).not.toContain("sig=");
    expect(json).not.toContain("https://");
    expect(stripped.animalsSprite.clips).toEqual({ cow: { start: 0, dur: 1.2 } });
    expect(stripped.p1ClipKeys).toEqual(manifest.p1ClipKeys);
  });

  it("caches objects by logical objectKey, skips unchanged ETag on HEAD, refreshes changed ETag, and prunes old versioned prefix keys", async () => {
    const storage = createMemoryStorage();
    const { buckets, cacheStorage } = createMemoryCacheStorage();
    const manifestV1 = buildManifest("assets/voice/");

    let etag = '"v1"';
    const calls: string[] = [];
    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      calls.push(`${method} ${new URL(url).pathname}`);
      if (method === "HEAD") {
        return new Response(null, { status: 200, headers: { ETag: etag } });
      }
      return new Response(new Uint8Array([1, 2, 3, 4]), {
        status: 200,
        headers: { "Content-Type": "audio/mpeg", ETag: etag },
      });
    });

    const first = await syncVoicePackCache(manifestV1, {
      fetchImpl: fetchSpy,
      storage,
      cacheStorage,
    });
    expect(first).toEqual({ cached: 4, total: 4, failed: 0 });
    expect(storage.map.get(VOICE_MANIFEST_META_STORAGE_KEY)).not.toContain("sig=");

    const storedKeys = Array.from(buckets.get(VOICE_PACK_CACHE_NAME)!.keys());
    expect(storedKeys).toContain(
      `https://example.test${toVoiceCacheUrl(manifestV1.rhymesSprite.objectKey)}`,
    );
    expect(storedKeys.every((k) => !k.includes("sig="))).toBe(true);
    expect(storedKeys.every((k) => !k.includes("exp="))).toBe(true);

    // Same ETag -> HEAD only, zero GET re-downloads
    calls.length = 0;
    const second = await syncVoicePackCache(manifestV1, {
      fetchImpl: fetchSpy,
      storage,
      cacheStorage,
    });
    expect(second).toEqual({ cached: 4, total: 4, failed: 0 });
    expect(calls.every((c) => c.startsWith("HEAD "))).toBe(true);

    // Changed ETag -> refreshes via GET
    etag = '"v2"';
    calls.length = 0;
    await syncVoicePackCache(manifestV1, {
      fetchImpl: fetchSpy,
      storage,
      cacheStorage,
    });
    expect(calls.some((c) => c.startsWith("GET "))).toBe(true);

    // Switch to versioned prefix (Option 2) -> caches new keys and prunes old ones
    const manifestV2 = buildManifest("assets/voice/manoj-v1/");
    await syncVoicePackCache(manifestV2, {
      fetchImpl: fetchSpy,
      storage,
      cacheStorage,
    });
    const prunedKeys = Array.from(buckets.get(VOICE_PACK_CACHE_NAME)!.keys());
    expect(prunedKeys).toHaveLength(4);
    expect(prunedKeys).toContain(
      `https://example.test${toVoiceCacheUrl("assets/voice/manoj-v1/rhymes.mp3")}`,
    );
    expect(prunedKeys).not.toContain(
      `https://example.test${toVoiceCacheUrl("assets/voice/rhymes.mp3")}`,
    );

    const status = await getVoiceCacheStatus({ storage, cacheStorage });
    expect(status).toEqual({ cached: 4, total: 4 });

    // Offline hydration works with SW controller and returns logical paths only
    const offline = await loadOfflineVoicePackManifest({
      storage,
      cacheStorage,
      swControlled: true,
    });
    expect(offline?.rhymesSprite.url).toBe(
      toVoiceCacheUrl("assets/voice/manoj-v1/rhymes.mp3"),
    );
    expect(offline?.p1ClipUrls?.["num-1"]).toBe(
      toVoiceCacheUrl("assets/voice/manoj-v1/p1/num-1.mp3"),
    );

    // Without SW controller, offline hydration refuses to emit broken URLs
    expect(
      await loadOfflineVoicePackManifest({
        storage,
        cacheStorage,
        swControlled: false,
      }),
    ).toBeNull();

    // Clear wipes Cache Storage and manifest meta
    await clearVoicePackCache({ storage, cacheStorage });
    expect(buckets.has(VOICE_PACK_CACHE_NAME)).toBe(false);
    expect(readManifestMeta(storage)).toBeNull();
  });

  it("rejects unsafe keys and text/html SPA fallbacks", async () => {
    expect(() => toVoiceCacheUrl("../secret.mp3")).toThrow();
    expect(() => toVoiceCacheUrl("/abs/path.mp3")).toThrow();

    const storage = createMemoryStorage();
    const { buckets, cacheStorage } = createMemoryCacheStorage();
    const manifest: VoicePackManifest = {
      rhymesSprite: {
        objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite,
        url: "https://example.test/api/voice-pack/object/assets/voice/rhymes.mp3?exp=1&sig=a",
      },
      animalsSprite: {
        objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite,
        url: "https://example.test/api/voice-pack/object/assets/sfx/animals.mp3?exp=1&sig=b",
      },
      p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
      p1ClipKeys: { goodnight: VOICE_PACK_P1_CLIP_KEYS.goodnight! },
      p1ClipUrls: {
        goodnight: "https://example.test/api/voice-pack/object/assets/voice/p1/goodnight.mp3?exp=1&sig=c",
      },
    };
    const htmlFetch = vi.fn<typeof fetch>(async () =>
      new Response("<!doctype html><html></html>", {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
    );

    const res = await syncVoicePackCache(manifest, {
      fetchImpl: htmlFetch,
      storage,
      cacheStorage,
    });
    expect(res).toEqual({ cached: 0, total: 3, failed: 3 });
    expect(buckets.get(VOICE_PACK_CACHE_NAME)?.size ?? 0).toBe(0);

    const resolved = resolveVoicePackWithCache(manifest, new Set(), true);
    expect(resolved).toBe(manifest);
  });
});
