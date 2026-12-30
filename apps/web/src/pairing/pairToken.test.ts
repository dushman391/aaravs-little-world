import {
  VOICE_PACK_CACHE_NAME,
  VOICE_PACK_DEVICE_TOKEN_HEADER,
  VOICE_PACK_OBJECT_KEYS,
  type VoicePackManifest,
} from "@alw/shared";
import { describe, expect, it, vi } from "vitest";
import {
  DEVICE_TOKEN_STORAGE_KEY,
  readStoredDeviceToken,
} from "../content/fixturePack.ts";
import { VOICE_MANIFEST_META_STORAGE_KEY } from "../content/voiceCache.ts";
import {
  describePairingError,
  pairWithToken,
  parsePairHash,
  stripPairHashFromLocation,
  unpairDevice,
} from "./pairToken.ts";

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

function makeManifest(): VoicePackManifest {
  return {
    rhymesSprite: {
      objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite,
      url: "https://example.test/api/voice-pack/object/assets/voice/rhymes.mp3?exp=9999999999&sig=abc",
    },
    animalsSprite: {
      objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite,
      url: "https://example.test/api/voice-pack/object/assets/sfx/animals.mp3?exp=9999999999&sig=def",
    },
    p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
  };
}

describe("pairToken (interim hash + /pair validation)", () => {
  it("parses and strips #pair=<token> without leaving it in the URL", () => {
    expect(parsePairHash("")).toEqual({ hasPairParam: false, token: null });
    expect(parsePairHash("#foo=bar")).toEqual({ hasPairParam: false, token: null });
    expect(parsePairHash("#pair=")).toEqual({ hasPairParam: true, token: null });
    expect(parsePairHash("#pair=abc%2B123")).toEqual({
      hasPairParam: true,
      token: "abc+123",
    });

    const replaceState = vi.fn();
    stripPairHashFromLocation(
      { pathname: "/", search: "?x=1", hash: "#pair=secret-token" },
      { replaceState, state: { ok: true } },
    );
    expect(replaceState).toHaveBeenCalledWith({ ok: true }, "", "/?x=1");

    replaceState.mockClear();
    stripPairHashFromLocation(
      { pathname: "/pair", search: "", hash: "#pair=secret&keep=yes" },
      { replaceState, state: null },
    );
    expect(replaceState).toHaveBeenCalledWith(null, "", "/pair#keep=yes");
  });

  it("validates token against manifest BEFORE storing and refuses invalid responses", async () => {
    const storage = createMemoryStorage();
    const manifest = makeManifest();

    const emptyRes = await pairWithToken("   ", { storage });
    expect(emptyRes.ok).toBe(false);
    expect(readStoredDeviceToken(storage)).toBeUndefined();

    const rejectFetch = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const badRes = await pairWithToken("wrong", {
      storage,
      fetchImpl: rejectFetch,
    });
    expect(badRes).toEqual({ ok: false, status: 401, reason: "unauthorized" });
    if (!badRes.ok) {
      expect(describePairingError(badRes)).not.toContain("wrong");
    }
    expect(readStoredDeviceToken(storage)).toBeUndefined();

    const htmlFetch = vi.fn<typeof fetch>(async () =>
      new Response("<!doctype html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      }),
    );
    const htmlRes = await pairWithToken("tok", {
      storage,
      fetchImpl: htmlFetch,
    });
    expect(htmlRes).toEqual({ ok: false, status: 200, reason: "invalid" });
    expect(readStoredDeviceToken(storage)).toBeUndefined();

    const okFetch = vi.fn<typeof fetch>(async (_url, init) => {
      const headers = init?.headers as Record<string, string>;
      expect(headers[VOICE_PACK_DEVICE_TOKEN_HEADER]).toBe("good-token");
      return new Response(JSON.stringify(manifest), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    const okRes = await pairWithToken("  good-token  ", {
      storage,
      fetchImpl: okFetch,
    });
    expect(okRes.ok).toBe(true);
    expect(storage.map.get(DEVICE_TOKEN_STORAGE_KEY)).toBe("good-token");
    expect(storage.map.get(VOICE_MANIFEST_META_STORAGE_KEY)).not.toContain("sig=");

    // Failed replacement does not wipe existing valid token
    const failReplace = await pairWithToken("bad-token", {
      storage,
      fetchImpl: rejectFetch,
    });
    expect(failReplace.ok).toBe(false);
    expect(storage.map.get(DEVICE_TOKEN_STORAGE_KEY)).toBe("good-token");

    // Unpair clears token, manifest meta, and voice cache bucket
    const deleted: string[] = [];
    const cacheStorage = {
      delete: async (name: string) => {
        deleted.push(name);
        return true;
      },
    } as unknown as CacheStorage;
    await unpairDevice({ storage, cacheStorage });
    expect(storage.map.has(DEVICE_TOKEN_STORAGE_KEY)).toBe(false);
    expect(storage.map.has(VOICE_MANIFEST_META_STORAGE_KEY)).toBe(false);
    expect(deleted).toEqual([VOICE_PACK_CACHE_NAME]);
  });
});
