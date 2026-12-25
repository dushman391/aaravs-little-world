import type { SoundEffectId } from "@alw/shared";
import { describe, expect, it, vi } from "vitest";
import {
  AudioSequencer,
  DEFAULT_VOICE_TO_SOUND_PAUSE_MS,
  SLEEPY_STARS_VOLUME,
  type AudioPlaybackDriver,
  type PlaybackHandle,
} from "./AudioSequencer.ts";

interface ControlledHandle {
  readonly kind: "voice" | "sound";
  readonly detail: string;
  readonly volume: number;
  stopped: boolean;
  finish: () => void;
  readonly handle: PlaybackHandle;
}

function createControlledDriver() {
  const handles: ControlledHandle[] = [];
  let concurrentActive = 0;
  let maxConcurrent = 0;

  const makeHandle = (
    kind: "voice" | "sound",
    detail: string,
    volume: number,
  ): ControlledHandle => {
    let resolveDone!: () => void;
    let settled = false;
    concurrentActive += 1;
    maxConcurrent = Math.max(maxConcurrent, concurrentActive);

    const done = new Promise<void>((resolve) => {
      resolveDone = resolve;
    });

    const record: ControlledHandle = {
      kind,
      detail,
      volume,
      stopped: false,
      finish: () => {
        if (settled) return;
        settled = true;
        concurrentActive = Math.max(0, concurrentActive - 1);
        resolveDone();
      },
      handle: {
        done,
        stop: () => {
          record.stopped = true;
          record.finish();
        },
      },
    };
    handles.push(record);
    return record;
  };

  const driver: AudioPlaybackDriver = {
    playVoice: ({ text, volume }) => makeHandle("voice", text, volume).handle,
    playSound: ({ soundId, volume }) => makeHandle("sound", soundId, volume).handle,
  };

  return {
    driver,
    handles,
    getMaxConcurrent: () => maxConcurrent,
    getActiveCount: () => concurrentActive,
  };
}

