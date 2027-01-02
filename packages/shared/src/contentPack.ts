import type {
  LinesPatternsPack,
  ReadWordsPack,
  WriteLettersPack,
} from "./tracingWords.ts";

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
  /** Optional map of logical extension clip ID (tracing/write/read) -> signed R2 URL. */
  readonly extClipUrls?: Readonly<Record<string, string>>;
}

export interface NurseryRhymesPack {
  readonly rhymes: readonly RhymeSongItem[];
  readonly nameClips: Readonly<Record<RhymeNameClipId, AudioSpriteSegment>>;
  readonly voicePack?: VoicePackManifest;
}

/**
 * Active versioned R2 prefix for private voice audio (Option 2 rollback layout).
 * Baymax's original pack remains untouched at `assets/voice/rhymes.mp3` and
 * `assets/voice/p1/*.mp3` so reverting this prefix restores the prior pack.
 */
export const VOICE_PACK_VERSION_PREFIX = "assets/voice/manoj-v1/" as const;

export const VOICE_PACK_OBJECT_KEYS = {
  rhymesSprite: `${VOICE_PACK_VERSION_PREFIX}rhymes.mp3`,
  animalsSprite: "assets/sfx/animals.mp3",
  p1ClipsPrefix: `${VOICE_PACK_VERSION_PREFIX}p1/`,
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
 * Canonical R2 object keys for individual P1 place voice clips (63 clips):
 * - 15 core P1 clips (`num-1`..`num-10`, `goodnight`, `shh`, `byebye`, `welldone`, `yay`)
 * - 7 Sleepy Stars colors (`color-*`)
 * - 2 Memory Match cheers (`cheer-greatjob`, `cheer-hooray`)
 * - 39 Memory Match card labels (`card-*`, also covering Sleepy Stars `owl`/`bear`/`cat`)
 * Private audio stays in R2 `aaravs-little-world-content` — never in git.
 */
export const VOICE_PACK_P1_CLIP_KEYS: Readonly<Record<string, string>> = {
  // Core 15 P1 clips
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
  // 7 Sleepy Stars colors
  "color-yellow": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}color-yellow.mp3`,
  "color-white": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}color-white.mp3`,
  "color-pink": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}color-pink.mp3`,
  "color-blue": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}color-blue.mp3`,
  "color-purple": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}color-purple.mp3`,
  "color-green": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}color-green.mp3`,
  "color-orange": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}color-orange.mp3`,
  // 2 Memory Match extra cheers
  "cheer-greatjob": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}cheer-greatjob.mp3`,
  "cheer-hooray": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}cheer-hooray.mp3`,
  // 16 Animals (also covers Sleepy Stars owl/bear/cat)
  "card-elephant": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-elephant.mp3`,
  "card-dog": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-dog.mp3`,
  "card-cat": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-cat.mp3`,
  "card-cow": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-cow.mp3`,
  "card-lion": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-lion.mp3`,
  "card-pig": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-pig.mp3`,
  "card-monkey": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-monkey.mp3`,
  "card-duck": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-duck.mp3`,
  "card-sheep": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-sheep.mp3`,
  "card-horse": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-horse.mp3`,
  "card-bear": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-bear.mp3`,
  "card-panda": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-panda.mp3`,
  "card-owl": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-owl.mp3`,
  "card-fox": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-fox.mp3`,
  "card-frog": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-frog.mp3`,
  "card-bee": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-bee.mp3`,
  // 12 Sea friends
  "card-dolphin": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-dolphin.mp3`,
  "card-whale": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-whale.mp3`,
  "card-shark": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-shark.mp3`,
  "card-crab": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-crab.mp3`,
  "card-octopus": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-octopus.mp3`,
  "card-turtle": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-turtle.mp3`,
  "card-fish": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-fish.mp3`,
  "card-starfish": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-starfish.mp3`,
  "card-jellyfish": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-jellyfish.mp3`,
  "card-squid": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-squid.mp3`,
  "card-pufferfish": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-pufferfish.mp3`,
  "card-seal": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-seal.mp3`,
  // 11 Yummy food
  "card-apple": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-apple.mp3`,
  "card-watermelon": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-watermelon.mp3`,
  "card-pineapple": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-pineapple.mp3`,
  "card-bscake": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-bscake.mp3`,
  "card-cookie": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-cookie.mp3`,
  "card-egg": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-egg.mp3`,
  "card-milk": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-milk.mp3`,
  "card-carrot": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-carrot.mp3`,
  "card-jam": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-jam.mp3`,
  "card-yogurt": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-yogurt.mp3`,
  "card-lemonade": `${VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix}card-lemonade.mp3`,
};

/** Exact allowlist of the 65 private R2 voice pack objects (no bucket listing). */
export const VOICE_PACK_ALLOWED_OBJECT_KEYS: readonly string[] = [
  VOICE_PACK_OBJECT_KEYS.rhymesSprite,
  VOICE_PACK_OBJECT_KEYS.animalsSprite,
  ...Object.values(VOICE_PACK_P1_CLIP_KEYS),
];

export const RHYME_SPRITE_SEGMENTS: readonly RhymeSongItem[] = [
  { id: "twinkle", label: "Twinkle, Twinkle, Little Star", start: 0.0, dur: 11.89 },
  { id: "humpty", label: "Humpty Dumpty", start: 12.39, dur: 8.65 },
  { id: "jackjill", label: "Jack and Jill", start: 21.54, dur: 7.94 },
  { id: "buckle", label: "One, Two, Buckle My Shoe", start: 29.98, dur: 12.37 },
  { id: "spider", label: "Itsy-Bitsy Spider", start: 42.84, dur: 12.45 },
  { id: "teddy", label: "Teddy Bear, Teddy Bear, Turn Around", start: 55.8, dur: 19.86 },
  { id: "bus", label: "The Wheels on the Bus", start: 76.15, dur: 34.62 },
  { id: "headshoulders", label: "Head, Shoulders, Knees and Toes", start: 111.27, dur: 13.01 },
  { id: "mary", label: "Mary Had a Little Lamb", start: 124.78, dur: 27.6 },
  { id: "macdonald", label: "Old MacDonald Had a Farm", start: 152.88, dur: 68.76 },
  { id: "johnny", label: "Johnny Johnny Yes Papa", start: 222.14, dur: 17.99 },
  { id: "rain", label: "Rain, Rain, Go Away", start: 240.63, dur: 8.94 },
] as const;

export const RHYME_NAME_CLIPS: Readonly<Record<RhymeNameClipId, AudioSpriteSegment>> = {
  head: { start: 250.07, dur: 0.38 },
  shoulders: { start: 250.95, dur: 0.72 },
  knees: { start: 252.17, dur: 0.5 },
  toes: { start: 253.17, dur: 0.46 },
  eyes: { start: 254.13, dur: 0.39 },
  ears: { start: 255.02, dur: 0.44 },
  mouth: { start: 255.95, dur: 0.35 },
  nose: { start: 256.81, dur: 0.42 },
  mary: { start: 257.73, dur: 0.37 },
  lamb: { start: 258.6, dur: 0.48 },
  school: { start: 259.58, dur: 0.38 },
  children: { start: 260.46, dur: 0.47 },
  cow: { start: 261.43, dur: 0.33 },
  pig: { start: 262.26, dur: 0.29 },
  duck: { start: 263.05, dur: 0.36 },
  sheep: { start: 263.91, dur: 0.41 },
  horse: { start: 264.82, dur: 0.32 },
  macdonald: { start: 265.64, dur: 0.85 },
  johnny: { start: 266.99, dur: 0.38 },
  papa: { start: 268.13, dur: 0.38 },
  sugar: { start: 269.01, dur: 0.39 },
  yum: { start: 270.12, dur: 0.34 },
  cat: { start: 270.96, dur: 0.3 },
  rain: { start: 271.76, dur: 0.6 },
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
    readonly colorClipUrls?: Readonly<Record<string, string>>;
    readonly friendClipUrls?: Readonly<Partial<Record<"owl" | "bear" | "cat", string>>>;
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
    readonly cheerClipUrls?: Readonly<Record<string, string>>;
  };
  readonly linesPatterns: LinesPatternsPack;
  readonly writeLetters: WriteLettersPack;
  readonly readWords: ReadWordsPack;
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
  if (m.extClipUrls !== undefined) {
    if (!m.extClipUrls || typeof m.extClipUrls !== "object") {
      errors.push("extClipUrls must be a record of URLs");
    } else {
      for (const [k, v] of Object.entries(m.extClipUrls as Record<string, unknown>)) {
        if (!isSafeOptionalUrl(v) || v === undefined) {
          errors.push(`extClipUrls.${k} must be an http(s) URL`);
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
