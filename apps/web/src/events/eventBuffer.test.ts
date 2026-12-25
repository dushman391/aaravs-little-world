import { beforeEach, describe, expect, it } from "vitest";
import { LocalEventBuffer } from "./eventBuffer.ts";

describe("LocalEventBuffer", () => {
  const storageKey = "alw_test_events_v1";

  beforeEach(() => {
    window.localStorage.clear();
  });

  it("records schema-validated v1 events locally and restores them across reloads", () => {
    const buffer = new LocalEventBuffer(storageKey);
    buffer.record({ type: "session_start", ts: 1766670000000 });
    buffer.record({
      type: "place_open",
      placeId: "sleepy-stars",
      skillId: "numeracy.count-1-10",
      ts: 1766670001000,
    });
    buffer.record({
      type: "place_close",
      placeId: "sleepy-stars",
      ts: 1766670005000,
      durationMs: 4000,
    });

    const reloaded = new LocalEventBuffer(storageKey);
    expect(reloaded.getAll()).toHaveLength(3);
    expect(reloaded.getAll()[2]).toEqual({
      schemaVersion: 1,
      type: "place_close",
      placeId: "sleepy-stars",
      ts: 1766670005000,
      durationMs: 4000,
    });
  });

  it("throws when attempting to record a schema-invalid event", () => {
    const buffer = new LocalEventBuffer(storageKey);
    expect(() =>
      buffer.record({
        type: "attempt",
        ts: 1766670000000,
        // missing required placeId
      }),
    ).toThrow(/Invalid LearningEvent v1/);
  });

  it("enforces bounded buffer size", () => {
    const buffer = new LocalEventBuffer(storageKey, 3);
    for (let i = 1; i <= 5; i += 1) {
      buffer.record({
        type: "success",
        placeId: "go-fishing",
        skillId: "numeracy.count-1-10",
        ts: 1766670000000 + i,
      });
    }
    expect(buffer.getAll()).toHaveLength(3);
    expect(buffer.getAll()[0]?.ts).toBe(1766670000003);
  });
});
