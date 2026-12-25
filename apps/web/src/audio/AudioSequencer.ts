import type { SoundEffectId } from "@alw/shared";

export const DEFAULT_VOICE_TO_SOUND_PAUSE_MS = 220;
export const ANIMAL_SOUND_PAUSE_MS = 80;
export const UNKNOWN_KEY_SILENCE_MS = 60;
/** Full volume everywhere per Muse port specs (reduced volume was inaudible in a cabin). */
export const SLEEPY_STARS_VOLUME = 1;
export const DEFAULT_PLACE_VOLUME = 1;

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
  /** Override pause duration between voice and sound (defaults to sequencer pauseMs). */
  readonly pauseMs?: number;
  /** Silent places emit strictly zero audio */
  readonly silentPlace?: boolean;
}

export interface QueueStep {
  readonly key: string;
  readonly voiceText?: string;
  readonly voiceClipUrl?: string;
  readonly soundId?: SoundEffectId;
  readonly volume?: number;
  readonly pauseMs?: number;
}

export interface AnimalSequenceRequest {
  readonly voiceText: string;
  readonly voiceClipUrl?: string;
  readonly soundId: SoundEffectId;
  readonly volume?: number;
  readonly pauseMs?: number;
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
    | "queue_step"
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
 * - One active voice/sound at a time: fresh say()/playSequence() cuts previous line instantly.
 * - Unknown/empty voice key finishes silently after 60ms so chains never stall.
 * - playQueue(steps, onStep): plays strictly sequentially on real 'ended'; fresh say() retires it.
 * - playAnimal(): voice name finishes -> 80ms pause -> animal recording alone.
 *   Tap during name replaces it (old animal never sounds); tap during recording queues latest-only behind it.
 * - Leaving a place calls stopAll() cold: active voice, pause timer, sound, and queued follow-up stop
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
  private inAnimalRecording = false;
  private queuedAfterAnimal: (() => Promise<void>) | null = null;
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
    this.inAnimalRecording = false;
    this.queuedAfterAnimal = null;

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

