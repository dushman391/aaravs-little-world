export const CONTENT_PACK_SCHEMA_VERSION = 1 as const;

export type SoundEffectId =
  | "twinkle"
  | "lullaby"
  | "splash"
  | "wave"
  | "flip"
  | "sparkle"
  | "animal-chime"
  | "sea-bubble"
  | "yummy-pop";

export interface VoiceAndSoundCue {
  /** Spoken phrase used by repo-safe dev fallback or captioning */
  readonly voiceText: string;
  /** Optional signed R2 audio clip URL supplied by private content packs */
  readonly voiceClipUrl?: string;
  /** Discrete non-looping sound effect played AFTER voice finishes + pause */
  readonly soundId: SoundEffectId;
}

export interface SleepyStarItem {
  readonly index: number; // 1..10
  readonly colorName: string;
  readonly fill: string;
  readonly glow: string;
  readonly xPercent: number;
  readonly yPercent: number;
  readonly cue: VoiceAndSoundCue;
}

export type PondDepth = "shallow" | "mid" | "deep";

export interface PondFishItem {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly finColor: string;
  readonly depth: PondDepth;
  readonly yPercent: number;
  readonly startXPercent: number;
  readonly direction: 1 | -1;
  readonly speed: number;
  readonly soundId: SoundEffectId;
}

export type MemoryThemeId = "animals" | "sea" | "yummy";

export interface MemoryCardItem {
  readonly id: string;
  readonly label: string;
  readonly artKey: string;
  readonly accentColor: string;
  readonly cue: VoiceAndSoundCue;
  /** Optional animal recording key/soundId for sequenced name -> 80ms -> real animal audio */
  readonly animal?: string;
}

export interface MemoryThemePack {
  readonly id: MemoryThemeId;
  readonly label: string;
  readonly iconKey?: string;
  readonly accentColor: string;
  readonly pairs: readonly MemoryCardItem[]; // pool of items; 6 pairs sampled per round
}

export interface AudioSpriteSegment {
  readonly start: number;
  readonly dur: number;
}

export type RhymeId =
  | "twinkle"
  | "humpty"
  | "jackjill"
  | "buckle"
  | "spider"
  | "teddy"
  | "bus"
  | "headshoulders"
  | "mary"
  | "macdonald"
  | "johnny"
  | "rain";

export type RhymeNameClipId =
  | "head"
  | "shoulders"
  | "knees"
  | "toes"
  | "eyes"
  | "ears"
  | "mouth"
  | "nose"
  | "mary"
  | "lamb"
  | "school"
  | "children"
  | "cow"
  | "pig"
  | "duck"
  | "sheep"
  | "horse"
  | "macdonald"
  | "johnny"
  | "papa"
  | "sugar"
  | "yum"
  | "cat"
  | "rain";

export interface RhymeSongItem extends AudioSpriteSegment {
  readonly id: RhymeId;
  readonly label: string;
}

export interface VoiceSpriteRef {
  /** Canonical R2 object key (private content, never committed in repo). */
  readonly objectKey: string;
  /** Optional signed R2 URL hydrated when a private content pack is loaded. */
  readonly url?: string;
}

export interface AnimalSoundSpriteRef extends VoiceSpriteRef {
  /** Sprite offsets (seconds) per animal key, populated by private pack manifest. */
  readonly clips?: Readonly<Record<string, AudioSpriteSegment>>;
}

export interface VoicePackManifest {
  /** Singing + tap name clips sprite (`assets/voice/rhymes.mp3`). */
  readonly rhymesSprite: VoiceSpriteRef;
  /** Real animal recordings sprite (`assets/sfx/animals.mp3`). */
  readonly animalsSprite: AnimalSoundSpriteRef;
  /** R2 prefix for individual P1 place voice clips (`assets/voice/p1/`). */
  readonly p1ClipsPrefix: string;
  /** Optional map of logical P1 clip ID -> R2 object key (e.g. `num-1`, `goodnight`). */
  readonly p1ClipKeys?: Readonly<Record<string, string>>;
  /** Optional map of logical P1 clip ID -> signed R2 URL. */
  readonly p1ClipUrls?: Readonly<Record<string, string>>;
}

