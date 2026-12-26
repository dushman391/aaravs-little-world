import { RHYME_SPRITE_SEGMENTS } from "@alw/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AudioSequencer, type AudioPlaybackDriver } from "../../audio/AudioSequencer.ts";
import { LOCAL_FIXTURE_PACK } from "../../content/fixturePack.ts";
import { LocalEventBuffer } from "../../events/eventBuffer.ts";
import { NurseryRhymesPlace } from "../NurseryRhymesPlace.tsx";

function createTestAudio() {
  const driver: AudioPlaybackDriver = {
    playVoice: () => ({ done: Promise.resolve(), stop: vi.fn() }),
    playSound: () => ({ done: Promise.resolve(), stop: vi.fn() }),
  };
  return new AudioSequencer(driver);
}

describe("NurseryRhymesPlace (12 book scenes + tap audio modes + no-leak)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders picker with 12 rhymes, defaults to idle Twinkle scene, and toggles volume 1.0/0.75 without persisting", () => {
    const audio = createTestAudio();
    const events = new LocalEventBuffer("test_rhymes_events");
    const onGoHome = vi.fn();

    render(
      <NurseryRhymesPlace
        pack={LOCAL_FIXTURE_PACK.nurseryRhymes}
        audio={audio}
        events={events}
        onGoHome={onGoHome}
      />,
    );

    const main = screen.getByRole("main", { name: "Nursery Rhymes" });
    expect(main).toHaveAttribute("data-scene-rhyme", "twinkle");
    expect(main).toHaveAttribute("data-active-rhyme", "");
    expect(main).toHaveAttribute("data-fixture-audio", "true");
    expect(screen.getAllByTestId(/^rhyme-btn-/)).toHaveLength(12);

    const volBtn = screen.getByTestId("rhyme-vol-toggle");
    expect(volBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(volBtn);
    expect(volBtn).toHaveAttribute("aria-pressed", "true");
    // Only the test event buffer key is stored; volume toggle is never persisted
    expect(Object.keys(window.localStorage)).toEqual(["test_rhymes_events"]);
  });

  it("switches through all 12 rhymes, mounts inline 1600x900 SVG with book filters, and enforces tap modes", () => {
    vi.useFakeTimers();
    try {
      const audio = createTestAudio();
      const events = new LocalEventBuffer("test_rhymes_all12");
      const onGoHome = vi.fn();

      render(
        <NurseryRhymesPlace
          pack={LOCAL_FIXTURE_PACK.nurseryRhymes}
          audio={audio}
          events={events}
          onGoHome={onGoHome}
        />,
      );

      const main = screen.getByRole("main", { name: "Nursery Rhymes" });
      for (const rhyme of RHYME_SPRITE_SEGMENTS) {
        const btn = screen.getByTestId(`rhyme-btn-${rhyme.id}`);
        fireEvent.click(btn);
        expect(main).toHaveAttribute("data-scene-rhyme", rhyme.id);
        expect(main).toHaveAttribute("data-active-rhyme", rhyme.id);
        expect(btn).toHaveClass("playing");

        const svg = main.querySelector(".jj-book svg");
        expect(svg).not.toBeNull();
        expect(svg?.getAttribute("viewBox")).toBe("0 0 1600 900");
        expect(svg?.getAttribute("preserveAspectRatio")).toBe("xMidYMid slice");
      }

      // Visual-only check: Bus horn tap plays zero voice/sound
      const diag = (
        window as unknown as {
          __ALW_RHYMES__?: {
            getActiveTapMode: () => string;
            getSongVolume: () => number;
            isPausedForTap: () => boolean;
          };
        }
      ).__ALW_RHYMES__!;

      fireEvent.click(screen.getByTestId("rhyme-btn-bus"));
      fireEvent.click(screen.getByTestId("rhyme-hotspot-horn"));
      expect(diag.getActiveTapMode()).toBe("none");
      expect(diag.isPausedForTap()).toBe(false);

      // Duck mode check: Head Shoulders body part tap
      fireEvent.click(screen.getByTestId("rhyme-btn-headshoulders"));
      fireEvent.click(screen.getByTestId("rhyme-hotspot-nose"));
      expect(diag.getActiveTapMode()).toBe("duck");
      expect(diag.getSongVolume()).toBeCloseTo(0.35, 4);

      // Pause->answer->resume check: Johnny tap
      fireEvent.click(screen.getByTestId("rhyme-btn-johnny"));
      fireEvent.click(screen.getByTestId("rhyme-hotspot-sugar"));
      expect(diag.getActiveTapMode()).toBe("pause_name_resume");
      expect(diag.isPausedForTap()).toBe(true);

      // Leave stops everything cold
      const stopsBefore = audio.getStopCount();
      fireEvent.click(screen.getByTestId("place-home-button"));
      expect(onGoHome).toHaveBeenCalledTimes(1);
      expect(audio.getStopCount()).toBeGreaterThan(stopsBefore);
    } finally {
      vi.useRealTimers();
    }
  });
});
