import { mkdir } from "node:fs/promises";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { installVoicePackMocks } from "./voicePackMock.ts";

const SNAPSHOT_DIR = path.resolve(process.cwd(), "test-results/snapshots");

async function waitForServiceWorkerControl(page: Page) {
  await page.waitForFunction(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active && navigator.serviceWorker.controller);
  });
}

const RHYME_CASES: ReadonlyArray<{
  readonly id: string;
  readonly hotspot: string;
  readonly expectedMode: "none" | "duck" | "pause_name_animal_resume" | "pause_name_resume";
}> = [
  { id: "twinkle", hotspot: "star", expectedMode: "none" },
  { id: "humpty", hotspot: "humpty", expectedMode: "none" },
  { id: "jackjill", hotspot: "jack", expectedMode: "none" },
  { id: "buckle", hotspot: "num1", expectedMode: "none" },
  { id: "spider", hotspot: "spider", expectedMode: "none" },
  { id: "teddy", hotspot: "teddy", expectedMode: "none" },
  { id: "bus", hotspot: "horn", expectedMode: "none" },
  { id: "headshoulders", hotspot: "nose", expectedMode: "duck" },
  { id: "mary", hotspot: "lamb", expectedMode: "pause_name_animal_resume" },
  { id: "macdonald", hotspot: "cow", expectedMode: "pause_name_animal_resume" },
  { id: "johnny", hotspot: "sugar", expectedMode: "pause_name_resume" },
  { id: "rain", hotspot: "cat", expectedMode: "duck" },
];

test.describe("P1.2 Nursery Rhymes E2E + visual snapshots", () => {
  test.beforeAll(async () => {
    await mkdir(SNAPSHOT_DIR, { recursive: true });
  });

  test("loads all 12 rhymes, enforces tap audio modes, captures snapshots, works offline, and stops audio on leave", async ({
    context,
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    const consoleErrors: string[] = [];
    const externalRequests: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("request", (req) => {
      const url = new URL(req.url());
      if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") {
        externalRequests.push(req.url());
      }
    });

    await installVoicePackMocks(page);
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Nursery Rhymes" }).click();
    const main = page.getByRole("main", { name: "Nursery Rhymes" });
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute("data-scene-rhyme", "twinkle");
    await expect(main).toHaveAttribute("data-active-rhyme", "");
    await expect(page.locator('[data-testid^="rhyme-btn-"]')).toHaveCount(12);

    // Zero CSS keyframe animations in the book edition
    const hasCssAnim = await page.evaluate(() => {
      const book = document.querySelector(".jj-book");
      const svg = document.querySelector(".jj-book svg");
      return (
        (book && getComputedStyle(book).animationName !== "none") ||
        (svg && getComputedStyle(svg).animationName !== "none")
      );
    });
    expect(hasCssAnim).toBe(false);

    // Full-screen landscape without page scrollbars
    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
    }));
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
    expect(layout.scrollHeight).toBeLessThanOrEqual(layout.clientHeight);

    for (const rhyme of RHYME_CASES) {
      const btn = page.getByTestId(`rhyme-btn-${rhyme.id}`);
      await btn.click();
      await expect(main).toHaveAttribute("data-scene-rhyme", rhyme.id);
      await expect(main).toHaveAttribute("data-active-rhyme", rhyme.id);
      await expect(btn).toHaveClass(/playing/);

      // Wait briefly for rAF paint + hotspot sync
      await page.waitForTimeout(180);

      // Capture visual snapshot per rhyme
      const buf = await page.screenshot({
        path: path.join(SNAPSHOT_DIR, `rhyme-${rhyme.id}.png`),
        fullPage: false,
      });
      await testInfo.attach(`rhyme-${rhyme.id}`, {
        body: buf,
        contentType: "image/png",
      });

      // Tap hotspot and verify exact audio mode transition
      await page.getByTestId(`rhyme-hotspot-${rhyme.hotspot}`).click({ force: true });

      const diag = await page.evaluate(() => {
        const api = (
          window as unknown as {
            __ALW_RHYMES__?: {
              getActiveTapMode: () => string;
              getSongVolume: () => number;
              isPausedForTap: () => boolean;
              getTrace: () => Array<{ kind: string; mode?: string }>;
            };
          }
        ).__ALW_RHYMES__;
        return api
          ? {
              activeMode: api.getActiveTapMode(),
              volume: api.getSongVolume(),
              paused: api.isPausedForTap(),
              lastModes: api.getTrace().slice(-6).map((t) => `${t.kind}:${t.mode ?? ""}`),
            }
          : null;
      });
      expect(diag).not.toBeNull();
      if (rhyme.expectedMode === "none") {
        expect(diag!.activeMode).toBe("none");
        expect(diag!.paused).toBe(false);
        expect(diag!.volume).toBe(1);
      } else if (rhyme.expectedMode === "duck") {
        expect(diag!.activeMode).toBe("duck");
        expect(diag!.paused).toBe(false);
        expect(diag!.volume).toBeCloseTo(0.35, 3);
      } else {
        expect(diag!.lastModes.some((m) => m.includes(rhyme.expectedMode))).toBe(true);
      }

      // Re-tap playing button stops it and clears playing ring
      await btn.click();
      await expect(main).toHaveAttribute("data-active-rhyme", "");
      await expect(btn).not.toHaveClass(/playing/);
    }

    // Volume toggle full (1.0) <-> softer (0.75)
    await page.getByTestId("rhyme-vol-toggle").click();
    await expect(main).toHaveAttribute("data-softer", "true");
    await page.getByTestId("rhyme-vol-toggle").click();
    await expect(main).toHaveAttribute("data-softer", "false");

    // Offline reload directly on /place/nursery-rhymes works
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Nursery Rhymes" })).toBeVisible();
    await page.getByTestId("rhyme-btn-jackjill").click();
    await expect(page.getByRole("main", { name: "Nursery Rhymes" })).toHaveAttribute(
      "data-active-rhyme",
      "jackjill",
    );

    // Leave stops ALL audio cold
    const stopBefore = await page.evaluate(() => {
      const api = (window as unknown as { __ALW_AUDIO__?: { getStopCount: () => number } }).__ALW_AUDIO__;
      return api ? api.getStopCount() : 0;
    });
    await page.getByTestId("place-home-button").click();
    await expect(page.getByRole("main", { name: "Aru Valley" })).toBeVisible();
    const audioAfter = await page.evaluate(() => {
      const api = (
        window as unknown as {
          __ALW_AUDIO__?: { isPlaying: () => boolean; getStopCount: () => number };
          __ALW_RHYMES__?: unknown;
        }
      );
      return {
        playing: api.__ALW_AUDIO__?.isPlaying() ?? false,
        stopCount: api.__ALW_AUDIO__?.getStopCount() ?? 0,
        rhymesMounted: Boolean(api.__ALW_RHYMES__),
      };
    });
    expect(audioAfter.playing).toBe(false);
    expect(audioAfter.stopCount).toBeGreaterThan(stopBefore);
    expect(audioAfter.rhymesMounted).toBe(false);

    await context.setOffline(false);
    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
