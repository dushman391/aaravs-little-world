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

    // First tap: head (dur 0.73 -> restore at 880ms)
    ctrl.playName("head");
    expect(ctrl.getSongVolume()).toBeCloseTo(0.35, 5);
    expect(ctrl.isSongPausedForTap()).toBe(false);

    // Second tap before timer finishes overrides first tap (eyes: dur 2.00 -> 2150ms)
    vi.advanceTimersByTime(500);
    ctrl.playName("eyes");
    vi.advanceTimersByTime(500);
    // Still ducked because latest tap (eyes) has not ended
    expect(ctrl.getSongVolume()).toBeCloseTo(0.35, 5);

    vi.advanceTimersByTime(1650);
    expect(ctrl.getSongVolume()).toBe(1);
    expect(ctrl.getActiveTapMode()).toBe("none");

    // Softer mode ducks 0.75 * 0.35 = 0.2625
    expect(ctrl.toggleSofter()).toBe(true);
    ctrl.playName("nose");
    expect(ctrl.getSongVolume()).toBeCloseTo(0.75 * 0.35, 5);
    vi.advanceTimersByTime(1490);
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

    ctrl.playRhyme("mary");
    spy.setTime(195);
    ctrl.sequencedNameAnimal("lamb", "sheep");

    expect(ctrl.isSongPausedForTap()).toBe(true);
    expect(spy.calls.some((c) => c.fn === "pauseSong")).toBe(true);
    expect(spy.calls.some((c) => c.fn === "playAnimalRecording")).toBe(false);

    // After lamb dur (1.66s) + 0.22s = 1880ms: name pauses, sheep recording starts alone
    vi.advanceTimersByTime(1880);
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

    // cow dur (0.75s) + 0.22s = 970ms
    vi.advanceTimersByTime(970);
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

    // Complete Mode 3 normally (johnny dur 0.94 + 0.22 = 1160ms)
    ctrl.playRhyme("johnny");
    ctrl.sequencedName("johnny");
    expect(ctrl.isSongPausedForTap()).toBe(true);
    vi.advanceTimersByTime(1160);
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
    ctrl.playRhyme("jackjill"); // start 31.55, dur 11.48
    spy.setTime(31.55 + 5.74);
    ctrl.toggleRhyme("jackjill");
    expect(ctrl.isPlaying()).toBe(false);
    expect(ctrl.progress()).toBeCloseTo(0.5, 2);

    ctrl.playRhyme("jackjill");
    spy.setTime(31.55 + 11.48 - 0.04);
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

    ctrl.playRhyme("jackjill"); // dur 11.48s
    nowMs = 6740;
    expect(ctrl.progress()).toBeCloseTo(0.5, 2);

    // Pause during Mode 3 freezes progress
    ctrl.sequencedName("johnny");
    nowMs = 7900;
    expect(ctrl.progress()).toBeCloseTo(0.5, 2);
    vi.advanceTimersByTime(1160);
    expect(ctrl.isSongPausedForTap()).toBe(false);
  });
});
