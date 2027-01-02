import {
  VOICE_PACK_MANIFEST_PATH,
  VOICE_PACK_OBJECT_KEYS,
  type VoicePackManifest,
} from "@alw/shared";
import { describe, expect, it, vi } from "vitest";
import {
  LOCAL_FIXTURE_PACK,
  P1_VOICE_CLIP_KEYS,
  applyVoicePackManifest,
  createDefaultPackLoader,
  loadVoicePackStatus,
} from "./fixturePack.ts";
import {
  VOICE_MANIFEST_META_STORAGE_KEY,
  toVoiceCacheUrl,
} from "./voiceCache.ts";

function buildValidManifest(): VoicePackManifest {
  return {
    rhymesSprite: {
      objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite,
      url: "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/rhymes.mp3?exp=9999999999&sig=abc",
    },
    animalsSprite: {
      objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite,
      url: "https://aaravs-little-world.example/api/voice-pack/object/assets/sfx/animals.mp3?exp=9999999999&sig=def",
    },
    p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
    p1ClipKeys: P1_VOICE_CLIP_KEYS,
    p1ClipUrls: {
      "num-1":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/num-1.mp3?exp=9999999999&sig=n1",
      "num-10":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/num-10.mp3?exp=9999999999&sig=n10",
      shh:
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/shh.mp3?exp=9999999999&sig=shh",
      goodnight:
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/goodnight.mp3?exp=9999999999&sig=ghi",
      byebye:
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/byebye.mp3?exp=9999999999&sig=jkl",
      welldone:
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/welldone.mp3?exp=9999999999&sig=mno",
      yay: "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/yay.mp3?exp=9999999999&sig=pqr",
      "color-yellow":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/color-yellow.mp3?exp=9999999999&sig=cyel",
      "cheer-greatjob":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/cheer-greatjob.mp3?exp=9999999999&sig=cgj",
      "cheer-hooray":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/cheer-hooray.mp3?exp=9999999999&sig=chooray",
      "card-owl":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/card-owl.mp3?exp=9999999999&sig=cowl",
      "card-elephant":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/card-elephant.mp3?exp=9999999999&sig=cele",
      "card-lemonade":
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/manoj-v1/p1/card-lemonade.mp3?exp=9999999999&sig=clem",
    },
  };
}

describe("voice manifest pack loader (no device token required)", () => {
  it("fetches manifest directly with no token header and hydrates manoj-v1 signed URLs", async () => {
    const manifest = buildValidManifest();
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(manifest), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const loader = createDefaultPackLoader(fetchSpy, { getItem: () => null });
    const pack = await loader.loadPack();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(VOICE_PACK_MANIFEST_PATH, {
      credentials: "same-origin",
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
    expect(pack.sleepyStars.colorClipUrls?.yellow).toBe(
      manifest.p1ClipUrls?.["color-yellow"],
    );
    expect(pack.sleepyStars.friendClipUrls?.owl).toBe(
      manifest.p1ClipUrls?.["card-owl"],
    );
    expect(pack.memoryMatch.cheerClipUrls?.["Yay!"]).toBe(
      manifest.p1ClipUrls?.yay,
    );
    expect(pack.memoryMatch.cheerClipUrls?.["Great job!"]).toBe(
      manifest.p1ClipUrls?.["cheer-greatjob"],
    );
    expect(pack.memoryMatch.cheerClipUrls?.["Hooray!"]).toBe(
      manifest.p1ClipUrls?.["cheer-hooray"],
    );
    const elephantCard = pack.memoryMatch.themes[0]?.pairs.find(
      (c) => c.id === "elephant",
    );
    expect(elephantCard?.cue.voiceClipUrl).toBe(
      manifest.p1ClipUrls?.["card-elephant"],
    );
    const lemonadeCard = pack.memoryMatch.themes[2]?.pairs.find(
      (c) => c.id === "lemonade",
    );
    expect(lemonadeCard?.cue.voiceClipUrl).toBe(
      manifest.p1ClipUrls?.["card-lemonade"],
    );
  });

  it("returns explicit error statuses on 503, invalid HTML, or network failures without wiping offline cache", async () => {
    const map = new Map<string, string>([
      [
        VOICE_MANIFEST_META_STORAGE_KEY,
        JSON.stringify({
          rhymesSprite: { objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite },
          animalsSprite: { objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite },
          p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
          p1ClipKeys: P1_VOICE_CLIP_KEYS,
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
    const deleteSpy = vi.fn(async () => true);
    const cacheStorage = {
      keys: async () => [],
      delete: deleteSpy,
    } as unknown as CacheStorage;

    const unavailRes = await loadVoicePackStatus(
      VOICE_PACK_MANIFEST_PATH,
      vi.fn<typeof fetch>(
        async () =>
          new Response(JSON.stringify({ error: "Service Unavailable" }), {
            status: 503,
            headers: { "Content-Type": "application/json" },
          }),
      ),
      { enableOfflineCache: true, storage, cacheStorage },
    );
    expect(unavailRes.ok).toBe(false);
    if (!unavailRes.ok) {
      expect(unavailRes.reason).toBe("unavailable");
      expect(unavailRes.status).toBe(503);
      expect(unavailRes.error).toContain("503");
    }
    expect(deleteSpy).not.toHaveBeenCalled();

    const htmlRes = await loadVoicePackStatus(
      VOICE_PACK_MANIFEST_PATH,
      vi.fn<typeof fetch>(
        async () =>
          new Response("<!doctype html>", {
            status: 200,
            headers: { "Content-Type": "text/html" },
          }),
      ),
      { enableOfflineCache: false },
    );
    expect(htmlRes.ok).toBe(false);
    if (!htmlRes.ok) {
      expect(htmlRes.reason).toBe("invalid");
    }

    const offlineRes = await loadVoicePackStatus(
      VOICE_PACK_MANIFEST_PATH,
      vi.fn<typeof fetch>(async () => {
        throw new Error("offline");
      }),
      { enableOfflineCache: false },
    );
    expect(offlineRes.ok).toBe(false);
    if (!offlineRes.ok) {
      expect(offlineRes.reason).toBe("network");
    }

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

  it("fails visibly if a 200 manifest omits rhymesSprite.url", async () => {
    const manifestWithoutUrl: VoicePackManifest = {
      rhymesSprite: { objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite },
      animalsSprite: { objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite },
      p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
    };
    const res = await loadVoicePackStatus(
      VOICE_PACK_MANIFEST_PATH,
      vi.fn<typeof fetch>(
        async () =>
          new Response(JSON.stringify(manifestWithoutUrl), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ),
      { enableOfflineCache: false },
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("invalid");
    }
  });
});
