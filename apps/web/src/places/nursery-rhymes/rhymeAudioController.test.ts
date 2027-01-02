import { RHYME_NAME_CLIPS, RHYME_SPRITE_SEGMENTS } from "@alw/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RhymeAudioController,
  type RhymeSpriteDriver,
} from "./rhymeAudioController.ts";

const TEST_PACK = {
  rhymes: RHYME_SPRITE_SEGMENTS,
  nameClips: RHYME_NAME_CLIPS,
};

function createSpyDriver(opts: { hasAnimalRecording?: boolean } = {}) {
  let currentTime = 0;
  let lastAnimalDone: (() => void) | null = null;
  const calls: Array<{ fn: string; arg?: unknown; vol?: number }> = [];

  const driver: RhymeSpriteDriver = {
    isFixtureFallback: false,
    playSong(seg, vol) {
      currentTime = seg.start;
      calls.push({ fn: "playSong", arg: seg.id, vol });
    },
    pauseSong() {
      calls.push({ fn: "pauseSong" });
    },
    resumeSong(vol) {
      calls.push({ fn: "resumeSong", vol });
    },
    setSongVolume(vol) {
      calls.push({ fn: "setSongVolume", vol });
    },
    getSongCurrentTime() {
      return currentTime;
    },
    playNameClip(clip, vol) {
      calls.push({ fn: "playNameClip", arg: clip.start, vol });
    },
    pauseNameClip() {
      calls.push({ fn: "pauseNameClip" });
    },
    playAnimalRecording(animal, onDone, vol) {
      calls.push({ fn: "playAnimalRecording", arg: animal, vol });
      if (opts.hasAnimalRecording) {
        lastAnimalDone = onDone;
        return true;
      }
      return false;
    },
    stopAnimalRecording() {
      lastAnimalDone = null;
      calls.push({ fn: "stopAnimalRecording" });
    },
  };

  return {
    driver,
    calls,
    setTime: (t: number) => {
      currentTime = t;
    },
    finishAnimal: () => {
      const cb = lastAnimalDone;
      lastAnimalDone = null;
      cb?.();
    },
  };
}

