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

export interface ContentPack {
  readonly schemaVersion: typeof CONTENT_PACK_SCHEMA_VERSION;
  readonly packId: string;
  readonly version: string;
  readonly locale: string;
  readonly sleepyStars: {
    readonly stars: readonly SleepyStarItem[];
    readonly goodnightCue: VoiceAndSoundCue;
  };
  readonly goFishing: {
    readonly fish: readonly PondFishItem[];
    readonly countWords: readonly string[]; // 1..10
    readonly releaseCue: VoiceAndSoundCue;
    readonly bucketFullCue: VoiceAndSoundCue;
  };
  readonly memoryMatch: {
    readonly themes: readonly MemoryThemePack[];
    readonly matchCue: VoiceAndSoundCue;
    readonly completeCue: VoiceAndSoundCue;
  };
}

/**
 * Abstraction for loading a content pack.
 * Dev/CI uses the repo-safe local fixture pack; P2/P3 swaps in a signed-URL
 * R2 pack loader without changing any place UI or audio sequencer code.
 */
export interface ContentPackLoader {
  loadPack(packId?: string): Promise<ContentPack>;
}
