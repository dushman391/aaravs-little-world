import type { SoundEffectId } from "@alw/shared";

export const DEFAULT_VOICE_TO_SOUND_PAUSE_MS = 220;
export const SLEEPY_STARS_VOLUME = 0.35;
export const DEFAULT_PLACE_VOLUME = 0.85;

export interface PlaybackHandle {
  readonly stop: () => void;
  readonly done: Promise<void>;
}

export interface AudioPlaybackDriver {
  playVoice(params: {
    readonly text: string;
    readonly clipUrl?: string;
    readonly volume: number;
  }): PlaybackHandle;
  playSound(params: {
    readonly soundId: SoundEffectId;
    readonly volume: number;
  }): PlaybackHandle;
}

export interface SequenceRequest {
  readonly voiceText?: string;
  readonly voiceClipUrl?: string;
  readonly soundId?: SoundEffectId;
  readonly volume?: number;
  /** Silent places emit strictly zero audio */
  readonly silentPlace?: boolean;
}

export type AudioPhase = "idle" | "voice" | "pause" | "sound";

export interface AudioTraceEntry {
  readonly kind:
    | "voice_start"
    | "voice_end"
    | "pause_start"
    | "pause_end"
    | "sound_start"
    | "sound_end"
    | "stop_all";
  readonly ts: number;
  readonly detail?: string;
  readonly volume?: number;
}

export interface AudioSequencerOptions {
  readonly pauseMs?: number;
  readonly now?: () => number;
  readonly setTimer?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  readonly clearTimer?: (id: ReturnType<typeof setTimeout>) => void;
}

/**
 * Single app-wide audio sequencer enforcing Aarav's Little World audio contracts:
 * - One active sequence at a time: new tap cuts previous line instantly (no stale queue).
 * - Voice line finishes completely, waits ~220ms, then discrete sound plays alone.
 * - Leaving a place calls stopAll() cold: active voice, pause timer, and sound stop
 *   immediately and late async callbacks cannot leak audio.
 * - No ambient/background music; silent places emit zero audio.
 */
export class AudioSequencer {
  private readonly driver: AudioPlaybackDriver;
  private readonly pauseMs: number;
  private readonly now: () => number;
  private readonly setTimer: (
    fn: () => void,
    ms: number,
  ) => ReturnType<typeof setTimeout>;
  private readonly clearTimer: (id: ReturnType<typeof setTimeout>) => void;

  private generation = 0;
  private phase: AudioPhase = "idle";
  private muted = false;
  private activeVoice: PlaybackHandle | null = null;
  private activeSound: PlaybackHandle | null = null;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private pauseResolve: (() => void) | null = null;
  private stopCount = 0;
  private readonly trace: AudioTraceEntry[] = [];
  private readonly listeners = new Set<() => void>();

  constructor(driver: AudioPlaybackDriver, options: AudioSequencerOptions = {}) {
    this.driver = driver;
    this.pauseMs = options.pauseMs ?? DEFAULT_VOICE_TO_SOUND_PAUSE_MS;
    this.now = options.now ?? (() => Date.now());
    this.setTimer = options.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = options.clearTimer ?? ((id) => clearTimeout(id));
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAll();
    } else {
      this.emitChange();
    }
  }

  public getPhase(): AudioPhase {
    return this.phase;
  }

  public isPlaying(): boolean {
    return this.phase !== "idle";
  }

  public getStopCount(): number {
    return this.stopCount;
  }

  public getTrace(): readonly AudioTraceEntry[] {
    return this.trace;
  }

  public clearTrace(): void {
    this.trace.length = 0;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public stopAll(): void {
    this.generation += 1;
    this.stopCount += 1;

    if (this.pauseTimer !== null) {
      this.clearTimer(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.pauseResolve !== null) {
      const resolvePause = this.pauseResolve;
      this.pauseResolve = null;
      resolvePause();
    }
    if (this.activeVoice) {
      const voice = this.activeVoice;
      this.activeVoice = null;
      voice.stop();
    }
    if (this.activeSound) {
      const sound = this.activeSound;
      this.activeSound = null;
      sound.stop();
    }

    this.phase = "idle";
    this.record({ kind: "stop_all", ts: this.now() });
    this.emitChange();
  }

  public async playSequence(request: SequenceRequest): Promise<void> {
    // Always cut any previous sequence immediately — never queue stale lines.
    this.stopAll();

    if (request.silentPlace || this.muted) {
      return;
    }

    const myGen = this.generation;
    const volume = clampVolume(request.volume ?? DEFAULT_PLACE_VOLUME);

    if (request.voiceText) {
      this.phase = "voice";
      this.record({
        kind: "voice_start",
        ts: this.now(),
        detail: request.voiceText,
        volume,
      });
      this.emitChange();

      const voiceHandle = this.driver.playVoice({
        text: request.voiceText,
        ...(request.voiceClipUrl !== undefined
          ? { clipUrl: request.voiceClipUrl }
          : {}),
        volume,
      });
      this.activeVoice = voiceHandle;

      await voiceHandle.done;

      if (myGen !== this.generation) {
        return;
      }

      this.activeVoice = null;
      this.record({ kind: "voice_end", ts: this.now(), detail: request.voiceText });
    }

    if (request.soundId) {
      if (request.voiceText && this.pauseMs > 0) {
        this.phase = "pause";
        this.record({ kind: "pause_start", ts: this.now() });
        this.emitChange();

        await this.waitPause(myGen, this.pauseMs);

        if (myGen !== this.generation) {
          return;
        }
        this.record({ kind: "pause_end", ts: this.now() });
      }

      this.phase = "sound";
      this.record({
        kind: "sound_start",
        ts: this.now(),
        detail: request.soundId,
        volume,
      });
      this.emitChange();

      const soundHandle = this.driver.playSound({
        soundId: request.soundId,
        volume,
      });
      this.activeSound = soundHandle;

      await soundHandle.done;

      if (myGen !== this.generation) {
        return;
      }

      this.activeSound = null;
      this.record({ kind: "sound_end", ts: this.now(), detail: request.soundId });
    }

    if (myGen === this.generation) {
      this.phase = "idle";
      this.emitChange();
    }
  }

  private waitPause(expectedGen: number, ms: number): Promise<void> {
    return new Promise((resolve) => {
      if (expectedGen !== this.generation) {
        resolve();
        return;
      }
      this.pauseResolve = resolve;
      this.pauseTimer = this.setTimer(() => {
        this.pauseTimer = null;
        this.pauseResolve = null;
        resolve();
      }, ms);
    });
  }

  private record(entry: AudioTraceEntry): void {
    this.trace.push(entry);
    if (this.trace.length > 200) {
      this.trace.shift();
    }
  }

  private emitChange(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_PLACE_VOLUME;
  }
  return Math.max(0, Math.min(1, value));
}
