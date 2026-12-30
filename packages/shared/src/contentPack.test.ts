import { describe, expect, it } from "vitest";
import {
  RHYME_NAME_CLIPS,
  RHYME_SPRITE_SEGMENTS,
  VOICE_PACK_ALLOWED_OBJECT_KEYS,
  VOICE_PACK_OBJECT_KEYS,
  VOICE_PACK_P1_CLIP_KEYS,
  validateAudioSpriteSegmentMap,
  validateNurseryRhymesPack,
  validateVoicePackManifest,
} from "./index.ts";

describe("Nursery Rhymes content-pack schema & voice manifest", () => {
  it("matches exact sprite offsets for all 12 rhymes from port spec part 1", () => {
    expect(RHYME_SPRITE_SEGMENTS).toHaveLength(12);
    expect(RHYME_SPRITE_SEGMENTS.map((r) => [r.id, r.start, r.dur])).toEqual([
      ["twinkle", 0.0, 16.68],
      ["humpty", 17.58, 13.08],
      ["jackjill", 31.55, 11.48],
      ["buckle", 43.93, 13.68],
      ["spider", 58.51, 16.93],
      ["teddy", 76.76, 24.55],
      ["bus", 102.21, 42.0],
      ["headshoulders", 145.11, 29.0],
      ["mary", 188.79, 45.05],
      ["macdonald", 234.74, 90.96],
      ["johnny", 345.12, 36.1],
      ["rain", 390.54, 17.75],
    ]);
  });

  it("contains all 24 name clip sprite offsets from port spec part 1", () => {
    expect(Object.keys(RHYME_NAME_CLIPS)).toHaveLength(24);
    expect(RHYME_NAME_CLIPS.head).toEqual({ start: 175.01, dur: 0.73 });
    expect(RHYME_NAME_CLIPS.nose).toEqual({ start: 186.2, dur: 1.34 });
    expect(RHYME_NAME_CLIPS.lamb).toEqual({ start: 328.42, dur: 1.66 });
    expect(RHYME_NAME_CLIPS.macdonald).toEqual({ start: 341.99, dur: 1.48 });
    expect(RHYME_NAME_CLIPS.yum).toEqual({ start: 386.73, dur: 1.74 });
    expect(RHYME_NAME_CLIPS.cat).toEqual({ start: 409.19, dur: 0.53 });
    expect(RHYME_NAME_CLIPS.rain).toEqual({ start: 410.32, dur: 0.75 });
  });

  it("validates canonical voice pack manifests and rejects unsafe keys or URLs", () => {
    const valid = validateVoicePackManifest({
      rhymesSprite: {
        objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite,
        url: "https://example.r2.cloudflarestorage.com/rhymes.mp3?sig=ok",
      },
      animalsSprite: {
        objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite,
        url: "/__alw_voice_cache__/assets/sfx/animals.mp3",
        clips: { sheep: { start: 1.2, dur: 1.4 } },
      },
      p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
      p1ClipUrls: {
        goodnight: "https://example.r2.cloudflarestorage.com/goodnight.mp3?sig=ok",
        shh: "/__alw_voice_cache__/assets/voice/p1/shh.mp3",
      },
    });
    expect(valid).toEqual({ ok: true, errors: [] });

    const invalid = validateVoicePackManifest({
      rhymesSprite: { objectKey: "../secret.mp3", url: "javascript:alert(1)" },
      animalsSprite: {
        objectKey: "/abs/path.mp3",
        url: "/__alw_voice_cache__/assets/sfx/animals.mp3?sig=forbidden",
        clips: { cow: { start: -1, dur: 0 } },
      },
      p1ClipsPrefix: "https://bad-prefix/",
      p1ClipUrls: {
        bad: "/__alw_voice_cache__/../secret.mp3",
      },
    });
    expect(invalid.ok).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(6);
  });

  it("validates a complete nurseryRhymes pack", () => {
    const res = validateNurseryRhymesPack({
      rhymes: RHYME_SPRITE_SEGMENTS,
      nameClips: RHYME_NAME_CLIPS,
      voicePack: {
        rhymesSprite: { objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite },
        animalsSprite: { objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite },
        p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
      },
    });
    expect(res).toEqual({ ok: true, errors: [] });

    const missing = validateNurseryRhymesPack({
      rhymes: RHYME_SPRITE_SEGMENTS.slice(0, 5),
      nameClips: {},
    });
    expect(missing.ok).toBe(false);
  });

  it("exports the exact 17 allowlisted R2 voice pack object keys and validates animal clip maps", () => {
    expect(Object.keys(VOICE_PACK_P1_CLIP_KEYS)).toHaveLength(15);
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toHaveLength(17);
    expect(new Set(VOICE_PACK_ALLOWED_OBJECT_KEYS).size).toBe(17);
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/rhymes.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/sfx/animals.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/p1/num-1.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/p1/num-10.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/p1/goodnight.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/p1/shh.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/p1/byebye.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/p1/welldone.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/p1/yay.mp3");

    expect(
      validateAudioSpriteSegmentMap({
        cow: { start: 0, dur: 1.5 },
        sheep: { start: 2.1, dur: 1.1 },
      }),
    ).toBe(true);
    expect(validateAudioSpriteSegmentMap({})).toBe(false);
    expect(validateAudioSpriteSegmentMap({ cow: { start: -1, dur: 1 } })).toBe(false);
    expect(validateAudioSpriteSegmentMap(["bad"])).toBe(false);
  });
});