export interface NurseryRhymesPack {
  readonly rhymes: readonly RhymeSongItem[];
  readonly nameClips: Readonly<Record<RhymeNameClipId, AudioSpriteSegment>>;
  readonly voicePack?: VoicePackManifest;
}

export const VOICE_PACK_OBJECT_KEYS = {
  rhymesSprite: "assets/voice/rhymes.mp3",
  animalsSprite: "assets/sfx/animals.mp3",
  p1ClipsPrefix: "assets/voice/p1/",
} as const;

export const VOICE_PACK_MANIFEST_PATH = "/api/voice-pack/manifest" as const;
export const VOICE_PACK_OBJECT_PATH_PREFIX = "/api/voice-pack/object/" as const;
export const VOICE_PACK_DEVICE_TOKEN_HEADER = "X-ALW-Device-Token" as const;
export const VOICE_PACK_CACHE_NAME = "alw-voice-v1" as const;
export const VOICE_PACK_CACHE_PATH_PREFIX = "/__alw_voice_cache__/" as const;

export const VOICE_PACK_KV_KEYS = {
  deviceToken: "voice_pack_device_token",
  signingSecret: "voice_pack_signing_secret",
  animalClips: "voice_pack_animal_clips",
} as const;

/**
 * Canonical R2 object keys for individual P1 place voice clips (15 clips).
 * Private audio stays in R2 `aaravs-little-world-content` — never in git.
 */
export const VOICE_PACK_P1_CLIP_KEYS: Readonly<Record<string, string>> = {
  "num-1": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-1.mp3`,
  "num-2": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-2.mp3`,
  "num-3": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-3.mp3`,
  "num-4": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-4.mp3`,
  "num-5": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-5.mp3`,
  "num-6": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-6.mp3`,
  "num-7": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-7.mp3`,
  "num-8": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-8.mp3`,
  "num-9": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-9.mp3`,
  "num-10": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}num-10.mp3`,
  goodnight: `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}goodnight.mp3`,
  shh: `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}shh.mp3`,
  byebye: `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}byebye.mp3`,
  welldone: `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}welldone.mp3`,
  yay: `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}yay.mp3`,
};

/** Exact allowlist of the 17 private R2 voice pack objects (no bucket listing). */
export const VOICE_PACK_ALLOWED_OBJECT_KEYS: readonly string[] = [
  VOICE_PACK_OBJECT_KEYS.rhymesSprite,
  VOICE_PACK_OBJECT_KEYS.animalsSprite,
  ...Object.values(VOICE_PACK_P1_CLIP_KEYS),
];

export const RHYME_SPRITE_SEGMENTS: readonly RhymeSongItem[] = [
  { id: "twinkle", label: "Twinkle, Twinkle, Little Star", start: 0.0, dur: 16.68 },
  { id: "humpty", label: "Humpty Dumpty", start: 17.58, dur: 13.08 },
  { id: "jackjill", label: "Jack and Jill", start: 31.55, dur: 11.48 },
  { id: "buckle", label: "One, Two, Buckle My Shoe", start: 43.93, dur: 13.68 },
  { id: "spider", label: "Itsy-Bitsy Spider", start: 58.51, dur: 16.93 },
  { id: "teddy", label: "Teddy Bear, Teddy Bear, Turn Around", start: 76.76, dur: 24.55 },
  { id: "bus", label: "The Wheels on the Bus", start: 102.21, dur: 42.0 },
  { id: "headshoulders", label: "Head, Shoulders, Knees and Toes", start: 145.11, dur: 29.0 },
  { id: "mary", label: "Mary Had a Little Lamb", start: 188.79, dur: 45.05 },
  { id: "macdonald", label: "Old MacDonald Had a Farm", start: 234.74, dur: 90.96 },
  { id: "johnny", label: "Johnny Johnny Yes Papa", start: 345.12, dur: 36.1 },
  { id: "rain", label: "Rain, Rain, Go Away", start: 390.54, dur: 17.75 },
] as const;