describe("AudioSequencer contract (overlap + leak regression suite)", () => {
  it("plays voice to completion, pauses ~220ms, then plays sound alone with zero overlap", async () => {
    vi.useFakeTimers();
    try {
      const mock = createControlledDriver();
      const seq = new AudioSequencer(mock.driver);

      const promise = seq.playSequence({
        voiceText: "One! Yellow star",
        soundId: "twinkle",
        volume: SLEEPY_STARS_VOLUME,
      });

      // Voice starts first; sound has NOT started yet
      expect(seq.getPhase()).toBe("voice");
      expect(mock.handles).toHaveLength(1);
      expect(mock.handles[0]?.kind).toBe("voice");
      expect(mock.handles[0]?.volume).toBe(SLEEPY_STARS_VOLUME);

      // Voice finishes -> enters 220ms pause before sound starts
      mock.handles[0]?.finish();
      await Promise.resolve();
      expect(seq.getPhase()).toBe("pause");
      expect(mock.handles).toHaveLength(1);

      // Before 220ms pause elapses, sound still must NOT have started
      vi.advanceTimersByTime(DEFAULT_VOICE_TO_SOUND_PAUSE_MS - 20);
      await Promise.resolve();
      expect(mock.handles).toHaveLength(1);

      // Once pause completes, sound plays alone
      vi.advanceTimersByTime(20);
      await Promise.resolve();
      expect(seq.getPhase()).toBe("sound");
      expect(mock.handles).toHaveLength(2);
      expect(mock.handles[1]?.kind).toBe("sound");
      expect(mock.handles[1]?.detail).toBe("twinkle");

      mock.handles[1]?.finish();
      await promise;

      expect(seq.getPhase()).toBe("idle");
      expect(mock.getMaxConcurrent()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("cuts previous voice/sound instantly on new tap with zero stale queue", async () => {
    vi.useFakeTimers();
    try {
      const mock = createControlledDriver();
      const seq = new AudioSequencer(mock.driver);

      const first = seq.playSequence({
        voiceText: "One! Red fish",
        soundId: "splash",
      });
      const firstVoice = mock.handles[0]!;

      // New tap arrives while first voice is still speaking
      const second = seq.playSequence({
        voiceText: "Two! Blue fish",
        soundId: "sea-bubble",
      });

      expect(firstVoice.stopped).toBe(true);
      expect(mock.handles).toHaveLength(2);
      expect(mock.handles[1]?.detail).toBe("Two! Blue fish");

      // Advance past pause — first sequence's splash must NEVER fire!
      await first;
      mock.handles[1]?.finish();
      await Promise.resolve();
      vi.advanceTimersByTime(DEFAULT_VOICE_TO_SOUND_PAUSE_MS);
      await Promise.resolve();

      const soundCalls = mock.handles.filter((h) => h.kind === "sound");
      expect(soundCalls.map((s) => s.detail)).toEqual(["sea-bubble"]);

      soundCalls[0]?.finish();
      await second;
      expect(mock.getMaxConcurrent()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops ALL audio cold when leaving a place, including pending pause timers and late callbacks", async () => {
    vi.useFakeTimers();
    try {
      const mock = createControlledDriver();
      const seq = new AudioSequencer(mock.driver);

      const run = seq.playSequence({
        voiceText: "Lion",
        soundId: "animal-chime",
      });

      // Voice finishes and enters pause right before user taps Home
      mock.handles[0]?.finish();
      await Promise.resolve();
      expect(seq.getPhase()).toBe("pause");

      // User leaves place -> stopAll() cold
      seq.stopAll();
      expect(seq.getPhase()).toBe("idle");
      expect(seq.isPlaying()).toBe(false);

      // Advance time way past pause — sound MUST NOT leak after leaving!
      vi.advanceTimersByTime(2000);
      await run;

      expect(mock.handles.filter((h) => h.kind === "sound")).toHaveLength(0);
      expect(mock.getActiveCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("enforces silent places emit strictly zero audio and muted mode stays silent", async () => {
    const mock = createControlledDriver();
    const seq = new AudioSequencer(mock.driver);

    await seq.playSequence({
      voiceText: "Should not speak",
      soundId: "twinkle" as SoundEffectId,
      silentPlace: true,
    });
    expect(mock.handles).toHaveLength(0);

    seq.setMuted(true);
    await seq.playSequence({
      voiceText: "Muted star",
      soundId: "twinkle",
    });
    expect(mock.handles).toHaveLength(0);
  });

  it("playQueue plays steps strictly sequentially and retires on fresh say()", async () => {
    vi.useFakeTimers();
    try {
      const mock = createControlledDriver();
      const seq = new AudioSequencer(mock.driver);
      const stepsSeen: number[] = [];

      const q = seq.playQueue(
        [
          { key: "num-1", voiceText: "One", volume: 1 },
          { key: "unknown" },
          { key: "color-yellow", voiceText: "yellow", volume: 1 },
        ],
        (idx) => stepsSeen.push(idx),
      );

      expect(stepsSeen).toEqual([0]);
      expect(mock.handles[0]?.detail).toBe("One");

      // Finish step 0 -> enters unknown 60ms silent step
      mock.handles[0]?.finish();
      await Promise.resolve();
      await Promise.resolve();
      expect(stepsSeen).toEqual([0, 1]);

      // Wait 60ms -> enters step 2
      vi.advanceTimersByTime(60);
      await Promise.resolve();
      await Promise.resolve();
      expect(stepsSeen).toEqual([0, 1, 2]);
      expect(mock.handles[1]?.detail).toBe("yellow");

      // Fresh say() cuts queue immediately
      const s = seq.say({ voiceText: "Shh." });
      expect(mock.handles[1]?.stopped).toBe(true);
      await q;
      mock.handles[2]?.finish();
      await s;
      expect(mock.getMaxConcurrent()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("playAnimal waits 80ms after name, cuts on tap during name, queues latest-only during animal sound, and stopAll cancels queued", async () => {
    vi.useFakeTimers();
    try {
      const mock = createControlledDriver();
      const seq = new AudioSequencer(mock.driver);

      // 1. Tap during name replaces it immediately (old animal never plays)
      const first = seq.playAnimal({ voiceText: "Lion", soundId: "animal-chime" });
      const second = seq.playAnimal({ voiceText: "Cow", soundId: "animal-chime" });
      expect(mock.handles[0]?.stopped).toBe(true);
      await first;

      // Finish Cow name -> wait 80ms -> animal recording plays alone
      mock.handles[1]?.finish();
      await Promise.resolve();
      vi.advanceTimersByTime(79);
      await Promise.resolve();
      expect(mock.handles.filter((h) => h.kind === "sound")).toHaveLength(0);
      vi.advanceTimersByTime(1);
      await Promise.resolve();
      expect(mock.handles.filter((h) => h.kind === "sound")).toHaveLength(1);

      // 2. Tap during animal recording queues latest-only behind it (Dog overwritten by Cat)
      const dog = seq.say({ voiceText: "Dog" });
      const cat = seq.say({ voiceText: "Cat" });
      expect(mock.handles).toHaveLength(3); // Lion, Cow, Cow-sound (Dog/Cat NOT started yet)

      mock.handles[2]?.finish();
      await Promise.resolve();
      await Promise.resolve();
      expect(mock.handles[3]?.detail).toBe("Cat");

      mock.handles[3]?.finish();
      await second;
      await cat;
      void dog;

      // 3. stopAll() during animal recording clears queued follow-up cold
      const third = seq.playAnimal({ voiceText: "Duck", soundId: "animal-chime" });
      mock.handles[4]?.finish();
      await Promise.resolve();
      vi.advanceTimersByTime(80);
      await Promise.resolve();
      void seq.say({ voiceText: "ShouldNeverPlay" });
      seq.stopAll();
      await third;
      expect(mock.handles.some((h) => h.detail === "ShouldNeverPlay")).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
