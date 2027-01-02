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
  it("matches exact measured sprite offsets for all 12 Manoj v1 rhymes", () => {
    expect(RHYME_SPRITE_SEGMENTS).toHaveLength(12);
    expect(RHYME_SPRITE_SEGMENTS.map((r) => [r.id, r.start, r.dur])).toEqual([
      ["twinkle", 0.0, 11.89],
      ["humpty", 12.39, 8.65],
      ["jackjill", 21.54, 7.94],
      ["buckle", 29.98, 12.37],
      ["spider", 42.84, 12.45],
      ["teddy", 55.8, 19.86],
      ["bus", 76.15, 34.62],
      ["headshoulders", 111.27, 13.01],
      ["mary", 124.78, 27.6],
      ["macdonald", 152.88, 68.76],
      ["johnny", 222.14, 17.99],
      ["rain", 240.63, 8.94],
    ]);
  });

  it("contains all 24 Manoj v1 name clip sprite offsets", () => {
    expect(Object.keys(RHYME_NAME_CLIPS)).toHaveLength(24);
    expect(RHYME_NAME_CLIPS.head).toEqual({ start: 250.07, dur: 0.38 });
    expect(RHYME_NAME_CLIPS.nose).toEqual({ start: 256.81, dur: 0.42 });
    expect(RHYME_NAME_CLIPS.lamb).toEqual({ start: 258.6, dur: 0.48 });
    expect(RHYME_NAME_CLIPS.macdonald).toEqual({ start: 265.64, dur: 0.85 });
    expect(RHYME_NAME_CLIPS.papa).toEqual({ start: 268.13, dur: 0.38 });
    expect(RHYME_NAME_CLIPS.yum).toEqual({ start: 270.12, dur: 0.34 });
    expect(RHYME_NAME_CLIPS.cat).toEqual({ start: 270.96, dur: 0.3 });
    expect(RHYME_NAME_CLIPS.rain).toEqual({ start: 271.76, dur: 0.6 });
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

  it("exports the exact 65 allowlisted R2 voice pack object keys (manoj-v1 + animals SFX) and validates animal clip maps", () => {
    expect(Object.keys(VOICE_PACK_P1_CLIP_KEYS)).toHaveLength(63);
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toHaveLength(65);
    expect(new Set(VOICE_PACK_ALLOWED_OBJECT_KEYS).size).toBe(65);
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/rhymes.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/sfx/animals.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/num-1.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/num-10.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/goodnight.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/shh.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/byebye.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/welldone.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/yay.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/color-yellow.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/cheer-greatjob.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/cheer-hooray.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/card-elephant.mp3");
    expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toContain("assets/voice/manoj-v1/p1/card-lemonade.mp3");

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
