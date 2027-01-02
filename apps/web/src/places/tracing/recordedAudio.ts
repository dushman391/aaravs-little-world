import type { AudioSpriteSegment } from "@alw/shared";
import { computePhonemeSliceSec } from "./readWordsMath.ts";

export interface RecordedAudioTraceEntry {
  readonly kind: "phoneme" | "silent_turn" | "line" | "animal_sfx" | "missing" | "stop_all";
  readonly key: string;
  readonly startAt: number;
  readonly cutAt?: number;
  readonly softCarry?: boolean;
}

interface ScheduledSource {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly startAt: number;
  readonly key: string;
}

const PLUCK_FREQS = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25] as const;

export interface RecordedVoiceEngineOptions {
  readonly isMuted: () => boolean;
  readonly onGlobalStop: () => void;
  readonly onMissingClip?: (key: string) => void;
}

/**
 * Strictly recorded-voice single-channel audio engine for Lines & Patterns,
 * Write Letters, and Read Words.
 * - NEVER calls window.speechSynthesis (zero robotic TTS).
 * - Uses Web Audio AudioBuffer decoding + hard-cut 6ms ramp before startAt so
 *   phonemes never overlap and fast sweeps play every letter in turn (52ms / 34ms).
 * - Falls back to single-channel HTMLAudioElement if decodeAudioData fails.
 * - Soft UI pluck chimes and Read Words detent click match Muse specs verbatim.
 * - Leaving calls stopAll() cold, retiring seq stamps and fading active voices in 8ms.
 */
export class RecordedVoiceEngine {
  private readonly isMuted: () => boolean;
  private readonly onGlobalStop: () => void;
  private readonly onMissingClip?: (key: string) => void;

  private ctx: AudioContext | null = null;
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly pendingLoads = new Map<string, Promise<AudioBuffer | null>>();
  private activeVoice: ScheduledSource | null = null;
  private fallbackAudio: HTMLAudioElement | null = null;
  private nextPhonemeAt = 0;
  private seq = 0;
  private busyCount = 0;
  private readonly timers: ReturnType<typeof setTimeout>[] = [];
  private readonly trace: RecordedAudioTraceEntry[] = [];
  private readonly missingKeys = new Set<string>();
  private readonly pendingPhonemeCancels = new Map<number, ReturnType<typeof setTimeout>>();

  constructor(options: RecordedVoiceEngineOptions) {
    this.isMuted = options.isMuted;
    this.onGlobalStop = options.onGlobalStop;
    if (options.onMissingClip) {
      this.onMissingClip = options.onMissingClip;
    }
  }

  public getSeq(): number {
    return this.seq;
  }

  public isBusy(): boolean {
    return this.busyCount > 0 || this.activeVoice !== null || this.fallbackAudio !== null;
  }

  public getTrace(): readonly RecordedAudioTraceEntry[] {
    return this.trace;
  }

  public clearTrace(): void {
    this.trace.length = 0;
  }

  public getMissingKeys(): readonly string[] {
    return Array.from(this.missingKeys);
  }

  public clearMissingKeys(): void {
    this.missingKeys.clear();
  }

  public getRemainingSweepMs(): number {
    if (!this.ctx) return 0;
    return Math.max(0, (this.nextPhonemeAt - this.ctx.currentTime) * 1000);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private record(entry: RecordedAudioTraceEntry): void {
    this.trace.push(entry);
    if (this.trace.length > 200) {
      this.trace.shift();
    }
  }

  private noteMissing(key: string): void {
    this.missingKeys.add(key);
    this.record({ kind: "missing", key, startAt: this.nowSec() });
    this.onMissingClip?.(key);
  }

  private nowSec(): number {
    return this.ctx ? this.ctx.currentTime : performance.now() / 1000;
  }

  private async loadBuffer(url: string): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(url);
    if (cached) return cached;
    const inflight = this.pendingLoads.get(url);
    if (inflight) return inflight;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const promise = (async () => {
      try {
        const res = await fetch(url, { credentials: "same-origin" });
        if (!res.ok) return null;
        const ab = await res.arrayBuffer();
        const buf = await ctx.decodeAudioData(ab);
        this.buffers.set(url, buf);
        return buf;
      } catch {
        return null;
      } finally {
        this.pendingLoads.delete(url);
      }
    })();

    this.pendingLoads.set(url, promise);
    return promise;
  }

