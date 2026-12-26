import {
  VOICE_PACK_DEVICE_TOKEN_HEADER,
  VOICE_PACK_MANIFEST_PATH,
  VOICE_PACK_OBJECT_KEYS,
  type VoicePackManifest,
} from "@alw/shared";
import { describe, expect, it, vi } from "vitest";
import {
  DEVICE_TOKEN_STORAGE_KEY,
  LOCAL_FIXTURE_PACK,
  P1_VOICE_CLIP_KEYS,
  createDefaultPackLoader,
  createVoiceManifestPackLoader,
  readStoredDeviceToken,
} from "./fixturePack.ts";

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

  it("sends X-ALW-Device-Token header and hydrates signed URLs when configured", async () => {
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
    expect(pack.goFishing.releaseCue.voiceClipUrl).toBe(
      manifest.p1ClipUrls?.byebye,
    );
    expect(pack.memoryMatch.matchCue.voiceClipUrl).toBe(
      manifest.p1ClipUrls?.yay,
    );
  });

  it("falls back cleanly to LOCAL_FIXTURE_PACK on 401 or network error", async () => {
    const unauthFetch = vi.fn<typeof fetch>(
      async () => new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
    );
    const unauthLoader = createVoiceManifestPackLoader(
      VOICE_PACK_MANIFEST_PATH,
      unauthFetch,
      { deviceToken: "bad-token" },
    );
    expect(await unauthLoader.loadPack()).toBe(LOCAL_FIXTURE_PACK);

    const offlineFetch = vi.fn<typeof fetch>(async () => {
      throw new Error("offline");
    });
    const offlineLoader = createVoiceManifestPackLoader(
      VOICE_PACK_MANIFEST_PATH,
      offlineFetch,
      { deviceToken: "tok-123" },
    );
    expect(await offlineLoader.loadPack()).toBe(LOCAL_FIXTURE_PACK);
  });
});