export const RHYME_NAME_CLIPS: Readonly<Record<RhymeNameClipId, AudioSpriteSegment>> = {
  head: { start: 175.01, dur: 0.73 },
  shoulders: { start: 176.09, dur: 1.24 },
  knees: { start: 177.68, dur: 1.33 },
  toes: { start: 179.36, dur: 1.39 },
  eyes: { start: 181.1, dur: 2.0 },
  ears: { start: 183.45, dur: 1.02 },
  mouth: { start: 184.82, dur: 1.03 },
  nose: { start: 186.2, dur: 1.34 },
  mary: { start: 326.6, dur: 1.07 },
  lamb: { start: 328.42, dur: 1.66 },
  school: { start: 330.84, dur: 0.83 },
  children: { start: 332.42, dur: 0.97 },
  cow: { start: 334.14, dur: 0.75 },
  pig: { start: 335.64, dur: 0.89 },
  duck: { start: 337.28, dur: 0.82 },
  sheep: { start: 338.85, dur: 0.73 },
  horse: { start: 340.33, dur: 0.91 },
  macdonald: { start: 341.99, dur: 1.48 },
  johnny: { start: 382.12, dur: 0.94 },
  papa: { start: 383.63, dur: 0.97 },
  sugar: { start: 385.16, dur: 1.0 },
  yum: { start: 386.73, dur: 1.74 },
  cat: { start: 409.19, dur: 0.53 },
  rain: { start: 410.32, dur: 0.75 },
} as const;

export interface ContentPack {
  readonly schemaVersion: typeof CONTENT_PACK_SCHEMA_VERSION;
  readonly packId: string;
  readonly version: string;
  readonly locale: string;
  readonly voicePack?: VoicePackManifest;
  readonly nurseryRhymes: NurseryRhymesPack;
  readonly sleepyStars: {
    readonly stars: readonly SleepyStarItem[];
    readonly goodnightCue: VoiceAndSoundCue;
    readonly shhCue?: VoiceAndSoundCue;
    readonly countClipUrls?: Readonly<Record<number, string>>;
  };
  readonly goFishing: {
    readonly fish: readonly PondFishItem[];
    readonly countWords: readonly string[]; // 1..10
    readonly countClipUrls?: Readonly<Record<number, string>>;
    readonly releaseCue: VoiceAndSoundCue;
    readonly bucketFullCue: VoiceAndSoundCue;
  };
  readonly memoryMatch: {
    readonly themes: readonly MemoryThemePack[];
    readonly matchCue: VoiceAndSoundCue;
    readonly completeCue: VoiceAndSoundCue;
  };
}

export interface ContentPackValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
}

function isValidSpriteSegment(seg: unknown): seg is AudioSpriteSegment {
  if (!seg || typeof seg !== "object") return false;
  const s = seg as { start?: unknown; dur?: unknown };
  return (
    typeof s.start === "number" &&
    Number.isFinite(s.start) &&
    s.start >= 0 &&
    typeof s.dur === "number" &&
    Number.isFinite(s.dur) &&
    s.dur > 0
  );
}

function isSafeObjectKey(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    !value.startsWith("/") &&
    !value.includes("..") &&
    !/^[a-z]+:/i.test(value)
  );
}

function isSafeOptionalUrl(value: unknown): boolean {
  if (value === undefined) return true;
  if (typeof value !== "string" || value.length === 0) return false;
  if (value.startsWith(VOICE_PACK_CACHE_PATH_PREFIX)) {
    const suffix = value.slice(VOICE_PACK_CACHE_PATH_PREFIX.length);
    return (
      suffix.length > 0 &&
      !suffix.includes("..") &&
      !suffix.includes("\\") &&
      !suffix.includes("\0") &&
      !suffix.includes("?") &&
      !suffix.includes("#")
    );
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function validateAudioSpriteSegmentMap(
  value: unknown,
): value is Readonly<Record<string, AudioSpriteSegment>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) {
    return false;
  }
  return entries.every(([, seg]) => isValidSpriteSegment(seg));
}

