import {
  CONTENT_PACK_SCHEMA_VERSION,
  RHYME_NAME_CLIPS,
  RHYME_SPRITE_SEGMENTS,
  VOICE_PACK_DEVICE_TOKEN_HEADER,
  VOICE_PACK_MANIFEST_PATH,
  VOICE_PACK_OBJECT_KEYS,
  VOICE_PACK_P1_CLIP_KEYS,
  validateVoicePackManifest,
  type ContentPack,
  type ContentPackLoader,
  type VoicePackManifest,
} from "@alw/shared";

import {
  clearVoicePackCache,
  isServiceWorkerControlled,
  loadOfflineVoicePackManifest,
  readCachedVoicePathSet,
  resolveVoicePackWithCache,
  saveManifestMeta,
  type StorageLike,
} from "./voiceCache.ts";

/**
 * Canonical R2 object keys for private voice content packs (uploaded separately
 * to `aaravs-little-world-content`). Zero voice URLs or files live in this repo;
 * CI/preview falls back cleanly when `url` fields are absent.
 */
export const P1_VOICE_CLIP_KEYS: Readonly<Record<string, string>> =
  VOICE_PACK_P1_CLIP_KEYS;

export const DEVICE_TOKEN_STORAGE_KEY = "alw:device-token";

export const FIXTURE_VOICE_PACK_MANIFEST: VoicePackManifest = {
  rhymesSprite: {
    objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite,
  },
  animalsSprite: {
    objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite,
  },
  p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
  p1ClipKeys: P1_VOICE_CLIP_KEYS,
};

/**
 * Repo-safe local fixture content pack matching the Muse port specs.
 * Contains ONLY original geometric art keys + text/placeholder sound cues.
 * Private family photos, real voice clips, and child data stay in R2.
 */
