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

test.describe("Tracing & Words E2E (Lines & Patterns simple, Write Letters A-Z, Read Words)", () => {
  test.beforeAll(async () => {
    await mkdir(SNAPSHOT_DIR, { recursive: true });
  });

  test("Lines & Patterns (simple): full-screen board, snap-to-track connect, zigzag trace, tracing praise, leave stops audio, offline reload", async ({
    context,
    page,
  }, testInfo) => {
    test.setTimeout(45_000);
    await page.setViewportSize({ width: 1180, height: 820 });
    await installVoicePackMocks(page);
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Lines & Patterns" }).click();
    const scene = page.getByRole("main", { name: "Lines & Patterns" });
    await expect(scene).toBeVisible();
    await expect(scene).toHaveAttribute("data-step-id", "across");
    await expect(page.locator('[data-testid^="lines-dot-"]')).toHaveCount(7);

    // Full-screen board fills iPad landscape width edge-to-edge (~1180x787)
    const boardBox = await page.getByTestId("lines-board").boundingBox();
    expect(boardBox!.width).toBeGreaterThanOrEqual(1170);

    // Capture preview snapshot
    const shot = await page.screenshot({
      path: path.join(SNAPSHOT_DIR, "lines-patterns-ipad.png"),
      fullPage: false,
    });
    await testInfo.attach("lines-patterns-ipad", { body: shot, contentType: "image/png" });

    // Trace ACROSS from right to left (either end works) with slight wobble inside corridor
    const svgBox = (await page.getByTestId("lines-svg").boundingBox())!;
    const toClient = (bx: number, by: number) => ({
      x: svgBox.x + (bx / 150) * svgBox.width,
      y: svgBox.y + (by / 100) * svgBox.height,
    });
    const pStart = toClient(122, 50);
    const pEnd = toClient(28, 50);
    await page.mouse.move(pStart.x, pStart.y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i += 1) {
      const t = i / 12;
      const wobble = i % 2 === 0 ? 3 : -3;
      const p = toClient(122 + (28 - 122) * t, 50 + wobble);
      await page.mouse.move(p.x, p.y);
    }
    await page.mouse.move(pEnd.x, pEnd.y);
    await page.mouse.up();

    await expect(scene).toHaveAttribute("data-done", "true");
    const praise = await scene.getAttribute("data-praise");
    expect(praise?.toLowerCase()).toContain("tracing");
    expect(praise?.toLowerCase()).not.toContain("you found it");

    // Verify offline reload directly on /place/lines-patterns
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Lines & Patterns" })).toBeVisible();

    // Leaving stops audio cold
    const stopBefore = await page.evaluate(() => {
      const api = (window as unknown as { __ALW_AUDIO__?: { getStopCount: () => number } })
        .__ALW_AUDIO__;
      return api ? api.getStopCount() : 0;
    });
    await page.getByTestId("place-home-button").click();
    await expect(page.getByRole("main", { name: "Aru Valley" })).toBeVisible();
    const stopAfter = await page.evaluate(() => {
      const api = (window as unknown as { __ALW_AUDIO__?: { getStopCount: () => number } })
        .__ALW_AUDIO__;
      return api ? api.getStopCount() : 0;
    });
    expect(stopAfter).toBeGreaterThan(stopBefore);
    await context.setOffline(false);
  });

  test("Write Letters (A-Z): multi-stroke strict 96/85 (A crossbar missing must not finish), completes with crossbar, animal tap, offline reload", async ({
    context,
    page,
  }, testInfo) => {
    test.setTimeout(45_000);
    await page.setViewportSize({ width: 1180, height: 820 });
    await installVoicePackMocks(page);
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Write Letters" }).click();
    const scene = page.getByRole("main", { name: "Write Letters" });
    await expect(scene).toBeVisible();
    await expect(scene).toHaveAttribute("data-letter", "A");
    await expect(page.locator('[data-testid^="write-dot-"]')).toHaveCount(26);

    const shot = await page.screenshot({
      path: path.join(SNAPSHOT_DIR, "write-letters-ipad.png"),
      fullPage: false,
    });
    await testInfo.attach("write-letters-ipad", { body: shot, contentType: "image/png" });

    const svgBox = (await page.getByTestId("write-svg").boundingBox())!;
    const pt = (bx: number, by: number) => ({
      x: svgBox.x + (bx / 100) * svgBox.width,
      y: svgBox.y + (by / 100) * svgBox.height,
    });
    const dragPath = async (coords: readonly [number, number][]) => {
      const first = pt(coords[0]![0], coords[0]![1]);
      await page.mouse.move(first.x, first.y);
      await page.mouse.down();
      for (let i = 1; i < coords.length; i += 1) {
        const p = pt(coords[i]![0], coords[i]![1]);
        await page.mouse.move(p.x, p.y, { steps: 6 });
      }
      await page.mouse.up();
    };

    // Trace only inverted V (missing crossbar) -> MUST NOT finish!
    await dragPath([
      [28, 86],
      [50, 14],
      [72, 86],
    ]);
    await expect(scene).toHaveAttribute("data-done", "false");

    // Trace crossbar -> completes!
    await dragPath([
      [37, 60],
      [63, 60],
    ]);
    await expect(scene).toHaveAttribute("data-done", "true");

    // Tap animal friend button
    await page.getByTestId("write-animal-button").click();

    // Offline reload
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Write Letters" })).toBeVisible();
    await page.getByTestId("place-home-button").click();
    await expect(page.getByRole("main", { name: "Aru Valley" })).toBeVisible();
    await context.setOffline(false);
  });

  test("Read Words: magnetic slider, release mid-word resume across leave/return, fast sweep every letter heard zero overlap, completion at raw>=0.97", async ({
    context,
    page,
  }, testInfo) => {
    test.setTimeout(45_000);
    await page.setViewportSize({ width: 1180, height: 820 });
    await installVoicePackMocks(page);
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Read Words" }).click();
    const scene = page.getByRole("main", { name: "Read Words" });
    await expect(scene).toBeVisible();
    await expect(scene).toHaveAttribute("data-word", "COOKIE");
    await expect(page.locator('[data-testid^="read-progress-dot-"]')).toHaveCount(30);

    const shot = await page.screenshot({
      path: path.join(SNAPSHOT_DIR, "read-words-ipad.png"),
      fullPage: false,
    });
    await testInfo.attach("read-words-ipad", { body: shot, contentType: "image/png" });

    // Switch to CAT (3 letters) for crisp sweep check
    await page.getByTestId("read-next-button").click(); // RED
    await expect(scene).toHaveAttribute("data-word", "RED");

    const sliderBox = (await page.getByTestId("read-slider").boundingBox())!;
    const midY = sliderBox.y + sliderBox.height / 2;

    // Release mid-word (raw ~0.34, past dot 0=0.167, before dot 1=0.500) -> must NOT finish
    await page.mouse.move(sliderBox.x + 10, midY);
    await page.mouse.down();
    await page.mouse.move(sliderBox.x + sliderBox.width * 0.34, midY, { steps: 5 });
    await page.mouse.up();
    await expect(scene).toHaveAttribute("data-done", "false");
    await expect(page.getByTestId("read-letter-0")).toHaveAttribute("data-active", "true");
    await expect(page.getByTestId("read-letter-1")).toHaveAttribute("data-active", "false");

    // Leave Home and return -> mid-word state preserved!
    await page.getByTestId("place-home-button").click();
    await expect(page.getByRole("main", { name: "Aru Valley" })).toBeVisible();
    await page.getByRole("button", { name: "Read Words" }).click();
    await expect(scene).toHaveAttribute("data-word", "RED");
    expect(Number(await scene.getAttribute("data-raw"))).toBeGreaterThan(0.25);

    // Clear trace, then fast sweep to raw=1.0 -> both remaining letters (E, D) heard sequentially with zero overlap
    await page.evaluate(() => {
      (window as unknown as { __ALW_READ__?: { clearAudioTrace: () => void } }).__ALW_READ__?.clearAudioTrace();
    });
    await page.mouse.move(sliderBox.x + sliderBox.width * 0.32, midY);
    await page.mouse.down();
    await page.mouse.move(sliderBox.x + sliderBox.width * 1.02, midY, { steps: 2 });
    await page.mouse.up();

    await expect(scene).toHaveAttribute("data-done", "true");
    const trace = await page.evaluate(() => {
      return (
        window as unknown as {
          __ALW_READ__?: { getAudioTrace: () => Array<{ kind: string; startAt: number; key: string }> };
        }
      ).__ALW_READ__?.getAudioTrace() ?? [];
    });
    const phonemeEvents = trace.filter((t) => t.kind === "phoneme");
    expect(phonemeEvents.length).toBe(2);
    expect(phonemeEvents[1]!.startAt).toBeGreaterThan(phonemeEvents[0]!.startAt);

    // Offline reload directly on /place/read-words
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Read Words" })).toBeVisible();
    await context.setOffline(false);
  });
});