export function validateVoicePackManifest(
  manifest: unknown,
): ContentPackValidationResult {
  const errors: string[] = [];
  if (!manifest || typeof manifest !== "object") {
    return { ok: false, errors: ["voicePack must be an object"] };
  }
  const m = manifest as Record<string, unknown>;
  for (const field of ["rhymesSprite", "animalsSprite"] as const) {
    const ref = m[field] as Record<string, unknown> | undefined;
    if (!ref || typeof ref !== "object") {
      errors.push(`${field} must be an object`);
      continue;
    }
    if (!isSafeObjectKey(ref.objectKey)) {
      errors.push(`${field}.objectKey must be a safe relative R2 key`);
    }
    if (!isSafeOptionalUrl(ref.url)) {
      errors.push(`${field}.url must be an http(s) URL when provided`);
    }
    if (field === "animalsSprite" && ref.clips !== undefined) {
      if (!ref.clips || typeof ref.clips !== "object") {
        errors.push("animalsSprite.clips must be a record of sprite segments");
      } else {
        for (const [k, v] of Object.entries(ref.clips as Record<string, unknown>)) {
          if (!isValidSpriteSegment(v)) {
            errors.push(`animalsSprite.clips.${k} must have finite start>=0 and dur>0`);
          }
        }
      }
    }
  }
  if (!isSafeObjectKey(m.p1ClipsPrefix)) {
    errors.push("p1ClipsPrefix must be a safe relative R2 prefix");
  }
  if (m.p1ClipUrls !== undefined) {
    if (!m.p1ClipUrls || typeof m.p1ClipUrls !== "object") {
      errors.push("p1ClipUrls must be a record of URLs");
    } else {
      for (const [k, v] of Object.entries(m.p1ClipUrls as Record<string, unknown>)) {
        if (!isSafeOptionalUrl(v) || v === undefined) {
          errors.push(`p1ClipUrls.${k} must be an http(s) URL`);
        }
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

export function validateNurseryRhymesPack(
  pack: unknown,
): ContentPackValidationResult {
  const errors: string[] = [];
  if (!pack || typeof pack !== "object") {
    return { ok: false, errors: ["nurseryRhymes pack must be an object"] };
  }
  const p = pack as {
    rhymes?: unknown;
    nameClips?: unknown;
    voicePack?: unknown;
  };
  if (!Array.isArray(p.rhymes) || p.rhymes.length !== 12) {
    errors.push("nurseryRhymes.rhymes must contain all 12 rhymes");
  } else {
    const seenIds = new Set<string>();
    for (const item of p.rhymes) {
      if (!item || typeof item !== "object") {
        errors.push("rhyme entry must be an object");
        continue;
      }
      const r = item as { id?: unknown; label?: unknown };
      if (typeof r.id !== "string" || seenIds.has(r.id)) {
        errors.push(`duplicate or invalid rhyme id: ${String(r.id)}`);
      } else {
        seenIds.add(r.id);
      }
      if (typeof r.label !== "string" || r.label.length === 0) {
        errors.push(`invalid label for rhyme: ${String(r.id)}`);
      }
      if (!isValidSpriteSegment(item)) {
        errors.push(`invalid sprite segment for rhyme: ${String(r.id)}`);
      }
    }
  }
  if (!p.nameClips || typeof p.nameClips !== "object") {
    errors.push("nurseryRhymes.nameClips must be an object");
  } else {
    const requiredKeys = Object.keys(RHYME_NAME_CLIPS);
    const record = p.nameClips as Record<string, unknown>;
    for (const key of requiredKeys) {
      if (!isValidSpriteSegment(record[key])) {
        errors.push(`missing or invalid nameClip segment: ${key}`);
      }
    }
  }
  if (p.voicePack !== undefined) {
    const vp = validateVoicePackManifest(p.voicePack);
    if (!vp.ok) errors.push(...vp.errors);
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Abstraction for loading a content pack.
 * Dev/CI uses the repo-safe local fixture pack; P2/P3 swaps in a signed-URL
 * R2 pack loader without changing any place UI or audio sequencer code.
 */
export interface ContentPackLoader {
  loadPack(packId?: string): Promise<ContentPack>;
}