export const LOCAL_FIXTURE_PACK: ContentPack = {
  schemaVersion: CONTENT_PACK_SCHEMA_VERSION,
  packId: "local-fixture-en",
  version: "0.4.0",
  locale: "en-US",
  voicePack: FIXTURE_VOICE_PACK_MANIFEST,
  nurseryRhymes: {
    rhymes: RHYME_SPRITE_SEGMENTS,
    nameClips: RHYME_NAME_CLIPS,
    voicePack: FIXTURE_VOICE_PACK_MANIFEST,
  },
  sleepyStars: {
    stars: [
      {
        index: 1,
        colorName: "yellow",
        fill: "#F2D492",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 11,
        yPercent: 36,
        cue: { voiceText: "One. Yellow.", soundId: "twinkle" },
      },
      {
        index: 2,
        colorName: "white",
        fill: "#F5F0E1",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 30,
        yPercent: 15,
        cue: { voiceText: "Two. White.", soundId: "twinkle" },
      },
      {
        index: 3,
        colorName: "pink",
        fill: "#EFA8B8",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 47,
        yPercent: 26,
        cue: { voiceText: "Three. Pink.", soundId: "twinkle" },
      },
      {
        index: 4,
        colorName: "blue",
        fill: "#9CC4E4",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 62,
        yPercent: 14,
        cue: { voiceText: "Four. Blue.", soundId: "twinkle" },
      },
      {
        index: 5,
        colorName: "purple",
        fill: "#C3AEE0",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 76,
        yPercent: 30,
        cue: { voiceText: "Five. Purple.", soundId: "twinkle" },
      },
      {
        index: 6,
        colorName: "blue",
        fill: "#9CC4E4",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 22,
        yPercent: 44,
        cue: { voiceText: "Six. Blue.", soundId: "twinkle" },
      },
      {
        index: 7,
        colorName: "yellow",
        fill: "#F2D492",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 40,
        yPercent: 52,
        cue: { voiceText: "Seven. Yellow.", soundId: "twinkle" },
      },
      {
        index: 8,
        colorName: "green",
        fill: "#A8D8B9",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 57,
        yPercent: 44,
        cue: { voiceText: "Eight. Green.", soundId: "twinkle" },
      },
      {
        index: 9,
        colorName: "pink",
        fill: "#EFA8B8",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 70,
        yPercent: 58,
        cue: { voiceText: "Nine. Pink.", soundId: "twinkle" },
      },
      {
        index: 10,
        colorName: "orange",
        fill: "#F0BE8A",
        glow: "rgba(255, 226, 150, 0.85)",
        xPercent: 88,
        yPercent: 50,
        cue: { voiceText: "Ten. Orange.", soundId: "twinkle" },
      },
    ],
    goodnightCue: {
      voiceText: "Goodnight.",
      soundId: "lullaby",
    },
    shhCue: {
      voiceText: "Shh.",
      soundId: "lullaby",
    },
  },
  goFishing: {
    fish: [
      {
        id: "fish-1",
        name: "Tangerine Fish",
        color: "#F28C3C",
        finColor: "#D96C1E",
        depth: "shallow",
        yPercent: 40,
        startXPercent: 18,
        direction: 1,
        speed: 4.2,
        soundId: "splash",
      },
      {
        id: "fish-2",
        name: "Teal Fish",
        color: "#2A9D8F",
        finColor: "#1D7A6E",
        depth: "shallow",
        yPercent: 46,
        startXPercent: 54,
        direction: -1,
        speed: 3.6,
        soundId: "splash",
      },
      {
        id: "fish-3",
        name: "Pink Fish",
        color: "#F28BA8",
        finColor: "#D95F8E",
        depth: "shallow",
        yPercent: 44,
        startXPercent: 82,
        direction: -1,
        speed: 4.5,
        soundId: "sea-bubble",
      },
      {
        id: "fish-4",
        name: "Green Fish",
        color: "#57B84B",
        finColor: "#3E9440",
        depth: "mid",
        yPercent: 58,
        startXPercent: 25,
        direction: 1,
        speed: 3.2,
        soundId: "splash",
      },
      {
        id: "fish-5",
        name: "Coral Fish",
        color: "#E4573D",
        finColor: "#C93B2E",
        depth: "mid",
        yPercent: 64,
        startXPercent: 60,
        direction: -1,
        speed: 3.8,
        soundId: "sea-bubble",
      },
      {
        id: "fish-6",
        name: "Purple Fish",
        color: "#8E6BC8",
        finColor: "#6F4FA8",
        depth: "mid",
        yPercent: 61,
        startXPercent: 85,
        direction: -1,
        speed: 3.4,
        soundId: "splash",
      },
      {
        id: "fish-7",
        name: "Gold Fish",
        color: "#F6B93B",
        finColor: "#E09A26",
        depth: "deep",
        yPercent: 77,
        startXPercent: 20,
        direction: 1,
        speed: 2.9,
        soundId: "sea-bubble",
      },
      {
        id: "fish-8",
        name: "Blue Fish",
        color: "#3E7CB1",
        finColor: "#2A5C8A",
        depth: "deep",
        yPercent: 82,
        startXPercent: 52,
        direction: 1,
        speed: 2.6,
        soundId: "splash",
      },
      {
        id: "fish-9",
        name: "Berry Fish",
        color: "#E86AA8",
        finColor: "#C44A86",
        depth: "deep",
        yPercent: 79,
        startXPercent: 78,
        direction: -1,
        speed: 3.1,
        soundId: "sparkle",
      },
    ],
    countWords: [
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
    ],
    releaseCue: {
      voiceText: "Bye bye, see you soon!",
      soundId: "wave",
    },
    bucketFullCue: {
      voiceText: "Well done!",
      soundId: "sparkle",
    },
  },
  memoryMatch: {
    themes: [
      {
        id: "animals",
        label: "Animals",
        iconKey: "elephant",
        accentColor: "#E4573D",
        pairs: [
          {
            id: "elephant",
            label: "Elephant",
            artKey: "elephant",
            accentColor: "#8D99AE",
            animal: "elephant",
            cue: { voiceText: "Elephant", soundId: "animal-chime" },
          },
          {
            id: "dog",
            label: "Dog",
            artKey: "dog",
            accentColor: "#C98A55",
            animal: "dog",
            cue: { voiceText: "Dog", soundId: "animal-chime" },
          },
          {
            id: "cat",
            label: "Cat",
            artKey: "cat",
            accentColor: "#E39B71",
            animal: "cat",
            cue: { voiceText: "Cat", soundId: "animal-chime" },
          },
          {
            id: "cow",
            label: "Cow",
            artKey: "cow",
            accentColor: "#F5F0E1",
            animal: "cow",
            cue: { voiceText: "Cow", soundId: "animal-chime" },
          },
          {
            id: "lion",
            label: "Lion",
            artKey: "lion",
            accentColor: "#F6B93B",
            animal: "lion",
            cue: { voiceText: "Lion", soundId: "animal-chime" },
          },
          {
            id: "pig",
            label: "Pig",
            artKey: "pig",
            accentColor: "#F4A4B8",
            animal: "pig",
            cue: { voiceText: "Pig", soundId: "animal-chime" },
          },
          {
            id: "monkey",
            label: "Monkey",
            artKey: "monkey",
            accentColor: "#9A6A44",
            animal: "monkey",
            cue: { voiceText: "Monkey", soundId: "animal-chime" },
          },
          {
            id: "duck",
            label: "Duck",
            artKey: "duck",
            accentColor: "#FFD93D",
            animal: "duck",
            cue: { voiceText: "Duck", soundId: "animal-chime" },
          },
          {
            id: "sheep",
            label: "Sheep",
            artKey: "sheep",
            accentColor: "#F4EFE6",
            animal: "sheep",
            cue: { voiceText: "Sheep", soundId: "animal-chime" },
          },
          {
            id: "horse",
            label: "Horse",
            artKey: "horse",
            accentColor: "#8A5A3B",
            animal: "horse",
            cue: { voiceText: "Horse", soundId: "animal-chime" },
          },
          {
            id: "bear",
            label: "Bear",
            artKey: "bear",
            accentColor: "#8C5E3C",
            animal: "bear",
            cue: { voiceText: "Bear", soundId: "animal-chime" },
          },
          {
            id: "panda",
            label: "Panda",
            artKey: "panda",
            accentColor: "#F5F5F0",
            animal: "panda",
            cue: { voiceText: "Panda", soundId: "animal-chime" },
          },
          {
            id: "owl",
            label: "Owl",
            artKey: "owl",
            accentColor: "#7D6B91",
            animal: "owl",
            cue: { voiceText: "Owl", soundId: "animal-chime" },
          },
          {
            id: "fox",
            label: "Fox",
            artKey: "fox",
            accentColor: "#E67E45",
            animal: "fox",
            cue: { voiceText: "Fox", soundId: "animal-chime" },
          },
          {
            id: "frog",
            label: "Frog",
            artKey: "frog",
            accentColor: "#57B84B",
            animal: "frog",
            cue: { voiceText: "Frog", soundId: "animal-chime" },
          },
          {
            id: "bee",
            label: "Bee",
            artKey: "bee",
            accentColor: "#FFD93D",
            animal: "bee",
            cue: { voiceText: "Bee", soundId: "animal-chime" },
          },
        ],
      },
      {
        id: "sea",
        label: "Sea friends",
        iconKey: "dolphin",
        accentColor: "#3E7CB1",
        pairs: [
          {
            id: "dolphin",
            label: "Dolphin",
            artKey: "dolphin",
            accentColor: "#5FA8D3",
            cue: { voiceText: "Dolphin", soundId: "sea-bubble" },
          },
          {
            id: "whale",
            label: "Whale",
            artKey: "whale",
            accentColor: "#3E7CB1",
            cue: { voiceText: "Whale", soundId: "sea-bubble" },
          },
          {
            id: "shark",
            label: "Shark",
            artKey: "shark",
            accentColor: "#6C889C",
            cue: { voiceText: "Shark", soundId: "sea-bubble" },
          },
          {
            id: "crab",
            label: "Crab",
            artKey: "crab",
            accentColor: "#E4573D",
            cue: { voiceText: "Crab", soundId: "sea-bubble" },
          },
          {
            id: "octopus",
            label: "Octopus",
            artKey: "octopus",
            accentColor: "#9B72CF",
            cue: { voiceText: "Octopus", soundId: "sea-bubble" },
          },
          {
            id: "turtle",
            label: "Turtle",
            artKey: "turtle",
            accentColor: "#3F9D63",
            cue: { voiceText: "Turtle", soundId: "sea-bubble" },
          },
          {
            id: "fish",
            label: "Fish",
            artKey: "fish",
            accentColor: "#F28C3C",
            cue: { voiceText: "Fish", soundId: "sea-bubble" },
          },
          {
            id: "starfish",
            label: "Starfish",
            artKey: "starfish",
            accentColor: "#F2843B",
            cue: { voiceText: "Starfish", soundId: "sea-bubble" },
          },
          {
            id: "jellyfish",
            label: "Jellyfish",
            artKey: "jellyfish",
            accentColor: "#E88DB8",
            cue: { voiceText: "Jellyfish", soundId: "sea-bubble" },
          },
          {
            id: "squid",
            label: "Squid",
            artKey: "squid",
            accentColor: "#EE7E99",
            cue: { voiceText: "Squid", soundId: "sea-bubble" },
          },
          {
            id: "pufferfish",
            label: "Pufferfish",
            artKey: "pufferfish",
            accentColor: "#F4C95D",
            cue: { voiceText: "Pufferfish", soundId: "sea-bubble" },
          },
          {
            id: "seal",
            label: "Seal",
            artKey: "seal",
            accentColor: "#99A9B5",
            cue: { voiceText: "Seal", soundId: "sea-bubble" },
          },
        ],
      },
      {
        id: "yummy",
        label: "Yummy food",
        iconKey: "apple",
        accentColor: "#57B84B",
        pairs: [
          {
            id: "apple",
            label: "Apple",
            artKey: "apple",
            accentColor: "#E4573D",
            cue: { voiceText: "Apple", soundId: "yummy-pop" },
          },
          {
            id: "watermelon",
            label: "Watermelon",
            artKey: "watermelon",
            accentColor: "#3F9D63",
            cue: { voiceText: "Watermelon", soundId: "yummy-pop" },
          },
          {
            id: "pineapple",
            label: "Pineapple",
            artKey: "pineapple",
            accentColor: "#F6B93B",
            cue: { voiceText: "Pineapple", soundId: "yummy-pop" },
          },
          {
            id: "bscake",
            label: "Cake",
            artKey: "bscake",
            accentColor: "#F4A4B8",
            cue: { voiceText: "Cake", soundId: "yummy-pop" },
          },
          {
            id: "cookie",
            label: "Cookie",
            artKey: "cookie",
            accentColor: "#C88E56",
            cue: { voiceText: "Cookie", soundId: "yummy-pop" },
          },
          {
            id: "egg",
            label: "Egg",
            artKey: "egg",
            accentColor: "#FFF8EC",
            cue: { voiceText: "Egg", soundId: "yummy-pop" },
          },
          {
            id: "milk",
            label: "Milk",
            artKey: "milk",
            accentColor: "#EAF4FF",
            cue: { voiceText: "Milk", soundId: "yummy-pop" },
          },
          {
            id: "carrot",
            label: "Carrot",
            artKey: "carrot",
            accentColor: "#F28C3C",
            cue: { voiceText: "Carrot", soundId: "yummy-pop" },
          },
          {
            id: "jam",
            label: "Jam",
            artKey: "jam",
            accentColor: "#C93B4E",
            cue: { voiceText: "Jam", soundId: "yummy-pop" },
          },
          {
            id: "yogurt",
            label: "Yogurt",
            artKey: "yogurt",
            accentColor: "#F9D6DF",
            cue: { voiceText: "Yogurt", soundId: "yummy-pop" },
          },
          {
            id: "lemonade",
            label: "Lemonade",
            artKey: "lemonade",
            accentColor: "#FFE066",
            cue: { voiceText: "Lemonade", soundId: "yummy-pop" },
          },
        ],
      },
    ],
    matchCue: {
      voiceText: "Yay!",
      soundId: "sparkle",
    },
    completeCue: {
      voiceText: "Well done!",
      soundId: "sparkle",
    },
  },
};

