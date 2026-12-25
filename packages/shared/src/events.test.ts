import { describe, expect, it } from "vitest";
import { EVENT_SCHEMA_VERSION, validateLearningEvent } from "./events.ts";

describe("LearningEvent schema v1 validation", () => {
  it("accepts valid session and place events", () => {
    expect(
      validateLearningEvent({
        schemaVersion: EVENT_SCHEMA_VERSION,
        type: "session_start",
        ts: 1766670000000,
      }),
    ).toEqual({ valid: true, errors: [] });

    expect(
      validateLearningEvent({
        schemaVersion: EVENT_SCHEMA_VERSION,
        type: "success",
        placeId: "sleepy-stars",
        skillId: "numeracy.count-1-10",
        ts: 1766670001000,
        durationMs: 420,
      }),
    ).toEqual({ valid: true, errors: [] });
  });

  it("rejects wrong schemaVersion, unknown types, missing placeId, and negative durationMs", () => {
    const res = validateLearningEvent({
      schemaVersion: 2,
      type: "bogus",
      ts: -1,
      durationMs: -50,
    });
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(4);

    const missingPlace = validateLearningEvent({
      schemaVersion: 1,
      type: "attempt",
      ts: 1766670001000,
    });
    expect(missingPlace.valid).toBe(false);
    expect(missingPlace.errors[0]).toContain("placeId is required");
  });

  it("rejects unexpected extra fields to prevent accidental child PII leakage", () => {
    const res = validateLearningEvent({
      schemaVersion: 1,
      type: "place_open",
      placeId: "go-fishing",
      ts: 1766670001000,
      childName: "Aarav",
    });
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('unexpected field "childName"'))).toBe(true);
  });
});
