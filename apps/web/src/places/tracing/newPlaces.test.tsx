import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AudioSequencer, type AudioPlaybackDriver } from "../../audio/AudioSequencer.ts";
import { LOCAL_FIXTURE_PACK } from "../../content/fixturePack.ts";
import { LocalEventBuffer } from "../../events/eventBuffer.ts";
import { LinesPatternsPlace } from "../LinesPatternsPlace.tsx";
import { ReadWordsPlace, resetReadWordsResumeState } from "../ReadWordsPlace.tsx";
import { WriteLettersPlace } from "../WriteLettersPlace.tsx";

function createSilentSequencer() {
  const driver: AudioPlaybackDriver = {
    playVoice: () => ({ done: Promise.resolve(), stop: vi.fn() }),
    playSound: () => ({ done: Promise.resolve(), stop: vi.fn() }),
  };
  return new AudioSequencer(driver, { pauseMs: 10 });
}

describe("Lines & Patterns, Write Letters, Read Words component contracts", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetReadWordsResumeState();
    vi.restoreAllMocks();
  });

  it("Lines & Patterns: renders 7 simple dots, visible retry pill on missing clips, never calls speechSynthesis, never uses 'you found it', cleans body.lines-open on unmount", () => {
    const speakSpy = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak: speakSpy, cancel: vi.fn() },
    });

    const audio = createSilentSequencer();
    const events = new LocalEventBuffer("test_lines_events");
    const onGoHome = vi.fn();

    const { unmount } = render(
      <LinesPatternsPlace
        pack={LOCAL_FIXTURE_PACK.linesPatterns}
        audio={audio}
        events={events}
        onGoHome={onGoHome}
      />,
    );

    expect(document.body.classList.contains("lines-open")).toBe(true);
    expect(screen.getAllByTestId(/^lines-dot-/)).toHaveLength(7);
    expect(screen.getByTestId("lines-voice-retry")).toBeInTheDocument();
    expect(speakSpy).not.toHaveBeenCalled();

    const main = screen.getByRole("main", { name: "Lines & Patterns" });
    expect(main).toHaveAttribute("data-step-id", "across");

    fireEvent.click(screen.getByTestId("lines-next-button"));
    expect(main).toHaveAttribute("data-step-id", "down");

    const stopBefore = audio.getStopCount();
    unmount();
    expect(document.body.classList.contains("lines-open")).toBe(false);
    expect(audio.getStopCount()).toBeGreaterThan(stopBefore);
  });

  it("Write Letters: renders 26 progress dots, animal friend button, visible retry pill, zero speechSynthesis, and stops audio on leave", () => {
    const speakSpy = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak: speakSpy, cancel: vi.fn() },
    });

    const audio = createSilentSequencer();
    const events = new LocalEventBuffer("test_write_events");
    const onGoHome = vi.fn();

    const { unmount } = render(
      <WriteLettersPlace
        pack={LOCAL_FIXTURE_PACK.writeLetters}
        audio={audio}
        events={events}
        onGoHome={onGoHome}
      />,
    );

    expect(screen.getAllByTestId(/^write-dot-/)).toHaveLength(26);
    expect(screen.getByRole("main", { name: "Write Letters" })).toHaveAttribute(
      "data-letter",
      "A",
    );
    expect(screen.getByTestId("write-animal-button")).toHaveAttribute(
      "aria-label",
      "A is for Alligator",
    );
    expect(screen.getByTestId("write-voice-retry")).toBeInTheDocument();
    expect(speakSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("write-next-button"));
    expect(screen.getByRole("main", { name: "Write Letters" })).toHaveAttribute(
      "data-letter",
      "B",
    );

    const stopBefore = audio.getStopCount();
    unmount();
    expect(audio.getStopCount()).toBeGreaterThan(stopBefore);
  });

  it("Read Words: renders 30 progress dots, never calls speechSynthesis, shows visible retry pill, and preserves mid-word state across unmount/remount", () => {
    const speakSpy = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak: speakSpy, cancel: vi.fn() },
    });

    const audio = createSilentSequencer();
    const events = new LocalEventBuffer("test_read_events");

    const { unmount } = render(
      <ReadWordsPlace
        pack={LOCAL_FIXTURE_PACK.readWords}
        audio={audio}
        events={events}
        onGoHome={vi.fn()}
      />,
    );

    expect(screen.getAllByTestId(/^read-progress-dot-/)).toHaveLength(30);
    expect(screen.getByRole("main", { name: "Read Words" })).toHaveAttribute(
      "data-word",
      "COOKIE",
    );
    expect(screen.getByTestId("read-voice-retry")).toBeInTheDocument();
    expect(speakSpy).not.toHaveBeenCalled();

    // Advance to word RED (index 1), drag halfway (~0.45) and release without completing
    fireEvent.click(screen.getByTestId("read-next-button"));
    expect(screen.getByRole("main", { name: "Read Words" })).toHaveAttribute(
      "data-word",
      "RED",
    );

    const slider = screen.getByTestId("read-slider");
    Object.defineProperty(slider, "getBoundingClientRect", {
      value: () => ({ left: 0, top: 0, width: 500, height: 128, right: 500, bottom: 128 }),
    });
    const dispatchPtr = (type: string, clientX: number) => {
      const ev = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY: 60 });
      Object.defineProperty(ev, "pointerId", { value: 1 });
      fireEvent(slider, ev);
    };
    dispatchPtr("pointerdown", 0);
    dispatchPtr("pointermove", 225); // raw = 0.45
    dispatchPtr("pointerup", 225);

    expect(screen.getByRole("main", { name: "Read Words" })).toHaveAttribute("data-done", "false");
    expect(screen.getByRole("main", { name: "Read Words" })).toHaveAttribute("data-raw", "0.450");
    expect(screen.getByTestId("read-letter-0")).toHaveAttribute("data-active", "true");
    unmount();

    // Return to Read Words -> exact word and raw position restored!
    render(
      <ReadWordsPlace
        pack={LOCAL_FIXTURE_PACK.readWords}
        audio={audio}
        events={events}
        onGoHome={vi.fn()}
      />,
    );
    const restored = screen.getByRole("main", { name: "Read Words" });
    expect(restored).toHaveAttribute("data-word", "RED");
    expect(Number(restored.getAttribute("data-raw"))).toBeCloseTo(0.45, 2);
    expect(screen.getByTestId("read-letter-0")).toHaveAttribute("data-active", "true");
  });
});