export const localFixturePackLoader: ContentPackLoader = {
  async loadPack(): Promise<ContentPack> {
    return LOCAL_FIXTURE_PACK;
  },
};

/**
 * Hydrates a base ContentPack with signed R2 voice URLs from a manifest object
 * (fetched by P2/P3 signed-URL loader), falling back cleanly to fixture mode
 * whenever the voice manifest is absent or fails validation.
 */
export function applyVoicePackManifest(
  base: ContentPack,
  manifest: unknown,
): ContentPack {
  const result = validateVoicePackManifest(manifest);
  if (!result.ok) {
    return base;
  }
  const voicePack = manifest as VoicePackManifest;
  const p1Urls = voicePack.p1ClipUrls;
  const countClipUrls: Record<number, string> = {};
  if (p1Urls) {
    for (let i = 1; i <= 10; i += 1) {
      const url = p1Urls[`num-${i}`];
      if (url) {
        countClipUrls[i] = url;
      }
    }
  }
  const hasCountClips = Object.keys(countClipUrls).length > 0;
  const baseShhCue = base.sleepyStars.shhCue ?? {
    voiceText: "Shh.",
    soundId: "lullaby" as const,
  };
  return {
    ...base,
    voicePack,
    nurseryRhymes: {
      ...base.nurseryRhymes,
      voicePack,
    },
    sleepyStars: {
      ...base.sleepyStars,
      goodnightCue: p1Urls?.goodnight
        ? { ...base.sleepyStars.goodnightCue, voiceClipUrl: p1Urls.goodnight }
        : base.sleepyStars.goodnightCue,
      shhCue: p1Urls?.shh
        ? { ...baseShhCue, voiceClipUrl: p1Urls.shh }
        : baseShhCue,
      ...(hasCountClips ? { countClipUrls } : {}),
    },
    goFishing: {
      ...base.goFishing,
      ...(hasCountClips ? { countClipUrls } : {}),
      releaseCue: p1Urls?.byebye
        ? { ...base.goFishing.releaseCue, voiceClipUrl: p1Urls.byebye }
        : base.goFishing.releaseCue,
      bucketFullCue: p1Urls?.welldone
        ? { ...base.goFishing.bucketFullCue, voiceClipUrl: p1Urls.welldone }
        : base.goFishing.bucketFullCue,
    },
    memoryMatch: {
      ...base.memoryMatch,
      matchCue: p1Urls?.yay
        ? { ...base.memoryMatch.matchCue, voiceClipUrl: p1Urls.yay }
        : base.memoryMatch.matchCue,
      completeCue: p1Urls?.welldone
        ? { ...base.memoryMatch.completeCue, voiceClipUrl: p1Urls.welldone }
        : base.memoryMatch.completeCue,
    },
  };
}

