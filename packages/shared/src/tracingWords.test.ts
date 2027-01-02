import { describe, expect, it } from "vitest";
import {
  EVENT_SCHEMA_VERSION,
  NO_REAL_SOUND_ANIMALS,
  READ_WORDS_ITEMS,
  READ_WORDS_PHONEME_IDS,
  READ_WORD_REUSABLE_P1_KEYS,
  SIMPLE_LINES_STEPS,
  VOICE_PACK_ALLOWED_OBJECT_KEYS,
  VOICE_PACK_EXT_CLIP_KEYS,
  VOICE_PACK_P1_CLIP_KEYS,
  WRITE_LETTERS_ITEMS,
  validateLearningEvent,
  validateVoicePackManifest,
} from "./index.ts";

describe("Tracing & Words shared content schemas", () => {
  it("contains strictly the 7 simple Lines & Patterns steps (excluding all 35 complicated/picture levels)", () => {
    expect(SIMPLE_LINES_STEPS.map((s) => s.id)).toEqual([
      "across",
      "down",
      "slantdown",
      "slantup",
      "zigzag",
      "castle",
      "waves",
    ]);
    for (const step of SIMPLE_LINES_STEPS) {
      expect(step.praiseText.toLowerCase()).not.toContain("you found it");
      if (step.kind === "connect") {
        expect(step.from).toHaveLength(2);
        expect(step.to).toHaveLength(2);
      } else {
        expect(step.path).toBeTruthy();
        expect(step.strictCompletion).toBe(false);
      }
    }
  });

  it("contains all 26 Write Letters A-Z with verbatim strokes and 7 no-real-sound animals", () => {
    expect(WRITE_LETTERS_ITEMS).toHaveLength(26);
    expect(WRITE_LETTERS_ITEMS.map((l) => l.letter).join("")).toBe(
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    );
    const noSound = WRITE_LETTERS_ITEMS.filter((l) => !l.hasRealSound).map((l) => l.animalKey);
    expect(noSound).toHaveLength(7);
    expect(new Set(noSound)).toEqual(NO_REAL_SOUND_ANIMALS);
    expect(WRITE_LETTERS_ITEMS.find((l) => l.letter === "A")?.strokes).toEqual([
      "M28 86 L50 14 L72 86",
      "M37 60 H63",
    ]);
  });

  it("contains all 30 Read Words with exact single-L, team, and silent-letter phoneme mappings", () => {
    expect(READ_WORDS_ITEMS).toHaveLength(30);
    expect(READ_WORDS_ITEMS[0]?.word).toBe("COOKIE");
    expect(READ_WORDS_ITEMS[29]?.word).toBe("BALL");

    const byWord = Object.fromEntries(READ_WORDS_ITEMS.map((w) => [w.word, w.phonemes]));
    expect(byWord.COOKIE).toEqual([
      { sound: "k" },
      { sound: "oo" },
      { sound: "oo", soft: true },
      { sound: "k" },
      { sound: "ee" },
      { sound: "ee", soft: true },
    ]);
    expect(byWord.BLUE).toEqual([
      { sound: "b" },
      { sound: "l" },
      { sound: "oo" },
      { sound: "oo", soft: true },
    ]);
    expect(byWord.YELLOW).toEqual([
      { sound: "y" },
      { sound: "e" },
      { sound: "l" },
      { sound: null },
      { sound: "ow" },
      { sound: "ow", soft: true },
    ]);
    expect(byWord.APPLE).toEqual([
      { sound: "a" },
      { sound: "p" },
      { sound: "p", soft: true },
      { sound: "l" },
      { sound: null },
    ]);
    expect(byWord.CAKE).toEqual([
      { sound: "k" },
      { sound: "ay" },
      { sound: "k" },
      { sound: null },
    ]);
    expect(byWord.FISH).toEqual([
      { sound: "f" },
      { sound: "i" },
      { sound: "sh" },
      { sound: null },
    ]);
    expect(byWord.BIRD).toEqual([
      { sound: "b" },
      { sound: "er" },
      { sound: null },
      { sound: "d" },
    ]);
    expect(byWord.STAR).toEqual([
      { sound: "s" },
      { sound: "t" },
      { sound: "ar" },
      { sound: null },
    ]);
    expect(byWord.BALL).toEqual([
      { sound: "b" },
      { sound: "a" },
      { sound: "l" },
      { sound: null },
    ]);

    const phonemeSet = new Set(READ_WORDS_PHONEME_IDS);
    for (const item of READ_WORDS_ITEMS) {
      for (const ph of item.phonemes) {
        if (ph.sound !== null) {
          expect(phonemeSet.has(ph.sound)).toBe(true);
        }
      }
    }
  });

  it("keeps live R2 allowlist at 65 until extension clips are uploaded, while reusable P1 mappings all exist", () => {
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toHaveLength(65);
    for (const extKey of Object.values(VOICE_PACK_EXT_CLIP_KEYS)) {
      expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).not.toContain(extKey);
    }
    for (const p1Key of Object.values(READ_WORD_REUSABLE_P1_KEYS)) {
      expect(VOICE_PACK_P1_CLIP_KEYS[p1Key]).toBeTruthy();
    }
  });

  it("accepts lines-patterns events and optional extClipUrls in voicePack manifest validation", () => {
    const ev = validateLearningEvent({
      schemaVersion: EVENT_SCHEMA_VERSION,
      type: "success",
      placeId: "lines-patterns",
      skillId: "lines:zigzag",
      ts: 1700000000000,
    });
    expect(ev).toEqual({ valid: true, errors: [] });

    const vp = validateVoicePackManifest({
      rhymesSprite: { objectKey: "assets/voice/manoj-v1/rhymes.mp3" },
      animalsSprite: { objectKey: "assets/sfx/animals.mp3" },
      p1ClipsPrefix: "assets/voice/manoj-v1/p1/",
      extClipUrls: {
        "snd-a": "https://example.com/snd-a.mp3",
      },
    });
    expect(vp).toEqual({ ok: true, errors: [] });
  });
});
