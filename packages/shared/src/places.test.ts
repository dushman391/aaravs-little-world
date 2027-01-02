import { describe, expect, it } from "vitest";
import { ALL_PLACES, APP_NAME, PLAYABLE_PLACE_IDS, TOP_10_PLACES } from "./index.ts";

describe("TOP_10_PLACES", () => {
  it("contains exactly the 10 proven places from AGENTS.md", () => {
    expect(TOP_10_PLACES).toHaveLength(10);
    expect(TOP_10_PLACES.map((p) => p.label)).toEqual([
      "Nursery Rhymes",
      "Go Fishing",
      "School Day",
      "Memory Match",
      "Spinning Globe",
      "Sleepy Stars",
      "Write Letters",
      "Sink or Float",
      "Picture Puzzle",
      "Read Words",
    ]);
  });

  it("has unique place IDs and valid hex color tokens", () => {
    const ids = new Set(TOP_10_PLACES.map((p) => p.id));
    expect(ids.size).toBe(10);
    for (const place of TOP_10_PLACES) {
      expect(place.accentColor).toMatch(/^#[0-9A-F]{6}$/i);
      expect(place.surfaceColor).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it("exports ALL_PLACES (11) adding Lines & Patterns and marks 7 playable places", () => {
    expect(ALL_PLACES).toHaveLength(11);
    expect(ALL_PLACES.at(-1)?.id).toBe("lines-patterns");
    expect(PLAYABLE_PLACE_IDS).toEqual([
      "nursery-rhymes",
      "sleepy-stars",
      "go-fishing",
      "memory-match",
      "lines-patterns",
      "write-letters",
      "read-words",
    ]);
  });

  it("exports the canonical app name", () => {
    expect(APP_NAME).toBe("Aru Valley");
  });
});