export interface VoiceManifestPackLoaderOptions {
  /** Shared device token sent on manifest requests until P2 pairing ships. */
  readonly deviceToken?: string;
  /** Optional lazy token reader evaluated at load time (e.g. from localStorage). */
  readonly getDeviceToken?: () => string | undefined;
  /** Custom header name (defaults to `X-ALW-Device-Token`). */
  readonly deviceTokenHeader?: string;
  /**
   * When true, skip network fetch and return LOCAL_FIXTURE_PACK immediately if
   * no device token is present (avoids noisy 401s in CI, previews, and fresh browsers).
   */
  readonly requireDeviceToken?: boolean;
  /** Enable Cache Storage hydration/offline fallback keyed by logical objectKey. */
  readonly enableOfflineCache?: boolean;
  /** Optional storage override for metadata persistence in tests. */
  readonly storage?: StorageLike | null | undefined;
  /** Optional CacheStorage override for tests. */
  readonly cacheStorage?: CacheStorage | null | undefined;
  /** Invoked when a valid online manifest is received (used to warm Cache Storage). */
  readonly onManifestLoaded?: ((manifest: VoicePackManifest) => void) | undefined;
}

export type ManifestValidationResult =
  | { readonly ok: true; readonly manifest: VoicePackManifest }
  | {
      readonly ok: false;
      readonly status: number | null;
      readonly reason: "unauthorized" | "unavailable" | "invalid" | "network";
    };

