import type {
  AudioSpriteSegment,
  NurseryRhymesPack,
  RhymeId,
  RhymeNameClipId,
  RhymeSongItem,
} from "@alw/shared";

export type RhymeTapAudioMode =
  | "none"
  | "duck"
  | "pause_name_animal_resume"
  | "pause_name_resume";

export interface RhymeAudioTraceEntry {
  readonly kind:
    | "song_start"
    | "song_pause"
    | "song_resume"
    | "song_end"
    | "song_stop"
    | "duck_start"
    | "duck_end"
    | "name_start"
    | "name_end"
    | "animal_start"
    | "animal_end";
  readonly detail: string;
  readonly volume?: number;
  readonly mode?: RhymeTapAudioMode;
}

export interface RhymeSpriteDriver {
  readonly isFixtureFallback: boolean;
  playSong(segment: RhymeSongItem, volume: number): void;
  pauseSong(): void;
  resumeSong(volume: number): void;
  setSongVolume(volume: number): void;
  getSongCurrentTime(): number;
  playNameClip(clip: AudioSpriteSegment, volume: number): void;
  pauseNameClip(): void;
  playAnimalRecording(
    animal: string,
    onDone: () => void,
    volume: number,
  ): boolean;
  stopAnimalRecording(): void;
}

/**
 * Browser `<audio>` driver for private R2 voice sprite packs (`rhymes.mp3` on
 * two elements: song + nameAudio; plus `animals.mp3` for real animal answers).
 */
export function createBrowserRhymeDriver(
  rhymesSpriteUrl: string,
  animalsSpriteUrl?: string,
  animalClips?: Readonly<Record<string, AudioSpriteSegment>>,
): RhymeSpriteDriver {
  const songAudio = new Audio(rhymesSpriteUrl);
  songAudio.preload = "auto";
  songAudio.loop = false;

  const nameAudio = new Audio(rhymesSpriteUrl);
  nameAudio.preload = "auto";
  nameAudio.loop = false;

  const animalAudio = animalsSpriteUrl ? new Audio(animalsSpriteUrl) : null;
  if (animalAudio) {
    animalAudio.preload = "auto";
    animalAudio.loop = false;
  }

  let animalTimer: ReturnType<typeof setTimeout> | null = null;
  let animalToken = 0;

  const clearAnimal = () => {
    animalToken += 1;
    if (animalTimer !== null) {
      clearTimeout(animalTimer);
      animalTimer = null;
    }
    if (animalAudio) {
      try {
        animalAudio.pause();
      } catch {
        // Ignore teardown errors
      }
    }
  };

  return {
    isFixtureFallback: false,
    playSong(segment, volume) {
      songAudio.volume = volume;
      songAudio.muted = false;
      try {
        songAudio.pause();
        songAudio.currentTime = segment.start;
      } catch {
        // Ignore seek errors before metadata loads
      }
      const p = songAudio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => undefined);
      }
    },
    pauseSong() {
      try {
        songAudio.pause();
      } catch {
        // Ignore pause errors
      }
    },
    resumeSong(volume) {
      songAudio.volume = volume;
      songAudio.muted = false;
      const p = songAudio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => undefined);
      }
    },
    setSongVolume(volume) {
      songAudio.volume = volume;
    },
    getSongCurrentTime() {
      return songAudio.currentTime || 0;
    },
    playNameClip(clip, volume) {
      nameAudio.volume = volume;
      nameAudio.muted = false;
      try {
        nameAudio.pause();
        nameAudio.currentTime = clip.start;
      } catch {
        // Ignore seek errors
      }
      const p = nameAudio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => undefined);
      }
    },
    pauseNameClip() {
      try {
        nameAudio.pause();
      } catch {
        // Ignore pause errors
      }
    },
    playAnimalRecording(animal, onDone, volume) {
      const seg = animalClips?.[animal];
      if (!animalAudio || !seg) {
        return false;
      }
      clearAnimal();
      const myToken = animalToken;
      animalAudio.volume = volume;
      animalAudio.muted = false;
      try {
        animalAudio.currentTime = seg.start;
      } catch {
        // Ignore seek errors
      }
      const p = animalAudio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (myToken === animalToken) onDone();
        });
      }
      animalTimer = setTimeout(() => {
        if (myToken !== animalToken) return;
        animalTimer = null;
        try {
          animalAudio.pause();
        } catch {
          // Ignore pause errors
        }
        onDone();
      }, seg.dur * 1000);
      return true;
    },
    stopAnimalRecording() {
      clearAnimal();
    },
  };
}

/**
 * Repo-safe virtual-clock driver used in CI/preview when no private R2 voice
 * sprite URL is loaded. Makes zero network requests and zero 404 errors while
 * preserving exact song progress, pause/resume offset, and ducking semantics.
 */
