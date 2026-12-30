import { expect, test, type Page } from "@playwright/test";

const SAMPLE_AUDIO_LEN = 4096;
const VALID_TOKEN = "e2e-test-device-token";

const P1_CLIP_KEYS = {
  "num-1": "assets/voice/p1/num-1.mp3",
  "num-2": "assets/voice/p1/num-2.mp3",
  "num-3": "assets/voice/p1/num-3.mp3",
  "num-4": "assets/voice/p1/num-4.mp3",
  "num-5": "assets/voice/p1/num-5.mp3",
  "num-6": "assets/voice/p1/num-6.mp3",
  "num-7": "assets/voice/p1/num-7.mp3",
  "num-8": "assets/voice/p1/num-8.mp3",
  "num-9": "assets/voice/p1/num-9.mp3",
  "num-10": "assets/voice/p1/num-10.mp3",
  goodnight: "assets/voice/p1/goodnight.mp3",
  shh: "assets/voice/p1/shh.mp3",
  byebye: "assets/voice/p1/byebye.mp3",
  welldone: "assets/voice/p1/welldone.mp3",
  yay: "assets/voice/p1/yay.mp3",
} as const;

function makeSampleAudioBuffer(length = SAMPLE_AUDIO_LEN): Buffer {
  const buf = Buffer.alloc(length);
  for (let i = 0; i < length; i += 1) {
    buf[i] = i % 251;
  }
  return buf;
}

async function waitForServiceWorkerControl(page: Page) {
  await page.waitForFunction(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active && navigator.serviceWorker.controller);
  });
}

