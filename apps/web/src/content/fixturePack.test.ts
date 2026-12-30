import {
  VOICE_PACK_CACHE_NAME,
  VOICE_PACK_DEVICE_TOKEN_HEADER,
  VOICE_PACK_MANIFEST_PATH,
  VOICE_PACK_OBJECT_KEYS,
  VOICE_PACK_P1_CLIP_KEYS,
  type VoicePackManifest,
} from "@alw/shared";
import { describe, expect, it, vi } from "vitest";
import {
  DEVICE_TOKEN_STORAGE_KEY,
  LOCAL_FIXTURE_PACK,
  P1_VOICE_CLIP_KEYS,
  applyVoicePackManifest,
  createDefaultPackLoader,
  createVoiceManifestPackLoader,
  readStoredDeviceToken,
} from "./fixturePack.ts";
import {
  VOICE_MANIFEST_META_STORAGE_KEY,
  toVoiceCacheUrl,
} from "./voiceCache.ts";

function buildValidManifest(): VoicePackManifest {
  return {
    rhymesSprite: {
      objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite,
      url: "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/rhymes.mp3?exp=9999999999&sig=abc",
    },
    animalsSprite: {
      objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite,
      url: "https://aaravs-little-world.example/api/voice-pack/object/assets/sfx/animals.mp3?exp=9999999999&sig=def",
    },
    p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
    p1ClipKeys: P1_VOICE_CLIP_KEYS,
    p1ClipUrls: {
      "num-1":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/p1/num-1.mp3?exp=9999999999&sig=n1",
      "num-10":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/p1/num-10.mp3?exp=9999999999&sig=n10",
      shh:
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/p1/shh.mp3?exp=9999999999&sig=shh",
      goodnight:
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/p1/goodnight.mp3?exp=9999999999&sig=ghi",
      byebye:
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/p1/byebye.mp3?exp=9999999999&sig=jkl",
      welldone:
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/p1/welldone.mp3?exp=9999999999&sig=mno",
      yay: "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/p1/yay.mp3?exp=9999999999&sig=pqr",
    },
  };
}

describe("voice manifest pack loader", () => {
  it("falls back to LOCAL_FIXTURE_PACK without fetching when device token is absent", async () => {
    const fetchSpy = vi.fn<typeof fetch>();
    const storage = { getItem: () => null };
    const loader = createDefaultPackLoader(fetchSpy, storage);

    const pack = await loader.loadPack();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(pack).toBe(LOCAL_FIXTURE_PACK);
    expect(pack.nurseryRhymes.voicePack?.rhymesSprite.url).toBeUndefined();
  });

  it("sends X-ALW-Device-Token header and hydrates signed URLs including num-1..num-10 and shh", async () => {
    const manifest = buildValidManifest();
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(manifest), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const storage = {
      getItem: (key: string) =>
        key === DEVICE_TOKEN_STORAGE_KEY ? "  tok-123  " : null,
    };

    expect(readStoredDeviceToken(storage)).toBe("tok-123");
    const loader = createDefaultPackLoader(fetchSpy, storage);
    const pack = await loader.loadPack();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(VOICE_PACK_MANIFEST_PATH, {
      credentials: "same-origin",
      headers: { [VOICE_PACK_DEVICE_TOKEN_HEADER]: "tok-123" },
    });
    expect(pack.nurseryRhymes.voicePack?.rhymesSprite.url).toBe(
      manifest.rhymesSprite.url,
    );
    expect(pack.sleepyStars.goodnightCue.voiceClipUrl).toBe(
      manifest.p1ClipUrls?.goodnight,
    );
    expect(pack.sleepyStars.shhCue?.voiceClipUrl).toBe(
      manifest.p1ClipUrls?.shh,
    );
    expect(pack.sleepyStars.countClipUrls?.[1]).toBe(
      manifest.p1ClipUrls?.["num-1"],
    );
    expect(pack.sleepyStars.countClipUrls?.[10]).toBe(
      manifest.p1ClipUrls?.["num-10"],
    );
    expect(pack.goFishing.countClipUrls?.[1]).toBe(
      manifest.p1ClipUrls?.["num-1"],
    );
    expect(pack.goFishing.countClipUrls?.[10]).toBe(
      manifest.p1ClipUrls?.["num-10"],
    );
    expect(pack.goFishing.releaseCue.voiceClipUrl).toBe(
      manifest.p1ClipUrls?.byebye,
    );
    expect(pack.memoryMatch.matchCue.voiceClipUrl).toBe(
      manifest.p1ClipUrls?.yay,
    );
  });

  it("falls back cleanly to LOCAL_FIXTURE_PACK on 401 or network error and wipes cache on 401", async () => {
    const map = new Map<string, string>([
      [DEVICE_TOKEN_STORAGE_KEY, "revoked-token"],
      [
        VOICE_MANIFEST_META_STORAGE_KEY,
        JSON.stringify({
          rhymesSprite: { objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite },
          animalsSprite: { objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite },
          p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
          p1ClipKeys: VOICE_PACK_P1_CLIP_KEYS,
        }),
      ],
    ]);
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
      removeItem: (k: string) => {
        map.delete(k);
      },
    };
    const deleted: string[] = [];
    const cacheStorage = {
      delete: async (name: string) => {
        deleted.push(name);
        return true;
      },
    } as unknown as CacheStorage;

    const unauthFetch = vi.fn<typeof fetch>(
      async () => new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
    );
    const unauthLoader = createVoiceManifestPackLoader(
      VOICE_PACK_MANIFEST_PATH,
      unauthFetch,
      {
        getDeviceToken: () => readStoredDeviceToken(storage),
        enableOfflineCache: true,
        storage,
        cacheStorage,
      },
    );
    expect(await unauthLoader.loadPack()).toBe(LOCAL_FIXTURE_PACK);
    expect(map.has(DEVICE_TOKEN_STORAGE_KEY)).toBe(false);
    expect(map.has(VOICE_MANIFEST_META_STORAGE_KEY)).toBe(false);
    expect(deleted).toEqual([VOICE_PACK_CACHE_NAME]);

    const offlineFetch = vi.fn<typeof fetch>(async () => {
      throw new Error("offline");
    });
    const offlineLoader = createVoiceManifestPackLoader(
      VOICE_PACK_MANIFEST_PATH,
      offlineFetch,
      { deviceToken: "tok-123" },
    );
    expect(await offlineLoader.loadPack()).toBe(LOCAL_FIXTURE_PACK);

    const hydrated = applyVoicePackManifest(LOCAL_FIXTURE_PACK, {
      ...buildValidManifest(),
      rhymesSprite: {
        objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite,
        url: toVoiceCacheUrl(VOICE_PACK_OBJECT_KEYS.rhymesSprite),
      },
    });
    expect(hydrated.nurseryRhymes.voicePack?.rhymesSprite.url).toBe(
      toVoiceCacheUrl(VOICE_PACK_OBJECT_KEYS.rhymesSprite),
    );
  });
});