export function createFixtureRhymeDriver(now: () => number = () => performance.now()): RhymeSpriteDriver {
  let activeSeg: RhymeSongItem | null = null;
  let playing = false;
  let anchorTimeMs = 0;
  let offsetSec = 0;

  return {
    isFixtureFallback: true,
    playSong(segment) {
      activeSeg = segment;
      playing = true;
      offsetSec = 0;
      anchorTimeMs = now();
    },
    pauseSong() {
      if (playing && activeSeg) {
        offsetSec += Math.max(0, (now() - anchorTimeMs) / 1000);
        playing = false;
      }
    },
    resumeSong() {
      if (!playing && activeSeg) {
        playing = true;
        anchorTimeMs = now();
      }
    },
    setSongVolume() {
      // Tracked in controller state
    },
    getSongCurrentTime() {
      if (!activeSeg) return 0;
      const elapsed = playing
        ? offsetSec + Math.max(0, (now() - anchorTimeMs) / 1000)
        : offsetSec;
      return activeSeg.start + Math.min(activeSeg.dur, elapsed);
    },
    playNameClip() {
      // Silent fixture fallback — zero robotic TTS, zero missing-asset requests
    },
    pauseNameClip() {
      // Silent fixture fallback
    },
    playAnimalRecording() {
      // Per spec: "If no recording, resume immediately."
      return false;
    },
    stopAnimalRecording() {
      // No-op in fixture mode
    },
  };
}

export interface RhymeAudioControllerOptions {
  readonly pack: NurseryRhymesPack;
  readonly driver?: RhymeSpriteDriver;
  readonly isSoundOn: () => boolean;
  readonly stopGlobalAudio: () => void;
  readonly onStateChange?: (rhymeId: RhymeId | null) => void;
  readonly setTimer?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  readonly clearTimer?: (id: ReturnType<typeof setTimeout>) => void;
  readonly setInt?: (fn: () => void, ms: number) => ReturnType<typeof setInterval>;
  readonly clearInt?: (id: ReturnType<typeof setInterval>) => void;
}

/**
 * Exact audio sequencer contract from docs/port-specs/nursery-rhymes-part1.md:
 * - Three tap modes: duck-to-35%, pause->name->animal->resume, pause->name->resume
 * - Latest tap wins via nameToken & animalTapToken
 * - stopRhyme() clears interval, timer, bumps both tokens, stops animal sound,
 *   pauses both audio elements, restores song volume, clears current
 * - End check every 200ms: currentTime >= start + dur - 0.05 -> finalP = 1, stop
 */
export class RhymeAudioController {
  private readonly pack: NurseryRhymesPack;
  private readonly driver: RhymeSpriteDriver;
  private readonly isSoundOn: () => boolean;
  private readonly stopGlobalAudio: () => void;
  private readonly onStateChange: ((rhymeId: RhymeId | null) => void) | undefined;
  private readonly setTimer: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  private readonly clearTimer: (id: ReturnType<typeof setTimeout>) => void;
  private readonly setInt: (fn: () => void, ms: number) => ReturnType<typeof setInterval>;
  private readonly clearInt: (id: ReturnType<typeof setInterval>) => void;

  private softer = false;
  private current: RhymeSongItem | null = null;
  private finalP = 0;
  private songVolume = 1;
  private songPausedForTap = false;
  private activeMode: RhymeTapAudioMode = "none";
  private timer: ReturnType<typeof setInterval> | null = null;
  private nameTimer: ReturnType<typeof setTimeout> | null = null;
  private nameToken = 0;
  private animalTapToken = 0;
  private stopCount = 0;
  private readonly trace: RhymeAudioTraceEntry[] = [];

  constructor(options: RhymeAudioControllerOptions) {
    this.pack = options.pack;
    this.isSoundOn = options.isSoundOn;
    this.stopGlobalAudio = options.stopGlobalAudio;
    this.onStateChange = options.onStateChange;
    this.setTimer = options.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = options.clearTimer ?? ((id) => clearTimeout(id));
    this.setInt = options.setInt ?? ((fn, ms) => setInterval(fn, ms));
    this.clearInt = options.clearInt ?? ((id) => clearInterval(id));

    if (options.driver) {
      this.driver = options.driver;
    } else {
      const spriteUrl = options.pack.voicePack?.rhymesSprite.url;
      if (spriteUrl && typeof Audio !== "undefined") {
        this.driver = createBrowserRhymeDriver(
          spriteUrl,
          options.pack.voicePack?.animalsSprite.url,
          options.pack.voicePack?.animalsSprite.clips,
        );
      } else {
        this.driver = createFixtureRhymeDriver();
      }
    }
  }

  public isUsingFixtureFallback(): boolean {
    return this.driver.isFixtureFallback;
  }

  public baseVol(): number {
    return this.softer ? 0.75 : 1;
  }