async function installVoicePackMocks(
  page: Page,
  audioBytes: Buffer,
  receivedTokens: string[],
) {
  await page.route("**/api/voice-pack/manifest", async (route) => {
    const token = route.request().headers()["x-alw-device-token"] ?? "";
    receivedTokens.push(token);
    if (token !== VALID_TOKEN) {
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
    const p1ClipUrls = Object.fromEntries(
      Object.entries(P1_CLIP_KEYS).map(([clipId, key]) => [clipId, signed(key)]),
    );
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
        p1ClipKeys: P1_CLIP_KEYS,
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

test.describe("Voice pack manifest, pairing UX, offline cache, and fixture fallback E2E", () => {
  test("unpaired browser keeps zero pairing UI on home, makes zero manifest calls, and stays silent fixture", async ({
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

    await page.goto("/");
    await expect(page.getByRole("main", { name: "Aru Valley" })).toBeVisible();
    await expect(page.getByText(/device pairing|unpair|paste token/i)).toHaveCount(0);

    await page.getByRole("button", { name: "Nursery Rhymes" }).click();
    const main = page.getByRole("main", { name: "Nursery Rhymes" });
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute("data-fixture-audio", "true");
    expect(manifestCalls).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("invalid /#pair=<token> clears hash immediately and stays fail-closed without storing token", async ({
    page,
  }) => {
    const audioBytes = makeSampleAudioBuffer();
    const receivedTokens: string[] = [];
    await installVoicePackMocks(page, audioBytes, receivedTokens);

    await page.goto("/#pair=invalid-token-value");
    await expect(page.getByRole("main", { name: "Aru Valley" })).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.location.hash)).toBe("");
    await expect.poll(() => receivedTokens.length).toBeGreaterThanOrEqual(1);
    expect(receivedTokens).toContain("invalid-token-value");

    const stored = await page.evaluate(() =>
      window.localStorage.getItem("alw:device-token"),
    );
    expect(stored).toBeNull();

    await page.getByRole("button", { name: "Nursery Rhymes" }).click();
    await expect(page.getByRole("main", { name: "Nursery Rhymes" })).toHaveAttribute(
      "data-fixture-audio",
      "true",
    );
  });

  test("pairs via /#pair=<token>, caches 17 logical keys, plays offline with Range 206, stops on leave, and unpairs via /pair", async ({
    context,
    page,
  }) => {
    test.setTimeout(60_000);
    const audioBytes = makeSampleAudioBuffer();
    const receivedTokens: string[] = [];
    await installVoicePackMocks(page, audioBytes, receivedTokens);

    await page.goto("/");
    await waitForServiceWorkerControl(page);

    // Pair via client-side hash fragment — token scrubbed immediately from URL
    await page.goto(`/#pair=${VALID_TOKEN}`);
    await waitForServiceWorkerControl(page);
    await expect.poll(() => page.evaluate(() => window.location.hash)).toBe("");
    await expect.poll(() =>
      page.evaluate(() => window.localStorage.getItem("alw:device-token")),
    ).toBe(VALID_TOKEN);

    // Wait for all 17 voice pack objects to land in Cache Storage keyed by logical objectKey
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            const names = await caches.keys();
            if (!names.includes("alw-voice-v1")) return 0;
            const cache = await caches.open("alw-voice-v1");
            const reqs = await cache.keys();
            return reqs.length;
          }),
        { timeout: 15_000 },
      )
      .toBe(17);

    const cacheAudit = await page.evaluate(async () => {
      const cache = await caches.open("alw-voice-v1");
      const keys = (await cache.keys()).map((r) => new URL(r.url));
      const meta = window.localStorage.getItem("alw:voice-manifest-meta") ?? "";
      return {
        count: keys.length,
        hasQueryParam: keys.some((u) => u.search.length > 0),
        hasRhymes: keys.some(
          (u) => u.pathname === "/__alw_voice_cache__/assets/voice/rhymes.mp3",
        ),
        metaHasSig: meta.includes("sig="),
        metaHasExp: meta.includes("exp="),
      };
    });
    expect(cacheAudit).toEqual({
      count: 17,
      hasQueryParam: false,
      hasRhymes: true,
      metaHasSig: false,
      metaHasExp: false,
    });

    // Check /pair status screen shows Paired + 17/17 offline audio
    await page.goto("/pair");
    await expect(page.getByTestId("pair-status")).toHaveText("Paired");
    await expect(page.getByTestId("pair-cache-status")).toContainText("17/17");

    // Go offline (airplane mode) and reload directly into Nursery Rhymes
    await context.setOffline(true);
    await page.goto("/place/nursery-rhymes", { waitUntil: "domcontentloaded" });
    const main = page.getByRole("main", { name: "Nursery Rhymes" });
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute("data-fixture-audio", "false");

    // Service Worker serves cached MP3 with exact 206 Partial Content Range response offline
    const offlineRange = await page.evaluate(async () => {
      const fullRes = await fetch("/__alw_voice_cache__/assets/voice/rhymes.mp3");
      const rangeRes = await fetch("/__alw_voice_cache__/assets/voice/rhymes.mp3", {
        headers: { Range: "bytes=0-1023" },
      });
      const buf = new Uint8Array(await rangeRes.arrayBuffer());
      return {
        fullStatus: fullRes.status,
        rangeStatus: rangeRes.status,
        contentRange: rangeRes.headers.get("content-range"),
        acceptRanges: rangeRes.headers.get("accept-ranges"),
        byteLength: buf.byteLength,
        firstByte: buf[0],
        lastByte: buf[buf.byteLength - 1],
      };
    });
    expect(offlineRange).toEqual({
      fullStatus: 200,
      rangeStatus: 206,
      contentRange: `bytes 0-1023/${SAMPLE_AUDIO_LEN}`,
      acceptRanges: "bytes",
      byteLength: 1024,
      firstByte: 0,
      lastByte: 1023 % 251,
    });

    // Tap Twinkle then leave via Home -> stops rhyme audio cold
    await page.getByTestId("rhyme-btn-twinkle").click();
    await expect(main).toHaveAttribute("data-active-rhyme", "twinkle");
    const stopBefore = await page.evaluate(() => {
      const api = (window as unknown as { __ALW_AUDIO__?: { getStopCount: () => number } }).__ALW_AUDIO__;
      return api ? api.getStopCount() : 0;
    });
    await page.getByTestId("place-home-button").click();
    await expect(page.getByRole("main", { name: "Aru Valley" })).toBeVisible();
    const audioAfter = await page.evaluate(() => {
      const api = (window as unknown as { __ALW_AUDIO__?: { isPlaying: () => boolean; getStopCount: () => number } }).__ALW_AUDIO__;
      return {
        playing: api?.isPlaying() ?? false,
        stopCount: api?.getStopCount() ?? 0,
      };
    });
    expect(audioAfter.playing).toBe(false);
    expect(audioAfter.stopCount).toBeGreaterThan(stopBefore);

    // Go back online, unpair via /pair, verify cache and token wiped + fixture mode restored
    await context.setOffline(false);
    await page.goto("/pair");
    await page.getByTestId("pair-unpair-button").click();
    await expect(page.getByTestId("pair-status")).toHaveText("Not paired");

    const afterUnpair = await page.evaluate(async () => ({
      token: window.localStorage.getItem("alw:device-token"),
      meta: window.localStorage.getItem("alw:voice-manifest-meta"),
      hasVoiceCache: (await caches.keys()).includes("alw-voice-v1"),
    }));
    expect(afterUnpair).toEqual({
      token: null,
      meta: null,
      hasVoiceCache: false,
    });

    // Manual form pairing on /pair also works
    await page.getByTestId("pair-token-input").fill(VALID_TOKEN);
    await page.getByTestId("pair-submit-button").click();
    await expect(page.getByTestId("pair-status")).toHaveText("Paired");
    await page.getByTestId("pair-unpair-button").click();
    await expect(page.getByTestId("pair-status")).toHaveText("Not paired");

    await page.getByTestId("pair-home-button").click();
    await page.getByRole("button", { name: "Nursery Rhymes" }).click();
    await expect(page.getByRole("main", { name: "Nursery Rhymes" })).toHaveAttribute(
      "data-fixture-audio",
      "true",
    );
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

    await installVoicePackMocks(page, audioBytes, receivedTokens);

    await page.goto("/place/nursery-rhymes");
    const main = page.getByRole("main", { name: "Nursery Rhymes" });
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute("data-fixture-audio", "false");
    expect(receivedTokens).toEqual([VALID_TOKEN]);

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