  public preload(urls: readonly (string | undefined)[]): void {
    for (const url of urls) {
      if (url && !this.buffers.has(url)) {
        void this.loadBuffer(url);
      }
    }
  }

  private clearTimers(): void {
    for (const id of this.timers) clearTimeout(id);
    this.timers.length = 0;
    for (const id of this.pendingPhonemeCancels.values()) clearTimeout(id);
    this.pendingPhonemeCancels.clear();
  }

  private hardCutActiveVoice(atSec: number, rampSec: number): void {
    const active = this.activeVoice;
    if (active && this.ctx) {
      try {
        const fadeStart = Math.max(this.ctx.currentTime, atSec - rampSec);
        active.gain.gain.cancelScheduledValues(fadeStart);
        active.gain.gain.setValueAtTime(Math.max(0.0001, active.gain.gain.value || 1), fadeStart);
        active.gain.gain.exponentialRampToValueAtTime(0.0001, atSec);
        active.source.stop(atSec + 0.02);
      } catch {
        // Already stopped
      }
      this.activeVoice = null;
    }
    if (this.fallbackAudio) {
      try {
        this.fallbackAudio.pause();
        this.fallbackAudio.currentTime = 0;
      } catch {
        // Ignore seek errors
      }
      this.fallbackAudio = null;
    }
  }

  /** Stops all buffered voices, fallback audio, timers, and retires pending callbacks. */
  public stopAll(): void {
    this.seq += 1;
    this.clearTimers();
    this.nextPhonemeAt = 0;
    this.busyCount = 0;
    const now = this.nowSec();
    this.hardCutActiveVoice(now + 0.008, 0.008);
    this.record({ kind: "stop_all", key: "stop", startAt: now });
    this.onGlobalStop();
  }