  public isSofter(): boolean {
    return this.softer;
  }

  public toggleSofter(): boolean {
    this.softer = !this.softer;
    const target = this.activeMode === "duck" ? this.baseVol() * 0.35 : this.baseVol();
    this.songVolume = target;
    this.driver.setSongVolume(target);
    return this.softer;
  }

  public getCurrentId(): RhymeId | null {
    return this.current?.id ?? null;
  }

  public isPlaying(): boolean {
    return this.current !== null;
  }

  public isSongPausedForTap(): boolean {
    return this.songPausedForTap;
  }

  public getSongVolume(): number {
    return this.songVolume;
  }

  public getActiveTapMode(): RhymeTapAudioMode {
    return this.activeMode;
  }

  public getStopCount(): number {
    return this.stopCount;
  }

  public getTrace(): readonly RhymeAudioTraceEntry[] {
    return this.trace;
  }

  public clearTrace(): void {
    this.trace.length = 0;
  }

  public progress(): number {
    if (!this.current) return this.finalP;
    return Math.max(
      0,
      Math.min(1, (this.driver.getSongCurrentTime() - this.current.start) / this.current.dur),
    );
  }

  public resetFinalP(p = 0): void {
    this.finalP = p;
  }

  public playRhyme(id: RhymeId): void {
    const seg = this.pack.rhymes.find((r) => r.id === id);
    if (!seg) return;

    this.stopRhyme();
    this.stopGlobalAudio();

    if (!this.isSoundOn()) {
      this.finalP = 0;
      this.onStateChange?.(null);
      return;
    }

    this.current = seg;
    this.finalP = 0;
    this.songPausedForTap = false;
    this.activeMode = "none";
    this.songVolume = this.baseVol();
    this.driver.playSong(seg, this.songVolume);
    this.pushTrace({ kind: "song_start", detail: id, volume: this.songVolume });
    this.onStateChange?.(id);

    this.timer = this.setInt(() => {
      if (!this.current || this.songPausedForTap) return;
      if (this.driver.getSongCurrentTime() >= this.current.start + this.current.dur - 0.05) {
        const endedId = this.current.id;
        this.finalP = 1;
        this.pushTrace({ kind: "song_end", detail: endedId });
        this.stopRhyme();
      }
    }, 200);
  }

  public toggleRhyme(id: RhymeId): void {
    if (this.current?.id === id) {
      this.finalP = this.progress();
      this.stopRhyme();
      return;
    }
    this.playRhyme(id);
  }

  /** Mode 1: duck song to 35% of baseVol(), play name clip over it, restore after dur + 0.15s. */
  public playName(part: RhymeNameClipId): void {
    const clip = this.pack.nameClips[part];
    if (!clip || !this.isSoundOn()) return;

    this.nameToken += 1;
    const token = this.nameToken;
    this.animalTapToken += 1;

    if (this.nameTimer !== null) {
      this.clearTimer(this.nameTimer);
      this.nameTimer = null;
    }
    this.driver.stopAnimalRecording();

    if (!this.current) {
      this.stopGlobalAudio();
    } else if (this.songPausedForTap) {
      this.songPausedForTap = false;
      this.driver.resumeSong(this.baseVol() * 0.35);
      this.pushTrace({ kind: "song_resume", detail: this.current.id });
    }

    this.activeMode = "duck";
    const ducked = this.baseVol() * 0.35;
    this.songVolume = ducked;
    this.driver.setSongVolume(ducked);
    this.driver.playNameClip(clip, 1);
    this.pushTrace({ kind: "duck_start", detail: part, volume: ducked, mode: "duck" });
    this.pushTrace({ kind: "name_start", detail: part, volume: 1, mode: "duck" });

    this.nameTimer = this.setTimer(() => {
      if (token !== this.nameToken) return;
      this.driver.pauseNameClip();
      this.songVolume = this.baseVol();
      this.driver.setSongVolume(this.songVolume);
      this.activeMode = "none";
      this.nameTimer = null;
      this.pushTrace({ kind: "name_end", detail: part, mode: "duck" });
      this.pushTrace({ kind: "duck_end", detail: part, volume: this.songVolume, mode: "duck" });
    }, (clip.dur + 0.15) * 1000);
  }