  /**
   * Play a voice line (or voice + discrete sound) cutting any previous audio instantly.
   */
  public async playSequence(request: SequenceRequest): Promise<void> {
    this.stopAll();

    if (request.silentPlace || this.muted) {
      return;
    }

    const myGen = this.generation;
    const volume = clampVolume(request.volume ?? DEFAULT_PLACE_VOLUME);
    const gapMs = request.pauseMs ?? this.pauseMs;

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
      if (request.voiceText && gapMs > 0) {
        this.phase = "pause";
        this.record({ kind: "pause_start", ts: this.now() });
        this.emitChange();

        await this.waitPause(myGen, gapMs);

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

  /**
   * Play a plain voice line. If a real animal recording is currently playing,
   * queues latest-only behind it so plain voice never talks over the animal.
   */
  public say(request: {
    readonly voiceText: string;
    readonly voiceClipUrl?: string;
    readonly volume?: number;
  }): Promise<void> {
    if (this.muted) {
      return Promise.resolve();
    }
    if (this.inAnimalRecording) {
      return new Promise((resolve) => {
        this.queuedAfterAnimal = async () => {
          await this.playSequence({
            voiceText: request.voiceText,
            ...(request.voiceClipUrl !== undefined
              ? { voiceClipUrl: request.voiceClipUrl }
              : {}),
            volume: request.volume ?? DEFAULT_PLACE_VOLUME,
          });
          resolve();
        };
      });
    }
    return this.playSequence({
      voiceText: request.voiceText,
      ...(request.voiceClipUrl !== undefined
        ? { voiceClipUrl: request.voiceClipUrl }
        : {}),
      volume: request.volume ?? DEFAULT_PLACE_VOLUME,
    });
  }

  /**
   * Play voice clips strictly sequentially; a fresh say()/playSequence()/playQueue()
   * retires the queue immediately (latest tap wins).
   */
  public async playQueue(
    steps: readonly QueueStep[],
    onStep?: (index: number, step: QueueStep) => void,
  ): Promise<void> {
    if (this.inAnimalRecording && !this.muted) {
      return new Promise((resolve) => {
        this.queuedAfterAnimal = async () => {
          await this.runQueueNow(steps, onStep);
          resolve();
        };
      });
    }
    return this.runQueueNow(steps, onStep);
  }

  /**
   * Shared contract: voice name finishes -> 80ms pause -> real animal recording alone.
   * Tap during name cuts immediately (old animal never sounds).
   * Tap during animal recording queues latest-only behind it.
   */
  public async playAnimal(request: AnimalSequenceRequest): Promise<void> {
    if (this.muted) {
      return;
    }
    if (this.inAnimalRecording) {
      return new Promise((resolve) => {
        this.queuedAfterAnimal = async () => {
          await this.runAnimalNow(request);
          resolve();
        };
      });
    }
    return this.runAnimalNow(request);
  }

  private async runQueueNow(
    steps: readonly QueueStep[],
    onStep?: (index: number, step: QueueStep) => void,
  ): Promise<void> {
    this.stopAll();
    if (this.muted || steps.length === 0) {
      return;
    }

    const myGen = this.generation;
    for (let i = 0; i < steps.length; i += 1) {
      if (myGen !== this.generation) {
        return;
      }
      const step = steps[i]!;
      this.record({ kind: "queue_step", ts: this.now(), detail: step.key });
      onStep?.(i, step);

      const volume = clampVolume(step.volume ?? DEFAULT_PLACE_VOLUME);
      const gapMs = step.pauseMs ?? ANIMAL_SOUND_PAUSE_MS;

      if (step.voiceText) {
        this.phase = "voice";
        this.record({
          kind: "voice_start",
          ts: this.now(),
          detail: step.voiceText,
          volume,
        });
        this.emitChange();

        const voiceHandle = this.driver.playVoice({
          text: step.voiceText,
          ...(step.voiceClipUrl !== undefined
            ? { clipUrl: step.voiceClipUrl }
            : {}),
          volume,
        });
        this.activeVoice = voiceHandle;

        await voiceHandle.done;

        if (myGen !== this.generation) {
          return;
        }
        this.activeVoice = null;
        this.record({ kind: "voice_end", ts: this.now(), detail: step.voiceText });
      } else if (!step.soundId) {
        // Unknown/unmapped key: silent 60ms so chains never stall.
        this.phase = "pause";
        this.record({ kind: "pause_start", ts: this.now() });
        this.emitChange();
        await this.waitPause(myGen, UNKNOWN_KEY_SILENCE_MS);
        if (myGen !== this.generation) {
          return;
        }
        this.record({ kind: "pause_end", ts: this.now() });
      }

      if (step.soundId) {
        if (step.voiceText && gapMs > 0) {
          this.phase = "pause";
          this.record({ kind: "pause_start", ts: this.now() });
          this.emitChange();
          await this.waitPause(myGen, gapMs);
          if (myGen !== this.generation) {
            return;
          }
          this.record({ kind: "pause_end", ts: this.now() });
        }
        this.phase = "sound";
        this.record({
          kind: "sound_start",
          ts: this.now(),
          detail: step.soundId,
          volume,
        });
        this.emitChange();
        const soundHandle = this.driver.playSound({ soundId: step.soundId, volume });
        this.activeSound = soundHandle;
        await soundHandle.done;
        if (myGen !== this.generation) {
          return;
        }
        this.activeSound = null;
        this.record({ kind: "sound_end", ts: this.now(), detail: step.soundId });
      }
    }

    if (myGen === this.generation) {
      this.phase = "idle";
      this.emitChange();
    }
  }

  private async runAnimalNow(request: AnimalSequenceRequest): Promise<void> {
    this.stopAll();
    if (this.muted) {
      return;
    }

    const myGen = this.generation;
    const volume = clampVolume(request.volume ?? DEFAULT_PLACE_VOLUME);
    const gapMs = request.pauseMs ?? ANIMAL_SOUND_PAUSE_MS;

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

    if (gapMs > 0) {
      this.phase = "pause";
      this.record({ kind: "pause_start", ts: this.now() });
      this.emitChange();

      await this.waitPause(myGen, gapMs);

      if (myGen !== this.generation) {
        return;
      }
      this.record({ kind: "pause_end", ts: this.now() });
    }

    this.phase = "sound";
    this.inAnimalRecording = true;
    this.record({
      kind: "sound_start",
      ts: this.now(),
      detail: request.soundId,
      volume,
    });
    this.emitChange();

    const soundHandle = this.driver.playSound({ soundId: request.soundId, volume });
    this.activeSound = soundHandle;

    await soundHandle.done;

    if (myGen !== this.generation) {
      return;
    }

    this.activeSound = null;
    this.inAnimalRecording = false;
    this.record({ kind: "sound_end", ts: this.now(), detail: request.soundId });

    const next = this.queuedAfterAnimal;
    this.queuedAfterAnimal = null;
    if (next) {
      await next();
      return;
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