describe("RhymeAudioController contracts", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("enforces Mode 1 (playName): ducks song to 35% of baseVol, restores after clip.dur + 0.15s, latest tap wins", () => {
    const spy = createSpyDriver();
    const stopGlobalAudio = vi.fn();
    const ctrl = new RhymeAudioController({
      pack: TEST_PACK,
      driver: spy.driver,
      isSoundOn: () => true,
      stopGlobalAudio,
    });

    ctrl.playRhyme("headshoulders");
    expect(stopGlobalAudio).toHaveBeenCalledTimes(1);
    expect(ctrl.getSongVolume()).toBe(1);

    // First tap: head -> restore at (head.dur + 0.15)s
    const headMs = Math.round((RHYME_NAME_CLIPS.head.dur + 0.15) * 1000);
    const eyesMs = Math.round((RHYME_NAME_CLIPS.eyes.dur + 0.15) * 1000);
    const noseMs = Math.round((RHYME_NAME_CLIPS.nose.dur + 0.15) * 1000);
    ctrl.playName("head");
    expect(ctrl.getSongVolume()).toBeCloseTo(0.35, 5);
    expect(ctrl.isSongPausedForTap()).toBe(false);

    // Second tap before timer finishes overrides first tap
    const halfHead = Math.floor(headMs / 2);
    vi.advanceTimersByTime(halfHead);
    ctrl.playName("eyes");
    vi.advanceTimersByTime(Math.floor(eyesMs / 2));
    // Still ducked because latest tap (eyes) has not ended
    expect(ctrl.getSongVolume()).toBeCloseTo(0.35, 5);

    vi.advanceTimersByTime(eyesMs);
    expect(ctrl.getSongVolume()).toBe(1);
    expect(ctrl.getActiveTapMode()).toBe("none");

    // Softer mode ducks 0.75 * 0.35 = 0.2625
    expect(ctrl.toggleSofter()).toBe(true);
    ctrl.playName("nose");
    expect(ctrl.getSongVolume()).toBeCloseTo(0.75 * 0.35, 5);
    vi.advanceTimersByTime(noseMs + 50);
    expect(ctrl.getSongVolume()).toBeCloseTo(0.75, 5);
  });

  it("enforces Mode 2 (sequencedNameAnimal): pause -> name -> real animal alone -> resume only after completion", () => {
    const spy = createSpyDriver({ hasAnimalRecording: true });
    const ctrl = new RhymeAudioController({
      pack: TEST_PACK,
      driver: spy.driver,
      isSoundOn: () => true,
      stopGlobalAudio: vi.fn(),
    });

    const mary = RHYME_SPRITE_SEGMENTS.find((s) => s.id === "mary")!;
    ctrl.playRhyme("mary");
    spy.setTime(mary.start + 5);
    ctrl.sequencedNameAnimal("lamb", "sheep");

    expect(ctrl.isSongPausedForTap()).toBe(true);
    expect(spy.calls.some((c) => c.fn === "pauseSong")).toBe(true);
    expect(spy.calls.some((c) => c.fn === "playAnimalRecording")).toBe(false);

    // After lamb.dur + 0.22s: name pauses, sheep recording starts alone
    vi.advanceTimersByTime(Math.round((RHYME_NAME_CLIPS.lamb.dur + 0.22) * 1000) + 10);
    expect(spy.calls.some((c) => c.fn === "playAnimalRecording" && c.arg === "sheep")).toBe(true);
    expect(ctrl.isSongPausedForTap()).toBe(true);

    // Song resumes ONLY when animal recording completes
    spy.finishAnimal();
    expect(ctrl.isSongPausedForTap()).toBe(false);
    expect(spy.calls.some((c) => c.fn === "resumeSong")).toBe(true);
  });

  it("resumes immediately in Mode 2 when no animal recording is available", () => {
    const spy = createSpyDriver({ hasAnimalRecording: false });
    const ctrl = new RhymeAudioController({
      pack: TEST_PACK,
      driver: spy.driver,
      isSoundOn: () => true,
      stopGlobalAudio: vi.fn(),
    });

    ctrl.playRhyme("macdonald");
    ctrl.sequencedNameAnimal("cow", "cow");
    expect(ctrl.isSongPausedForTap()).toBe(true);

    // cow.dur + 0.22s
    vi.advanceTimersByTime(Math.round((RHYME_NAME_CLIPS.cow.dur + 0.22) * 1000) + 10);
    expect(ctrl.isSongPausedForTap()).toBe(false);
    expect(spy.calls.some((c) => c.fn === "resumeSong")).toBe(true);
  });

  it("enforces Mode 3 (sequencedName) and guarantees stopRhyme cancels any pending resume", () => {
    const spy = createSpyDriver();
    const ctrl = new RhymeAudioController({
      pack: TEST_PACK,
      driver: spy.driver,
      isSoundOn: () => true,
      stopGlobalAudio: vi.fn(),
    });

    ctrl.playRhyme("johnny");
    ctrl.sequencedName("sugar");
    expect(ctrl.isSongPausedForTap()).toBe(true);

    // Stop mid-clip -> stale resume must never fire
    const resumesBefore = spy.calls.filter((c) => c.fn === "resumeSong").length;
    ctrl.stopRhyme();
    vi.advanceTimersByTime(5000);
    const resumesAfter = spy.calls.filter((c) => c.fn === "resumeSong").length;
    expect(resumesAfter).toBe(resumesBefore);
    expect(ctrl.isPlaying()).toBe(false);
    expect(ctrl.getSongVolume()).toBe(1);

    // Complete Mode 3 normally (johnny.dur + 0.22s)
    ctrl.playRhyme("johnny");
    ctrl.sequencedName("johnny");
    expect(ctrl.isSongPausedForTap()).toBe(true);
    vi.advanceTimersByTime(Math.round((RHYME_NAME_CLIPS.johnny.dur + 0.22) * 1000) + 10);
    expect(ctrl.isSongPausedForTap()).toBe(false);
  });

  it("no-ops when muted, freezes finalP on re-tap, and sets finalP=1 at song end", () => {
    const spy = createSpyDriver();
    let soundOn = false;
    const ctrl = new RhymeAudioController({
      pack: TEST_PACK,
      driver: spy.driver,
      isSoundOn: () => soundOn,
      stopGlobalAudio: vi.fn(),
    });

    ctrl.playRhyme("twinkle");
    ctrl.playName("head");
    ctrl.sequencedName("johnny");
    ctrl.sequencedNameAnimal("lamb", "sheep");
    expect(ctrl.isPlaying()).toBe(false);
    expect(spy.calls.some((c) => c.fn === "playSong")).toBe(false);
    expect(spy.calls.some((c) => c.fn === "playNameClip")).toBe(false);

    soundOn = true;
    const jackjill = RHYME_SPRITE_SEGMENTS.find((s) => s.id === "jackjill")!;
    ctrl.playRhyme("jackjill");
    spy.setTime(jackjill.start + jackjill.dur / 2);
    ctrl.toggleRhyme("jackjill");
    expect(ctrl.isPlaying()).toBe(false);
    expect(ctrl.progress()).toBeCloseTo(0.5, 2);

    ctrl.playRhyme("jackjill");
    spy.setTime(jackjill.start + jackjill.dur - 0.04);
    vi.advanceTimersByTime(200);
    expect(ctrl.isPlaying()).toBe(false);
    expect(ctrl.progress()).toBe(1);
  });

  it("supports virtual-clock fixture fallback cleanly with zero external audio calls", () => {
    let nowMs = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => nowMs);
    const ctrl = new RhymeAudioController({
      pack: TEST_PACK,
      isSoundOn: () => true,
      stopGlobalAudio: vi.fn(),
    });
    expect(ctrl.isUsingFixtureFallback()).toBe(true);

    const jackjill = RHYME_SPRITE_SEGMENTS.find((s) => s.id === "jackjill")!;
    const johnnyMs = Math.round((RHYME_NAME_CLIPS.johnny.dur + 0.22) * 1000) + 10;
    ctrl.playRhyme("jackjill");
    nowMs = 1000 + (jackjill.dur * 1000) / 2;
    expect(ctrl.progress()).toBeCloseTo(0.5, 2);

    // Pause during Mode 3 freezes progress
    ctrl.sequencedName("johnny");
    nowMs += johnnyMs;
    expect(ctrl.progress()).toBeCloseTo(0.5, 2);
    vi.advanceTimersByTime(johnnyMs);
    expect(ctrl.isSongPausedForTap()).toBe(false);
  });
});
