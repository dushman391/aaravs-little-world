import {
  VOICE_PACK_ALLOWED_OBJECT_KEYS,
  VOICE_PACK_OBJECT_KEYS,
} from "@alw/shared";
import { expect, test, type Page } from "@playwright/test";
import {
  SAMPLE_AUDIO_LEN,
  installVoicePackMocks,
} from "./voicePackMock.ts";

const EXPECTED_CACHE_COUNT = VOICE_PACK_ALLOWED_OBJECT_KEYS.length;

async function waitForServiceWorkerControl(page: Page) {
  await page.waitForFunction(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active && navigator.serviceWorker.controller);
  });
}

test.describe("Open voice pack, legacy pair no-op, retry state, and offline cache E2E", () => {
  test("fresh browser needs no pairing, fetches manifest 200 with no token header, caches 65 logical keys, plays Twinkle offline with Range 206, and stops on leave", async ({
    context,
    page,
  }) => {
    test.setTimeout(60_000);
    const consoleErrors: string[] = [];
    const manifestHeadersSeen: Array<Record<string, string>> = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await installVoicePackMocks(page, {
      onManifestRequest: (headers) => manifestHeadersSeen.push(headers),
    });

    await page.goto("/");
    await waitForServiceWorkerControl(page);
    await expect(page.getByRole("main", { name: "Aru Valley" })).toBeVisible();
    await expect(page.getByRole("main", { name: "Aru Valley" })).toHaveAttribute(
      "data-voice-status",
      "ready",
    );
    await expect(page.getByText(/device pairing|unpair|paste token/i)).toHaveCount(0);

    expect(manifestHeadersSeen.length).toBeGreaterThanOrEqual(1);
    expect(manifestHeadersSeen[0]?.["x-alw-device-token"]).toBeUndefined();

    // Wait for all 65 voice pack objects to land in Cache Storage keyed by logical objectKey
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
        { timeout: 20_000 },
      )
      .toBe(EXPECTED_CACHE_COUNT);

    const expectedRhymesPath = `/__alw_voice_cache__/${VOICE_PACK_OBJECT_KEYS.rhymesSprite}`;
    const cacheAudit = await page.evaluate(async (rhymesPath) => {
      const cache = await caches.open("alw-voice-v1");
      const keys = (await cache.keys()).map((r) => new URL(r.url));
      const meta = window.localStorage.getItem("alw:voice-manifest-meta") ?? "";
      return {
        count: keys.length,
        hasQueryParam: keys.some((u) => u.search.length > 0),
        hasRhymes: keys.some((u) => u.pathname === rhymesPath),
        metaHasSig: meta.includes("sig="),
        metaHasExp: meta.includes("exp="),
      };
    }, expectedRhymesPath);
    expect(cacheAudit).toEqual({
      count: EXPECTED_CACHE_COUNT,
      hasQueryParam: false,
      hasRhymes: true,
      metaHasSig: false,
      metaHasExp: false,
    });

    // Go offline (airplane mode) and reload directly into Nursery Rhymes
    await context.setOffline(true);
    await page.goto("/place/nursery-rhymes", { waitUntil: "domcontentloaded" });
    const main = page.getByRole("main", { name: "Nursery Rhymes" });
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute("data-voice-status", "ready");
    await expect(main).toHaveAttribute("data-fixture-audio", "false");

    // Service Worker serves cached MP3 with exact 206 Partial Content Range response offline
    const offlineRange = await page.evaluate(async (rhymesPath) => {
      const fullRes = await fetch(rhymesPath);
      const rangeRes = await fetch(rhymesPath, {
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
    }, expectedRhymesPath);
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

    await context.setOffline(false);
    expect(consoleErrors).toEqual([]);
  });

  test("legacy /pair and /#pair=<token> normalize cleanly to home and never block audio", async ({
    page,
  }) => {
    await installVoicePackMocks(page);

    await page.goto("/pair#pair=legacy-token-value");
    await expect(page.getByRole("main", { name: "Aru Valley" })).toBeVisible();
    await expect.poll(() =>
      page.evaluate(() => ({
        pathname: window.location.pathname,
        hash: window.location.hash,
        storedToken: window.localStorage.getItem("alw:device-token"),
      })),
    ).toEqual({
      pathname: "/",
      hash: "",
      storedToken: null,
    });

    await page.getByRole("button", { name: "Nursery Rhymes" }).click();
    const main = page.getByRole("main", { name: "Nursery Rhymes" });
    await expect(main).toHaveAttribute("data-voice-status", "ready");
    await expect(main).toHaveAttribute("data-fixture-audio", "false");
  });

  test("manifest fetch failure shows visible retry state, blocks silent rhymes, and recovers on retry", async ({
    page,
  }) => {
    let shouldFail = true;
    await installVoicePackMocks(page, {
      failManifest: () =>
        shouldFail
          ? {
              status: 503,
              body: JSON.stringify({ error: "Service Unavailable" }),
            }
          : null,
    });

    await page.goto("/");
    await expect(page.getByTestId("home-voice-retry-banner")).toBeVisible();

    await page.getByRole("button", { name: "Nursery Rhymes" }).click();
    const main = page.getByRole("main", { name: "Nursery Rhymes" });
    await expect(main).toHaveAttribute("data-voice-status", "error");
    await expect(page.getByTestId("voice-retry-banner")).toBeVisible();

    // Tapping Twinkle while manifest failed never plays silently
    await page.getByTestId("rhyme-btn-twinkle").click();
    await expect(main).toHaveAttribute("data-active-rhyme", "");

    // Service recovers -> tapping Retry loads manoj-v1 signed URLs cleanly
    shouldFail = false;
    await page.getByTestId("voice-retry-button").click();
    await expect(main).toHaveAttribute("data-voice-status", "ready");
    await expect(main).toHaveAttribute("data-fixture-audio", "false");
    await expect(page.getByTestId("voice-retry-banner")).toHaveCount(0);

    await page.getByTestId("rhyme-btn-twinkle").click();
    await expect(main).toHaveAttribute("data-active-rhyme", "twinkle");
  });
});