  public cancelLetterTurn(letterIndex: number): void {
    const timer = this.pendingPhonemeCancels.get(letterIndex);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.pendingPhonemeCancels.delete(letterIndex);
    }
  }

  /** Exact Read Words detent click + short noise burst + iOS/Android vibrate attempt. */
  public playDetentClick(): void {
    if (this.isMuted()) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(12);
      } catch {
        // Ignore unsupported vibrate (iPad has no haptic motor; audio tick carries it)
      }
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1560, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.03);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.004);
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);

    // Subtle 18ms filtered noise burst @ 2600Hz vol 0.03
    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.018));
    const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2600;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.03;
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.02);
  }

  /** Soft UI pluck chime (not background music, not TTS). */
  public playPluck(noteIdx: number): void {
    if (this.isMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const freq = PLUCK_FREQS[Math.max(0, Math.min(PLUCK_FREQS.length - 1, noteIdx))] ?? 440;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  /**
   * Silent team letter turn: plays detent click clamped <= now + 300ms,
   * does NOT cut active team sound, advances nextPhonemeAt by +30ms.
   */
  public playSilentTurn(letterIndex: number, key: string): void {
    if (this.isMuted()) return;
    const now = this.nowSec();
    const clickAt = Math.min(now + 0.3, Math.max(now, this.nextPhonemeAt));
    this.nextPhonemeAt = clickAt + 0.03;
    this.record({ kind: "silent_turn", key, startAt: clickAt });
    const delayMs = Math.max(0, (clickAt - now) * 1000);
    if (delayMs < 4) {
      this.playDetentClick();
      return;
    }
    const timer = setTimeout(() => {
      this.pendingPhonemeCancels.delete(letterIndex);
      this.playDetentClick();
    }, delayMs);
    this.pendingPhonemeCancels.set(letterIndex, timer);
  }

  /**
   * Plays a recorded phoneme on the single voice channel with hard-cut 6ms ramp
   * before startAt so phonemes never overlap even on fast drags.
   */
  public playPhoneme(params: {
    readonly letterIndex: number;
    readonly key: string;
    readonly url?: string;
    readonly softCarry?: boolean;
  }): void {
    if (this.isMuted()) return;
    const now = this.nowSec();
    const lagSec = Math.max(0, this.nextPhonemeAt - now);
    const sliceSec = computePhonemeSliceSec(lagSec);
    const startAt = Math.max(now + 0.006, this.nextPhonemeAt);
    this.nextPhonemeAt = startAt + sliceSec;

    this.playDetentClick();

    if (!params.url) {
      this.noteMissing(params.key);
      this.record({
        kind: "phoneme",
        key: params.key,
        startAt,
        cutAt: startAt + sliceSec,
        softCarry: Boolean(params.softCarry),
      });
      return;
    }

    // Record schedule immediately (zero overlap guarantee even before buffer resolves)
    this.record({
      kind: "phoneme",
      key: params.key,
      startAt,
      cutAt: startAt,
      softCarry: Boolean(params.softCarry),
    });

    const ctx = this.ensureContext();
    const mySeq = this.seq;
    const vol = params.softCarry ? 0.35 : 1;
    const url = params.url;

    const launch = (buffer: AudioBuffer | null) => {
      if (mySeq !== this.seq || this.isMuted()) return;
      if (!ctx || !buffer) {
        this.playFallbackAudio(url, vol, () => undefined);
        return;
      }
      const playAt = Math.max(ctx.currentTime + 0.006, startAt);
      this.hardCutActiveVoice(playAt, 0.006);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      const dur = buffer.duration;
      gain.gain.setValueAtTime(0.0001, playAt);
      gain.gain.linearRampToValueAtTime(vol, playAt + 0.004);
      const releaseStart = Math.max(playAt + 0.008, playAt + dur - 0.035);
      gain.gain.setValueAtTime(vol, releaseStart);
      gain.gain.linearRampToValueAtTime(0.0001, playAt + dur);
      src.connect(gain);
      gain.connect(ctx.destination);
      this.activeVoice = { source: src, gain, startAt: playAt, key: params.key };
      src.onended = () => {
        if (this.activeVoice?.source === src) {
          this.activeVoice = null;
        }
      };
      src.start(playAt);
    };

    const cached = this.buffers.get(url);
    if (cached) {
      launch(cached);
    } else {
      const timer = setTimeout(() => {
        this.pendingPhonemeCancels.delete(params.letterIndex);
        void this.loadBuffer(url).then((buf) => launch(buf));
      }, Math.max(0, (startAt - now) * 1000 - 10));
      this.pendingPhonemeCancels.set(params.letterIndex, timer);
    }
  }

  private playFallbackAudio(
    url: string,
    volume: number,
    onDone: () => void,
    segment?: AudioSpriteSegment,
  ): void {
    if (typeof Audio === "undefined") {
      onDone();
      return;
    }
    const audio = new Audio(url);
    audio.volume = volume;
    audio.loop = false;
    this.fallbackAudio = audio;
    let settled = false;
    let segTimer: ReturnType<typeof setTimeout> | null = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (segTimer !== null) clearTimeout(segTimer);
      audio.onended = null;
      audio.onerror = null;
      if (this.fallbackAudio === audio) this.fallbackAudio = null;
      onDone();
    };
    audio.onended = finish;
    audio.onerror = () => {
      this.noteMissing(url);
      finish();
    };
    if (segment) {
      const playSegment = () => {
        try {
          audio.currentTime = Math.max(0, segment.start);
        } catch {
          // Ignore seek errors
        }
        segTimer = setTimeout(() => {
          try {
            audio.pause();
          } catch {
            // Ignore pause errors
          }
          finish();
        }, Math.max(120, segment.dur * 1000));
        void audio.play().catch(finish);
      };
      if (audio.readyState >= 1) {
        playSegment();
      } else {
        audio.onloadedmetadata = playSegment;
        void audio.play().catch(finish);
      }
      return;
    }
    void audio.play().catch(finish);
  }

  /**
   * Plays a sequence of recorded voice clips back-to-back (cutting any active phoneme/voice
   * with an 8ms fade, starting +12ms into silence). Never calls Web Speech TTS.
   * Calls onDone only if seq stamp is still active when finished.
   */
  public playLine(
    steps: readonly {
      readonly key: string;
      readonly url?: string;
      readonly segment?: AudioSpriteSegment;
      readonly kind?: "line" | "animal_sfx";
    }[],
    options: {
      readonly gapMs?: number;
      readonly fallbackMs?: number;
      readonly onDone?: () => void;
    } = {},
  ): number {
    this.seq += 1;
    const mySeq = this.seq;
    this.clearTimers();
    const now = this.nowSec();
    this.hardCutActiveVoice(now + 0.008, 0.008);
    this.nextPhonemeAt = 0;

    let doneCalled = false;
    const finishOnce = () => {
      if (doneCalled || mySeq !== this.seq) return;
      doneCalled = true;
      options.onDone?.();
    };

    if (this.isMuted()) {
      if (options.fallbackMs !== undefined) {
        this.timers.push(setTimeout(finishOnce, Math.min(450, options.fallbackMs)));
      }
      return mySeq;
    }

    if (options.fallbackMs !== undefined) {
      this.timers.push(setTimeout(finishOnce, options.fallbackMs));
    }

    const gapMs = options.gapMs ?? 160;
    const playable = steps.filter((step) => {
      if (!step.url) {
        this.noteMissing(step.key);
        return false;
      }
      return true;
    });

    if (playable.length === 0) {
      return mySeq;
    }

    this.busyCount += 1;

    const runStep = async (index: number): Promise<void> => {
      if (mySeq !== this.seq || this.isMuted()) {
        this.busyCount = Math.max(0, this.busyCount - 1);
        return;
      }
      if (index >= playable.length) {
        this.busyCount = Math.max(0, this.busyCount - 1);
        finishOnce();
        return;
      }
      const step = playable[index]!;
      const startAt = this.nowSec() + (index === 0 ? 0.012 : 0.004);
      this.record({ kind: step.kind ?? "line", key: step.key, startAt });

      const ctx = this.ensureContext();
      const buffer = ctx ? await this.loadBuffer(step.url!) : null;
      if (mySeq !== this.seq || this.isMuted()) {
        this.busyCount = Math.max(0, this.busyCount - 1);
        return;
      }

      await new Promise<void>((resolve) => {
        if (!ctx || !buffer) {
          this.playFallbackAudio(step.url!, 1, resolve, step.segment);
          return;
        }
        const playAt = Math.max(ctx.currentTime + 0.006, startAt);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const gain = ctx.createGain();
        const offset = step.segment ? Math.max(0, Math.min(buffer.duration, step.segment.start)) : 0;
        const dur = step.segment
          ? Math.max(0.05, Math.min(buffer.duration - offset, step.segment.dur))
          : buffer.duration;
        gain.gain.setValueAtTime(0.0001, playAt);
        gain.gain.linearRampToValueAtTime(1, playAt + 0.004);
        gain.gain.setValueAtTime(1, Math.max(playAt + 0.008, playAt + dur - 0.035));
        gain.gain.linearRampToValueAtTime(0.0001, playAt + dur);
        src.connect(gain);
        gain.connect(ctx.destination);
        this.activeVoice = { source: src, gain, startAt: playAt, key: step.key };
        src.onended = () => {
          if (this.activeVoice?.source === src) this.activeVoice = null;
          resolve();
        };
        src.start(playAt, offset, dur);
      });

      if (mySeq !== this.seq) {
        this.busyCount = Math.max(0, this.busyCount - 1);
        return;
      }
      if (index + 1 < playable.length) {
        await new Promise<void>((resolve) => {
          this.timers.push(setTimeout(resolve, gapMs));
        });
      }
      await runStep(index + 1);
    };

    void runStep(0);
    return mySeq;
  }
}