export function readStoredDeviceToken(
  storage?: Pick<Storage, "getItem"> | null,
): string | undefined {
  try {
    const store =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    const raw = store?.getItem(DEVICE_TOKEN_STORAGE_KEY)?.trim();
    return raw ? raw : undefined;
  } catch {
    return undefined;
  }
}

export function writeStoredDeviceToken(
  token: string,
  storage?: Partial<Pick<Storage, "setItem">> | null,
): boolean {
  const trimmed = token.trim();
  if (!trimmed) {
    return false;
  }
  try {
    const store =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    if (!store?.setItem) {
      return false;
    }
    store.setItem(DEVICE_TOKEN_STORAGE_KEY, trimmed);
    return true;
  } catch {
    return false;
  }
}

export function clearStoredDeviceToken(
  storage?: Partial<Pick<Storage, "removeItem">> | null,
): void {
  try {
    const store =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    store?.removeItem?.(DEVICE_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export async function fetchAndValidateVoiceManifest(
  manifestUrl: string,
  token?: string,
  fetchImpl: typeof fetch = fetch,
  deviceTokenHeader: string = VOICE_PACK_DEVICE_TOKEN_HEADER,
): Promise<ManifestValidationResult> {
  try {
    const headers: Record<string, string> = {};
    const trimmed = token?.trim();
    if (trimmed) {
      headers[deviceTokenHeader] = trimmed;
    }
    const res = await fetchImpl(manifestUrl, {
      credentials: "same-origin",
      ...(Object.keys(headers).length > 0 ? { headers } : {}),
    });
    if (res.status === 401 || res.status === 403) {
      return { ok: false, status: res.status, reason: "unauthorized" };
    }
    if (!res.ok) {
      return { ok: false, status: res.status, reason: "unavailable" };
    }
    const contentType = res.headers.get("Content-Type")?.toLowerCase() ?? "";
    if (contentType && !contentType.includes("json")) {
      return { ok: false, status: res.status, reason: "invalid" };
    }
    const manifest = (await res.json()) as unknown;
    if (!validateVoicePackManifest(manifest).ok) {
      return { ok: false, status: res.status, reason: "invalid" };
    }
    return { ok: true, manifest: manifest as VoicePackManifest };
  } catch {
    return { ok: false, status: null, reason: "network" };
  }
}

/**
 * Optional manifest-URL loader used when a signed R2 voice manifest endpoint is
 * configured. Falls back cleanly to LOCAL_FIXTURE_PACK when absent, unconfigured,
 * unauthorized, or offline without cached voice assets.
 */
export function createVoiceManifestPackLoader(
  manifestUrl?: string,
  fetchImpl: typeof fetch = fetch,
  options: VoiceManifestPackLoaderOptions = {},
): ContentPackLoader {
  return {
    async loadPack(): Promise<ContentPack> {
      if (!manifestUrl) {
        return LOCAL_FIXTURE_PACK;
      }
      const token = (options.deviceToken ?? options.getDeviceToken?.())?.trim();
      if (options.requireDeviceToken && !token) {
        return LOCAL_FIXTURE_PACK;
      }

      const result = await fetchAndValidateVoiceManifest(
        manifestUrl,
        token,
        fetchImpl,
        options.deviceTokenHeader ?? VOICE_PACK_DEVICE_TOKEN_HEADER,
      );

      if (result.ok) {
        let resolved = result.manifest;
        if (options.enableOfflineCache) {
          saveManifestMeta(result.manifest, options.storage);
          if (isServiceWorkerControlled()) {
            const cachedPaths = await readCachedVoicePathSet(
              options.cacheStorage,
            );
            resolved = resolveVoicePackWithCache(
              result.manifest,
              cachedPaths,
              true,
            );
          }
          options.onManifestLoaded?.(result.manifest);
        }
        return applyVoicePackManifest(LOCAL_FIXTURE_PACK, resolved);
      }

      if (result.reason === "unauthorized") {
        // Token revoked or rotated: wipe local voice cache and fail closed.
        if (options.enableOfflineCache) {
          if (!options.deviceToken) {
            clearStoredDeviceToken(options.storage);
          }
          await clearVoicePackCache({
            storage: options.storage,
            cacheStorage: options.cacheStorage,
          });
        }
        return LOCAL_FIXTURE_PACK;
      }

      if (
        options.enableOfflineCache &&
        (result.reason === "network" || result.reason === "unavailable")
      ) {
        const cachedManifest = await loadOfflineVoicePackManifest({
          storage: options.storage,
          cacheStorage: options.cacheStorage,
        });
        if (cachedManifest) {
          return applyVoicePackManifest(LOCAL_FIXTURE_PACK, cachedManifest);
        }
      }

      return LOCAL_FIXTURE_PACK;
    },
  };
}

export function createDefaultPackLoader(
  fetchImpl: typeof fetch = fetch,
  storage?: StorageLike | null,
  options?: Pick<
    VoiceManifestPackLoaderOptions,
    "cacheStorage" | "enableOfflineCache" | "onManifestLoaded"
  >,
): ContentPackLoader {
  return createVoiceManifestPackLoader(VOICE_PACK_MANIFEST_PATH, fetchImpl, {
    getDeviceToken: () => readStoredDeviceToken(storage),
    requireDeviceToken: true,
    enableOfflineCache: options?.enableOfflineCache ?? true,
    ...(storage !== undefined ? { storage } : {}),
    ...(options?.cacheStorage !== undefined
      ? { cacheStorage: options.cacheStorage }
      : {}),
    ...(options?.onManifestLoaded !== undefined
      ? { onManifestLoaded: options.onManifestLoaded }
      : {}),
  });
}
