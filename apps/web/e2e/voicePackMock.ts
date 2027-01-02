import {
  VOICE_PACK_OBJECT_KEYS,
  VOICE_PACK_P1_CLIP_KEYS,
} from "@alw/shared";
import type { Page } from "@playwright/test";

export const SAMPLE_AUDIO_LEN = 4096;

export function makeSampleAudioBuffer(length = SAMPLE_AUDIO_LEN): Buffer {
  const buf = Buffer.alloc(length);
  for (let i = 0; i < length; i += 1) {
    buf[i] = i % 251;
  }
  return buf;
}

export interface InstallVoicePackMockOptions {
  readonly audioBytes?: Buffer;
  readonly onManifestRequest?: (headers: Record<string, string>) => void;
  readonly failManifest?: () => { status: number; body: string; contentType?: string } | null;
}

export async function installVoicePackMocks(
  page: Page,
  options: InstallVoicePackMockOptions = {},
): Promise<void> {
  const audioBytes = options.audioBytes ?? makeSampleAudioBuffer();

  await page.route("**/api/voice-pack/manifest", async (route) => {
    options.onManifestRequest?.(route.request().headers());

    const failure = options.failManifest?.();
    if (failure) {
      await route.fulfill({
        status: failure.status,
        contentType: failure.contentType ?? "application/json",
        headers: { "Cache-Control": "no-store" },
        body: failure.body,
      });
      return;
    }

    const origin = new URL(route.request().url()).origin;
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const sig = "a".repeat(64);
    const signed = (key: string) =>
      `${origin}/api/voice-pack/object/${key}?exp=${exp}&sig=${sig}`;
    const p1ClipUrls = Object.fromEntries(
      Object.entries(VOICE_PACK_P1_CLIP_KEYS).map(([clipId, key]) => [
        clipId,
        signed(key),
      ]),
    );
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "Cache-Control": "no-store" },
      body: JSON.stringify({
        rhymesSprite: {
          objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite,
          url: signed(VOICE_PACK_OBJECT_KEYS.rhymesSprite),
        },
        animalsSprite: {
          objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite,
          url: signed(VOICE_PACK_OBJECT_KEYS.animalsSprite),
        },
        p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
        p1ClipKeys: VOICE_PACK_P1_CLIP_KEYS,
        p1ClipUrls,
      }),
    });
  });

  await page.route(/\/api\/voice-pack\/object\//, async (route) => {
    const rangeHeader = route.request().headers()["range"];
    const method = route.request().method();
    if (rangeHeader) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader);
      if (match) {
        const start = Number.parseInt(match[1]!, 10);
        const end = match[2]
          ? Math.min(Number.parseInt(match[2], 10), audioBytes.byteLength - 1)
          : audioBytes.byteLength - 1;
        const chunk = audioBytes.subarray(start, end + 1);
        await route.fulfill({
          status: 206,
          headers: {
            "Content-Type": "audio/mpeg",
            "Accept-Ranges": "bytes",
            "Content-Range": `bytes ${start}-${end}/${audioBytes.byteLength}`,
            "Content-Length": String(chunk.byteLength),
            "Cache-Control": "private, max-age=300",
            ETag: '"e2e-v1"',
          },
          body: method === "HEAD" ? undefined : chunk,
        });
        return;
      }
    }
    await route.fulfill({
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Accept-Ranges": "bytes",
        "Content-Length": String(audioBytes.byteLength),
        "Cache-Control": "private, max-age=300",
        ETag: '"e2e-v1"',
      },
      body: method === "HEAD" ? undefined : audioBytes,
    });
  });
}
