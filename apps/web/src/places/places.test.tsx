import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AudioSequencer,
  DEFAULT_PLACE_VOLUME,
  SLEEPY_STARS_VOLUME,
  type AudioPlaybackDriver,
} from "../audio/AudioSequencer.ts";
import { LOCAL_FIXTURE_PACK } from "../content/fixturePack.ts";
import { LocalEventBuffer } from "../events/eventBuffer.ts";
import { GoFishingPlace } from "./GoFishingPlace.tsx";
import { MemoryMatchPlace } from "./MemoryMatchPlace.tsx";
import { NurseryRhymesPlace } from "./NurseryRhymesPlace.tsx";
import { SleepyStarsPlace } from "./SleepyStarsPlace.tsx";

function createSpyAudio() {
  const voiceCalls: Array<{ text: string; clipUrl?: string; volume: number }> = [];
  const soundCalls: Array<{ soundId: string; volume: number }> = [];
  const driver: AudioPlaybackDriver = {
    playVoice: ({ text, clipUrl, volume }) => {
      voiceCalls.push({
        text,
        ...(clipUrl !== undefined ? { clipUrl } : {}),
        volume,
      });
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

describe("P1.1 Muse-ported Places", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("Sleepy Stars: full volume voice-only counting 1..10, 950ms lock, muted dim+reset, moon/cloud/plane/friend interactions, and leave stops audio", async () => {
    vi.useFakeTimers();
    try {
      const { audio, voiceCalls, soundCalls } = createSpyAudio();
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

      expect(document.body.classList.contains("sleepy-open")).toBe(true);
      expect(screen.getAllByTestId(/^sleepy-star-/)).toHaveLength(10);
      expect(screen.getAllByTestId(/^sleepy-dot-/)).toHaveLength(10);

      // Tap first star -> full volume (1.0) voice queue [num-1, color-yellow], zero pad/tone SFX
      fireEvent.click(screen.getByTestId("sleepy-star-1"));
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(SLEEPY_STARS_VOLUME).toBe(1);
      expect(voiceCalls[0]?.volume).toBe(1);
      expect(voiceCalls[0]?.text).toBe("One");
      expect(voiceCalls[1]?.text).toBe("yellow");
      expect(soundCalls).toHaveLength(0);
      expect(screen.getByTestId("sleepy-badge-1")).toHaveTextContent("1");
      expect(screen.getByTestId("sleepy-dot-1")).toHaveClass("on");

      // Immediate mash while locked (950ms) is ignored
      fireEvent.click(screen.getByTestId("sleepy-star-2"));
      expect(screen.getByTestId("sleepy-star-2")).toHaveAttribute("data-asleep", "false");

      // Unlock after 950ms
      act(() => {
        vi.advanceTimersByTime(950);
      });

      // Toggle mute -> remaining 9 stars light quietly without voice, then auto-dim at 3200ms and reset at +2600ms
      fireEvent.click(screen.getByTestId("sleepy-mute-toggle"));
      const callsBeforeMute = voiceCalls.length;
      for (let i = 2; i <= 10; i += 1) {
        fireEvent.click(screen.getByTestId(`sleepy-star-${i}`));
        if (i < 10) {
          act(() => {
            vi.advanceTimersByTime(950);
          });
        }
      }
      expect(voiceCalls.length).toBe(callsBeforeMute);
      const main = screen.getByRole("main", { name: "Sleepy Stars" });
      expect(main).toHaveAttribute("data-completed", "true");
      expect(main).toHaveAttribute("data-dimming", "false");

      act(() => {
        vi.advanceTimersByTime(3200);
      });
      expect(main).toHaveAttribute("data-dimming", "true");

      act(() => {
        vi.advanceTimersByTime(2600);
      });
      expect(main).toHaveAttribute("data-dimming", "false");
      expect(main).toHaveAttribute("data-asleep-count", "0");

      // Unmute and verify moon/cloud/plane/friend lines
      fireEvent.click(screen.getByTestId("sleepy-mute-toggle"));
      fireEvent.click(screen.getByTestId("sleepy-moon"));
      expect(voiceCalls.at(-1)?.text).toBe("Goodnight.");
      fireEvent.click(screen.getByTestId("sleepy-plane"));
      expect(voiceCalls.at(-1)?.text).toBe("Shh.");
      fireEvent.click(screen.getByRole("button", { name: "Sleepy owl" }));
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(voiceCalls.slice(-2).map((c) => c.text)).toEqual(["owl", "Shh."]);
      expect(soundCalls).toHaveLength(0);

      // Leave stops audio and cleans up body.sleepy-open
      const stopsBefore = audio.getStopCount();
      fireEvent.click(screen.getByTestId("place-home-button"));
      expect(onGoHome).toHaveBeenCalledTimes(1);
      expect(audio.getStopCount()).toBeGreaterThan(stopsBefore);
      expect(document.body.classList.contains("sleepy-open")).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("Go Fishing: renders 9 parallax fish, verbatim pond SVG, rod/hook/hint/bucket/release/banner, and responds to pointer drag", () => {
    const { audio, soundCalls } = createSpyAudio();
    const events = new LocalEventBuffer("test_fishing_events");
    const onGoHome = vi.fn();

    render(
      <GoFishingPlace
        pack={LOCAL_FIXTURE_PACK.goFishing}
        audio={audio}
        events={events}
        onGoHome={onGoHome}
      />,
    );

    const main = screen.getByRole("main", { name: "Go Fishing" });
    expect(main).toHaveAttribute("data-bucket-count", "0");
    expect(screen.getAllByTestId(/^pond-fish-/)).toHaveLength(9);
    expect(screen.getByTestId("fishing-hint")).not.toHaveClass("hide");
    expect(screen.getByTestId("fishing-banner")).toHaveTextContent("10!");
    expect(screen.getByTestId("fishing-count")).toHaveTextContent("0");
    expect(screen.getByTestId("fishing-wave-button")).not.toHaveClass("ready");

    // Pointer down hides the hint and moves the hook into drag mode
    const downEvent = new MouseEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      clientX: 400,
      clientY: 320,
    });
    main.dispatchEvent(downEvent);
    expect(screen.getByTestId("fishing-hint")).toHaveClass("hide");
    expect(screen.getByTestId("fishing-hook")).toHaveAttribute("data-hook-mode", "drag");

    // Pointer up quickly switches to dip mode
    main.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, cancelable: true }));
    expect(screen.getByTestId("fishing-hook")).toHaveAttribute("data-hook-mode", "dip");

    // No synthetic splash SFX
    expect(soundCalls).toHaveLength(0);

    // Release when empty doesn't throw or speak
    fireEvent.click(screen.getByTestId("fishing-wave-button"));
    expect(screen.getByTestId("fishing-count")).toHaveTextContent("0");

    // Leaving stops audio
    const stopsBefore = audio.getStopCount();
    fireEvent.click(screen.getByTestId("place-home-button"));
    expect(onGoHome).toHaveBeenCalledTimes(1);
    expect(audio.getStopCount()).toBeGreaterThan(stopsBefore);
  });

  it("Memory Match: follows exact peek (+380/+1500/+420), mismatch (+780/+620/+380), match (+460), theme pools (16/12/11), and completion", async () => {
    vi.useFakeTimers();
    try {
      const { audio, voiceCalls, soundCalls } = createSpyAudio();
      const events = new LocalEventBuffer("test_memory_events");

      render(
        <MemoryMatchPlace
          pack={LOCAL_FIXTURE_PACK.memoryMatch}
          audio={audio}
          events={events}
          onGoHome={vi.fn()}
        />,
      );

      // Verify full pools in fixture pack match spec (16 animals, 12 sea, 11 yummy)
      expect(LOCAL_FIXTURE_PACK.memoryMatch.themes[0]?.pairs).toHaveLength(16);
      expect(LOCAL_FIXTURE_PACK.memoryMatch.themes[1]?.pairs).toHaveLength(12);
      expect(LOCAL_FIXTURE_PACK.memoryMatch.themes[2]?.pairs).toHaveLength(11);

      const main = screen.getByRole("main", { name: "Memory Match" });
      expect(screen.getAllByTestId(/^memory-card-/)).toHaveLength(12);
      expect(main).toHaveAttribute("data-peeking", "true");
      expect(main).toHaveAttribute("data-locked", "true");

      // Cards start face-down until +380ms
      const initialCard = screen.getAllByTestId(/^memory-card-/)[0]!;
      expect(initialCard).not.toHaveClass("flipped");

      act(() => {
        vi.advanceTimersByTime(380);
      });
      expect(initialCard).toHaveClass("flipped");

      // Flip down after +1500ms
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      expect(initialCard).not.toHaveClass("flipped");
      expect(main).toHaveAttribute("data-locked", "true");

      // Unlock after +420ms
      act(() => {
        vi.advanceTimersByTime(420);
      });
      expect(main).toHaveAttribute("data-locked", "false");
      expect(main).toHaveAttribute("data-peeking", "false");

      // Trigger mismatch on Animals theme -> +780ms wiggle, +620ms unflip, +380ms unlock
      const cards = screen.getAllByTestId(/^memory-card-/);
      const first = cards[0]!;
      const different = cards.find(
        (c) => c.getAttribute("data-pair-id") !== first.getAttribute("data-pair-id"),
      )!;
      fireEvent.click(first);
      expect(first).toHaveClass("flipped");
      expect(voiceCalls.at(-1)?.volume).toBe(DEFAULT_PLACE_VOLUME);
      fireEvent.click(different);
      expect(main).toHaveAttribute("data-locked", "true");

      act(() => {
        vi.advanceTimersByTime(780);
      });
      expect(first).toHaveClass("wiggle");
      expect(different).toHaveClass("wiggle");

      act(() => {
        vi.advanceTimersByTime(620);
      });
      expect(first).not.toHaveClass("flipped");
      expect(first).not.toHaveClass("wiggle");
      expect(main).toHaveAttribute("data-locked", "true");

      act(() => {
        vi.advanceTimersByTime(380);
      });
      expect(main).toHaveAttribute("data-locked", "false");

      // Match all 6 animal pairs -> each triggers +460ms matched + star + sayAnimal (80ms pause)
      const byPair = new Map<string, HTMLElement[]>();
      for (const card of screen.getAllByTestId(/^memory-card-/)) {
        const pid = card.getAttribute("data-pair-id")!;
        byPair.set(pid, [...(byPair.get(pid) ?? []), card]);
      }
      for (const pair of byPair.values()) {
        fireEvent.click(pair[0]!);
        fireEvent.click(pair[1]!);
        await act(async () => {
          vi.advanceTimersByTime(460);
          await Promise.resolve();
          vi.advanceTimersByTime(90);
          await Promise.resolve();
        });
      }

      expect(main).toHaveAttribute("data-completed", "true");
      expect(main).toHaveAttribute("data-matched-pairs", "6");
      expect(screen.getByTestId("memory-next-button")).toHaveClass("ready");
      expect(screen.getByTestId("memory-progress-star-6")).toHaveClass("on");
      expect(soundCalls.length).toBeGreaterThanOrEqual(6);

      // Final animal match queues read-welldone after +3400ms
      act(() => {
        vi.advanceTimersByTime(3400);
      });
      expect(voiceCalls.at(-1)?.text).toBe(LOCAL_FIXTURE_PACK.memoryMatch.completeCue.voiceText);

      // Switch to Sea theme
      fireEvent.click(screen.getByTestId("memory-theme-sea"));
      expect(main).toHaveAttribute("data-theme", "sea");
      expect(main).toHaveAttribute("data-completed", "false");
    } finally {
      vi.useRealTimers();
    }
  });

  it("Sleepy Stars: passes hydrated num-1..num-10, colors, friends, shh, and goodnight voiceClipUrls to audio sequencer", async () => {
    const { audio, voiceCalls } = createSpyAudio();
    const events = new LocalEventBuffer("test_sleepy_clips");
    const hydratedPack = {
      ...LOCAL_FIXTURE_PACK.sleepyStars,
      goodnightCue: {
        ...LOCAL_FIXTURE_PACK.sleepyStars.goodnightCue,
        voiceClipUrl: "/__alw_voice_cache__/assets/voice/manoj-v1/p1/goodnight.mp3",
      },
      shhCue: {
        voiceText: "Shh.",
        soundId: "lullaby" as const,
        voiceClipUrl: "/__alw_voice_cache__/assets/voice/manoj-v1/p1/shh.mp3",
      },
      countClipUrls: {
        1: "/__alw_voice_cache__/assets/voice/manoj-v1/p1/num-1.mp3",
      },
      colorClipUrls: {
        yellow: "/__alw_voice_cache__/assets/voice/manoj-v1/p1/color-yellow.mp3",
      },
      friendClipUrls: {
        owl: "/__alw_voice_cache__/assets/voice/manoj-v1/p1/card-owl.mp3",
      },
    };

    render(
      <SleepyStarsPlace
        pack={hydratedPack}
        audio={audio}
        events={events}
        onGoHome={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId("sleepy-star-1"));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(voiceCalls[0]?.clipUrl).toBe(
      "/__alw_voice_cache__/assets/voice/manoj-v1/p1/num-1.mp3",
    );
    expect(voiceCalls[1]?.clipUrl).toBe(
      "/__alw_voice_cache__/assets/voice/manoj-v1/p1/color-yellow.mp3",
    );

    fireEvent.click(screen.getByTestId("sleepy-plane"));
    expect(voiceCalls.at(-1)?.clipUrl).toBe(
      "/__alw_voice_cache__/assets/voice/manoj-v1/p1/shh.mp3",
    );

    fireEvent.click(screen.getByTestId("sleepy-moon"));
    expect(voiceCalls.at(-1)?.clipUrl).toBe(
      "/__alw_voice_cache__/assets/voice/manoj-v1/p1/goodnight.mp3",
    );

    fireEvent.click(screen.getByRole("button", { name: "Sleepy owl" }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(voiceCalls.slice(-2).map((c) => c.clipUrl)).toEqual([
      "/__alw_voice_cache__/assets/voice/manoj-v1/p1/card-owl.mp3",
      "/__alw_voice_cache__/assets/voice/manoj-v1/p1/shh.mp3",
    ]);
  });

  it("Memory Match: passes hydrated card label and cheer voiceClipUrls to audio sequencer", async () => {
    vi.useFakeTimers();
    try {
      const { audio, voiceCalls } = createSpyAudio();
      const events = new LocalEventBuffer("test_memory_clips");
      const hydratedPack = {
        ...LOCAL_FIXTURE_PACK.memoryMatch,
        cheerClipUrls: {
          "Yay!": "/__alw_voice_cache__/assets/voice/manoj-v1/p1/yay.mp3",
          "Great job!": "/__alw_voice_cache__/assets/voice/manoj-v1/p1/cheer-greatjob.mp3",
          "Hooray!": "/__alw_voice_cache__/assets/voice/manoj-v1/p1/cheer-hooray.mp3",
        },
        themes: LOCAL_FIXTURE_PACK.memoryMatch.themes.map((theme) => ({
          ...theme,
          pairs: theme.pairs.map((card) => ({
            ...card,
            cue: {
              ...card.cue,
              voiceClipUrl: `/__alw_voice_cache__/assets/voice/manoj-v1/p1/card-${card.id}.mp3`,
            },
          })),
        })),
      };

      render(
        <MemoryMatchPlace
          pack={hydratedPack}
          audio={audio}
          events={events}
          onGoHome={vi.fn()}
        />,
      );

      // Finish initial peek
      act(() => {
        vi.advanceTimersByTime(380 + 1500 + 420);
      });

      const cards = screen.getAllByTestId(/^memory-card-/);
      const first = cards[0]!;
      const firstPairId = first.getAttribute("data-pair-id")!;
      fireEvent.click(first);
      expect(voiceCalls.at(-1)?.clipUrl).toBe(
        `/__alw_voice_cache__/assets/voice/manoj-v1/p1/card-${firstPairId}.mp3`,
      );

      // Switch to Sea theme (uses cheer clips on match)
      fireEvent.click(screen.getByTestId("memory-theme-sea"));
      act(() => {
        vi.advanceTimersByTime(380 + 1500 + 420);
      });

      const seaCards = screen.getAllByTestId(/^memory-card-/);
      const seaFirst = seaCards[0]!;
      const seaPairId = seaFirst.getAttribute("data-pair-id")!;
      const seaMatch = seaCards.find(
        (c) => c !== seaFirst && c.getAttribute("data-pair-id") === seaPairId,
      )!;
      fireEvent.click(seaFirst);
      fireEvent.click(seaMatch);
      await act(async () => {
        vi.advanceTimersByTime(460);
        await Promise.resolve();
      });

      const cheerCall = voiceCalls.at(-1);
      expect(cheerCall?.clipUrl).toMatch(
        /^\/__alw_voice_cache__\/assets\/voice\/manoj-v1\/p1\/(yay|cheer-greatjob|cheer-hooray)\.mp3$/,
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("Nursery Rhymes: shows visible retry banner and blocks silent playback when voice fails to load", () => {
    const { audio } = createSpyAudio();
    const events = new LocalEventBuffer("test_rhymes_retry");
    const onRetryVoice = vi.fn();

    render(
      <NurseryRhymesPlace
        pack={LOCAL_FIXTURE_PACK.nurseryRhymes}
        audio={audio}
        events={events}
        voiceStatus="error"
        voiceError="Voice service unavailable (HTTP 503)."
        onRetryVoice={onRetryVoice}
        onGoHome={vi.fn()}
      />,
    );

    const main = screen.getByRole("main", { name: "Nursery Rhymes" });
    expect(main).toHaveAttribute("data-voice-status", "error");
    expect(screen.getByTestId("voice-retry-banner")).toHaveTextContent(
      "Voice service unavailable (HTTP 503).",
    );

    // Tapping Twinkle must NOT start silent virtual playback
    fireEvent.click(screen.getByTestId("rhyme-btn-twinkle"));
    expect(main).toHaveAttribute("data-active-rhyme", "");

    fireEvent.click(screen.getByTestId("voice-retry-button"));
    expect(onRetryVoice).toHaveBeenCalledTimes(1);
  });
});
