import {
  RHYME_NAME_CLIPS,
  RHYME_SPRITE_SEGMENTS,
  VOICE_PACK_ALLOWED_OBJECT_KEYS,
  VOICE_PACK_OBJECT_KEYS,
  VOICE_PACK_P1_CLIP_KEYS,
  VOICE_PACK_VERSION_PREFIX,
} from "../../packages/shared/src/contentPack.ts";

const contract = {
  versionPrefix: VOICE_PACK_VERSION_PREFIX,
  objectKeys: VOICE_PACK_OBJECT_KEYS,
  allowedObjectKeys: [...VOICE_PACK_ALLOWED_OBJECT_KEYS],
  p1ClipKeys: { ...VOICE_PACK_P1_CLIP_KEYS },
  rhymeSegments: RHYME_SPRITE_SEGMENTS.map((seg) => ({
    id: seg.id,
    label: seg.label,
    start: seg.start,
    dur: seg.dur,
  })),
  nameClips: Object.fromEntries(
    Object.entries(RHYME_NAME_CLIPS).map(([id, seg]) => [
      id,
      { start: seg.start, dur: seg.dur },
    ]),
  ),
};

process.stdout.write(`${JSON.stringify(contract, null, 2)}\n`);
