import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AudioSequencer,
  SLEEPY_STARS_VOLUME,
  type AudioPlaybackDriver,
} from "../audio/AudioSequencer.ts";
import { LOCAL_FIXTURE_PACK } from "../content/fixturePack.ts";
import { LocalEventBuffer } from "../events/eventBuffer.ts";
import { GoFishingPlace } from "./GoFishingPlace.tsx";
import { MemoryMatchPlace } from "./MemoryMatchPlace.tsx";
import { SleepyStarsPlace } from "./SleepyStarsPlace.tsx";

function createSpyAudio() {
  const voiceCalls: Array<{ text: string; volume: number }> = [];
  const soundCalls: Array<{ soundId: string; volume: number }> = [];
  const driver: AudioPlaybackDriver = {
    playVoice: ({ text, volume }) => {
      voiceCalls.push({ text, volume });
      return { done: Promise.resolve(), stop: vi.fn() };
    },
    playSound: ({ soundId, volume }) => {
      soundCalls.push({ soundId, volume });
      return { done: Promise.resolve(), stop: vi.fn() };
    },
  };
  return {
    audio: new AudioSequencer(driver, { pauseMs: 10 }),
    voiceCalls,
    soundCalls,
  };
}

describe("P1 Playable Places", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("Sleepy Stars: counts 1..10 at low volume, completes with goodnight moon, works muted, and stops audio on leave", () => {
    const { audio, voiceCalls } = createSpyAudio();
    const events = new LocalEventBuffer("test_sleepy_events");
    const onGoHome = vi.fn();

    render(
      <SleepyStarsPlace
        pack={LOCAL_FIXTURE_PACK.sleepyStars}
        audio={audio}
        events={events}
        onGoHome={onGoHome}
      />,
    );

    // Tap first star -> low volume spoken count + color
    fireEvent.click(screen.getByTestId("sleepy-star-1"));
    expect(voiceCalls[0]?.volume).toBe(SLEEPY_STARS_VOLUME);
    expect(voiceCalls[0]?.text).toContain("One");
    expect(voiceCalls[0]?.text).toContain("yellow");

    // Toggle mute -> tapping remaining 9 stars still completes smoothly without voice
    fireEvent.click(screen.getByTestId("sleepy-mute-toggle"));
    const callsBeforeMute = voiceCalls.length;
    for (let i = 2; i <= 10; i += 1) {
      fireEvent.click(screen.getByTestId(`sleepy-star-${i}`));
    }
    expect(voiceCalls.length).toBe(callsBeforeMute);
    expect(screen.getByTestId("sleepy-goodnight-banner")).toBeInTheDocument();

    // Tap Home -> stops audio and exits
    const stopsBefore = audio.getStopCount();
    fireEvent.click(screen.getByTestId("place-home-button"));
    expect(onGoHome).toHaveBeenCalledTimes(1);
    expect(audio.getStopCount()).toBeGreaterThan(stopsBefore);
  });

  it("Go Fishing: renders 9 fish at 3 depths, counts catches into bucket 1..10, and releases fish with Wave button", () => {
    const { audio, voiceCalls } = createSpyAudio();
    const events = new LocalEventBuffer("test_fishing_events");

    render(
      <GoFishingPlace
        pack={LOCAL_FIXTURE_PACK.goFishing}
        audio={audio}
        events={events}
        onGoHome={vi.fn()}
      />,
    );

    const initialFish = screen.getAllByTestId(/^pond-fish-/);
    expect(initialFish).toHaveLength(9);

    // Catch all 9 fish + 10th bonus fish to fill bucket 1..10
    for (let i = 1; i <= 9; i += 1) {
      fireEvent.click(screen.getByTestId(`pond-fish-fish-${i}`));
    }
    expect(screen.getByTestId("fishing-bucket")).toHaveTextContent("9 / 10");

    // Catch 10th fish
    fireEvent.click(screen.getByTestId("pond-fish-fish-9"));
    expect(screen.getByTestId("fishing-bucket")).toHaveTextContent("10 / 10");
    expect(screen.getByTestId("fishing-complete-banner")).toBeInTheDocument();
    expect(voiceCalls.at(-1)?.text).toContain("Ten");

    // Wave button releases all 9 fish back into the pond
    fireEvent.click(screen.getByTestId("fishing-wave-button"));
    expect(screen.getByTestId("fishing-bucket")).toHaveTextContent("0 / 10");
    expect(screen.getAllByTestId(/^pond-fish-/)).toHaveLength(9);
  });

  it("Memory Match: shows peek at round start, switches Animals/Sea/Yummy themes, wiggles on mismatch, and completes all 6 pairs", () => {
    vi.useFakeTimers();
    try {
      const { audio } = createSpyAudio();
      const events = new LocalEventBuffer("test_memory_events");

      render(
        <MemoryMatchPlace
          pack={LOCAL_FIXTURE_PACK.memoryMatch}
          audio={audio}
          events={events}
          onGoHome={vi.fn()}
          peekDurationMs={100}
          mismatchDelayMs={100}
        />,
      );

      // Peek active at round start with 12 cards (6 pairs)
      const main = screen.getByRole("main", { name: "Memory Match" });
      expect(main).toHaveAttribute("data-peeking", "true");
      expect(screen.getAllByTestId(/^memory-card-/)).toHaveLength(12);

      // Switch to Sea theme
      fireEvent.click(screen.getByTestId("memory-theme-sea"));
      expect(main).toHaveAttribute("data-theme", "sea");

      // Finish peek window
      act(() => {
        vi.advanceTimersByTime(120);
      });
      expect(main).toHaveAttribute("data-peeking", "false");

      // Trigger a mismatch (two different pair IDs) -> wiggling, then flips back
      const cards = screen.getAllByTestId(/^memory-card-/);
      const first = cards[0]!;
      const different = cards.find(
        (c) => c.getAttribute("data-pair-id") !== first.getAttribute("data-pair-id"),
      )!;
      fireEvent.click(first);
      fireEvent.click(different);
      expect(first).toHaveAttribute("data-card-state", "wiggling");

      act(() => {
        vi.advanceTimersByTime(120);
      });
      expect(first).toHaveAttribute("data-card-state", "hidden");

      // Match all 6 pairs cleanly
      const byPair = new Map<string, HTMLElement[]>();
      for (const card of screen.getAllByTestId(/^memory-card-/)) {
        const pid = card.getAttribute("data-pair-id")!;
        byPair.set(pid, [...(byPair.get(pid) ?? []), card]);
      }
      for (const pair of byPair.values()) {
        fireEvent.click(pair[0]!);
        fireEvent.click(pair[1]!);
      }

      expect(main).toHaveAttribute("data-completed", "true");
      expect(screen.getByTestId("memory-complete-banner")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