  /** Mode 2: pause song -> name clip -> (+0.22s) real animal recording alone -> resume. */
  public sequencedNameAnimal(part: RhymeNameClipId, animal: string): void {
    const clip = this.pack.nameClips[part];
    if (!clip || !this.isSoundOn()) return;

    this.nameToken += 1;
    this.animalTapToken += 1;
    const nToken = this.nameToken;
    const aToken = this.animalTapToken;

    if (this.nameTimer !== null) {
      this.clearTimer(this.nameTimer);
      this.nameTimer = null;
    }
    this.driver.stopAnimalRecording();

    const wasPlayingSong = this.current !== null;
    if (!wasPlayingSong) {
      this.stopGlobalAudio();
    } else if (!this.songPausedForTap) {
      this.songPausedForTap = true;
      this.driver.pauseSong();
      this.pushTrace({
        kind: "song_pause",
        detail: this.current!.id,
        mode: "pause_name_animal_resume",
      });
    }

    this.activeMode = "pause_name_animal_resume";
    this.driver.playNameClip(clip, 1);
    this.pushTrace({
      kind: "name_start",
      detail: part,
      volume: 1,
      mode: "pause_name_animal_resume",
    });

    const resumeSong = () => {
      if (aToken !== this.animalTapToken) return;
      this.activeMode = "none";
      if (this.current && this.songPausedForTap && this.isSoundOn()) {
        this.songPausedForTap = false;
        this.songVolume = this.baseVol();
        this.driver.resumeSong(this.songVolume);
        this.pushTrace({
          kind: "song_resume",
          detail: this.current.id,
          volume: this.songVolume,
          mode: "pause_name_animal_resume",
        });
      }
    };

    this.nameTimer = this.setTimer(() => {
      if (nToken !== this.nameToken) return;
      this.driver.pauseNameClip();
      this.nameTimer = null;
      this.pushTrace({ kind: "name_end", detail: part, mode: "pause_name_animal_resume" });

      this.pushTrace({
        kind: "animal_start",
        detail: animal,
        volume: 1,
        mode: "pause_name_animal_resume",
      });
      const started = this.driver.playAnimalRecording(
        animal,
        () => {
          this.pushTrace({
            kind: "animal_end",
            detail: animal,
            mode: "pause_name_animal_resume",
          });
          resumeSong();
        },
        1,
      );
      if (!started) {
        this.pushTrace({
          kind: "animal_end",
          detail: animal,
          mode: "pause_name_animal_resume",
        });
        resumeSong();
      }
    }, (clip.dur + 0.22) * 1000);
  }

  /** Mode 3: pause song -> answer clip -> (+0.22s) resume song. */
  public sequencedName(part: RhymeNameClipId): void {
    const clip = this.pack.nameClips[part];
    if (!clip || !this.isSoundOn()) return;

    this.nameToken += 1;
    this.animalTapToken += 1;
    const nToken = this.nameToken;
    const aToken = this.animalTapToken;

    if (this.nameTimer !== null) {
      this.clearTimer(this.nameTimer);
      this.nameTimer = null;
    }
    this.driver.stopAnimalRecording();

    const wasPlayingSong = this.current !== null;
    if (!wasPlayingSong) {
      this.stopGlobalAudio();
    } else if (!this.songPausedForTap) {
      this.songPausedForTap = true;
      this.driver.pauseSong();
      this.pushTrace({
        kind: "song_pause",
        detail: this.current!.id,
        mode: "pause_name_resume",
      });
    }

    this.activeMode = "pause_name_resume";
    this.driver.playNameClip(clip, 1);
    this.pushTrace({ kind: "name_start", detail: part, volume: 1, mode: "pause_name_resume" });

    this.nameTimer = this.setTimer(() => {
      if (nToken !== this.nameToken || aToken !== this.animalTapToken) return;
      this.driver.pauseNameClip();
      this.nameTimer = null;
      this.activeMode = "none";
      this.pushTrace({ kind: "name_end", detail: part, mode: "pause_name_resume" });
      if (this.current && this.songPausedForTap && this.isSoundOn()) {
        this.songPausedForTap = false;
        this.songVolume = this.baseVol();
        this.driver.resumeSong(this.songVolume);
        this.pushTrace({
          kind: "song_resume",
          detail: this.current.id,
          volume: this.songVolume,
          mode: "pause_name_resume",
        });
      }
    }, (clip.dur + 0.22) * 1000);
  }

  public stopRhyme(): void {
    this.stopCount += 1;
    if (this.timer !== null) {
      this.clearInt(this.timer);
      this.timer = null;
    }
    if (this.nameTimer !== null) {
      this.clearTimer(this.nameTimer);
      this.nameTimer = null;
    }
    this.nameToken += 1;
    this.animalTapToken += 1;
    this.driver.stopAnimalRecording();
    this.driver.pauseSong();
    this.driver.pauseNameClip();
    this.songVolume = this.baseVol();
    this.driver.setSongVolume(this.songVolume);
    this.songPausedForTap = false;
    this.activeMode = "none";
    const hadCurrent = this.current !== null;
    this.current = null;
    this.pushTrace({ kind: "song_stop", detail: "stopRhyme" });
    if (hadCurrent) {
      this.onStateChange?.(null);
    }
  }

  private pushTrace(entry: RhymeAudioTraceEntry): void {
    this.trace.push(entry);
    if (this.trace.length > 100) {
      this.trace.shift();
    }
  }
}
