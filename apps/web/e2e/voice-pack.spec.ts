import { expect, test } from "@playwright/test";

const SAMPLE_AUDIO_LEN = 4096;

function makeSampleAudioBuffer(length = SAMPLE_AUDIO_LEN): Buffer {
  const buf = Buffer.alloc(length);
  for (let i = 0; i < length; i += 1) {
    buf[i] = i % 251;
  }
  return buf;
}

test.describe("Voice pack manifest and fixture fallback E2E", () => {
  test("falls back to fixture mode with zero manifest calls when device token is absent", async ({
    page,
  }) => {
    const manifestCalls: string[] = [];
    const consoleErrors: string[] = [];

    page.on("request", (req) => {
      if (req.url().includes("/api/voice-pack/")) {
        manifestCalls.push(req.url());
      }
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/place/nursery-rhymes");
    const main = page.getByRole("main", { name: "Nursery Rhymes" });
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute("data-fixture-audio", "true");
    expect(manifestCalls).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("sends device token, hydrates signed manifest URLs, and supports Range 206 requests for rhymes.mp3", async ({
    page,
  }) => {
    const audioBytes = makeSampleAudioBuffer();
    const receivedTokens: string[] = [];
    const consoleErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.addInitScript(() => {
      window.localStorage.setItem("alw:device-token", "e2e-test-device-token");
    });

    await page.route("**/api/voice-pack/manifest", async (route) => {
      const token = route.request().headers()["x-alw-device-token"] ?? "";
      receivedTokens.push(token);
      if (token !== "e2e-test-device-token") {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ error: "Unauthorized" }),
        });
        return;
      }
      const origin = new URL(route.request().url()).origin;
      const exp = Math.floor(Date.now() / 1000) + 3600;
      const sig = "a".repeat(64);
      const signed = (key: string) =>
        `${origin}/api/voice-pack/object/${key}?exp=${exp}&sig=${sig}`;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "Cache-Control": "no-store" },
        body: JSON.stringify({
          rhymesSprite: {
            objectKey: "assets/voice/rhymes.mp3",
            url: signed("assets/voice/rhymes.mp3"),
          },
          animalsSprite: {
            objectKey: "assets/sfx/animals.mp3",
            url: signed("assets/sfx/animals.mp3"),
          },
          p1ClipsPrefix: "assets/voice/p1/",
          p1ClipUrls: {
            goodnight: signed("assets/voice/p1/goodnight.mp3"),
            byebye: signed("assets/voice/p1/byebye.mp3"),
            welldone: signed("assets/voice/p1/welldone.mp3"),
            yay: signed("assets/voice/p1/yay.mp3"),
          },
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
        },
        body: method === "HEAD" ? undefined : audioBytes,
      });
    });

    await page.goto("/place/nursery-rhymes");
    const main = page.getByRole("main", { name: "Nursery Rhymes" });
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute("data-fixture-audio", "false");
    expect(receivedTokens).toEqual(["e2e-test-device-token"]);

    // Verify signed URL from manifest supports byte-range 206 responses
    const rangeResult = await page.evaluate(async () => {
      const manifestRes = await fetch("/api/voice-pack/manifest", {
        headers: { "X-ALW-Device-Token": "e2e-test-device-token" },
      });
      const manifest = (await manifestRes.json()) as {
        rhymesSprite: { url: string };
      };
      const rangeRes = await fetch(manifest.rhymesSprite.url, {
        headers: { Range: "bytes=0-1023" },
      });
      const buf = new Uint8Array(await rangeRes.arrayBuffer());
      return {
        manifestStatus: manifestRes.status,
        rangeStatus: rangeRes.status,
        contentRange: rangeRes.headers.get("content-range"),
        acceptRanges: rangeRes.headers.get("accept-ranges"),
        byteLength: buf.byteLength,
        firstByte: buf[0],
        lastByte: buf[buf.byteLength - 1],
      };
    });

    expect(rangeResult).toEqual({
      manifestStatus: 200,
      rangeStatus: 206,
      contentRange: `bytes 0-1023/${SAMPLE_AUDIO_LEN}`,
      acceptRanges: "bytes",
      byteLength: 1024,
      firstByte: 0,
      lastByte: 1023 % 251,
    });
    expect(consoleErrors).toEqual([]);
  });
});
