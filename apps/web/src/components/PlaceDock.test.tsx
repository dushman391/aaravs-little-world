import { TOP_10_PLACES } from "@alw/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.tsx";

describe("Home screen floating medallion dock", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it("renders all 10 proven places as icon-only circular buttons with aria-labels and marks the 4 playable places", () => {
    render(<App />);

    for (const place of TOP_10_PLACES) {
      const btn = screen.getByRole("button", { name: place.label });
      expect(btn).toBeInTheDocument();
      // Pure visual medallions: no visible text labels below circles (SVG A/B art exempted)
      expect(btn.querySelector(".place-tile__label")).toBeNull();
    }

    expect(screen.getByRole("button", { name: "Nursery Rhymes" })).toHaveAttribute(
      "data-playable",
      "true",
    );
    expect(screen.getByRole("button", { name: "Sleepy Stars" })).toHaveAttribute(
      "data-playable",
      "true",
    );
    expect(screen.getByRole("button", { name: "Go Fishing" })).toHaveAttribute(
      "data-playable",
      "true",
    );
    expect(screen.getByRole("button", { name: "Memory Match" })).toHaveAttribute(
      "data-playable",
      "true",
    );
  });

  it("plays squash-pop launch then navigates into a playable place and returns cleanly via Home without ambient audio", async () => {
    const { container } = render(<App />);

    const goFishing = screen.getByRole("button", { name: "Go Fishing" });
    fireEvent.click(goFishing);
    expect(goFishing).toHaveClass("place-tile--popping");

    // Double-tap while launching does not break navigation
    fireEvent.click(goFishing);

    expect(
      await screen.findByRole("main", { name: "Go Fishing" }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/place/go-fishing");

    fireEvent.click(screen.getByTestId("place-home-button"));
    expect(
      screen.getByRole("main", { name: "Aarav's Little World" }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");

    // Kid UX contract: no background/ambient audio elements
    expect(container.querySelector("audio")).toBeNull();
  });

  it("suppresses accidental navigation when a medallion is dragged instead of tapped", () => {
    render(<App />);

    const memoryMatch = screen.getByRole("button", { name: "Memory Match" });
    fireEvent.pointerDown(memoryMatch, { pointerId: 1, clientX: 200, clientY: 200 });
    fireEvent.pointerMove(memoryMatch, { pointerId: 1, clientX: 280, clientY: 220 });
    fireEvent.pointerUp(memoryMatch, { pointerId: 1, clientX: 280, clientY: 220 });
    fireEvent.click(memoryMatch);

    expect(window.location.pathname).toBe("/");
    expect(
      screen.getByRole("main", { name: "Aarav's Little World" }),
    ).toBeInTheDocument();
  });

  it("toggles aria-pressed playfully for upcoming places without navigating", () => {
    render(<App />);

    const schoolDay = screen.getByRole("button", { name: "School Day" });
    expect(schoolDay).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(schoolDay);
    expect(schoolDay).toHaveAttribute("aria-pressed", "true");
    expect(window.location.pathname).toBe("/");

    fireEvent.click(schoolDay);
    expect(schoolDay).toHaveAttribute("aria-pressed", "false");
  });

  it("navigates immediately without launch delay when prefers-reduced-motion is enabled", () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    try {
      render(<App />);
      fireEvent.click(screen.getByRole("button", { name: "Go Fishing" }));
      expect(screen.getByRole("main", { name: "Go Fishing" })).toBeInTheDocument();
      expect(window.location.pathname).toBe("/place/go-fishing");
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
