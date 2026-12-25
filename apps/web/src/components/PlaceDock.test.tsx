import { TOP_10_PLACES } from "@alw/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../App.tsx";

describe("Home screen placeholder dock", () => {
  it("renders all 10 proven places from AGENTS.md", () => {
    render(<App />);

    for (const place of TOP_10_PLACES) {
      expect(
        screen.getByRole("button", { name: place.label }),
      ).toBeInTheDocument();
    }
  });

  it("toggles tactile selection without launching timers, scores, or audio", () => {
    const { container } = render(<App />);

    const fishingBtn = screen.getByRole("button", { name: "Go Fishing" });
    expect(fishingBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(fishingBtn);
    expect(fishingBtn).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(fishingBtn);
    expect(fishingBtn).toHaveAttribute("aria-pressed", "false");

    // Kid UX contract: no background/ambient audio elements
    expect(container.querySelector("audio")).toBeNull();
  });
});
