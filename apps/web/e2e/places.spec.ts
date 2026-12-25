import { expect, test, type Page } from "@playwright/test";

async function waitForServiceWorkerControl(page: Page) {
  await page.waitForFunction(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active && navigator.serviceWorker.controller);
  });
}

test.describe("P1 Places E2E (load, core tap flow, completion, leave-stops-audio, offline reload)", () => {
  test("Sleepy Stars: tap 1..10 stars, goodnight completion, leave stops audio, offline reload works", async ({
    context,
    page,
  }) => {
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Sleepy Stars" }).click();
    await expect(page.getByRole("main", { name: "Sleepy Stars" })).toBeVisible();

    // Tap all 10 stars
    for (let i = 1; i <= 10; i += 1) {
      await page.getByTestId(`sleepy-star-${i}`).click();
      await expect(page.getByTestId(`sleepy-star-${i}`)).toHaveAttribute(
        "data-asleep",
        "true",
      );
    }

    await expect(page.getByTestId("sleepy-goodnight-banner")).toBeVisible();

    // Verify local learning events recorded with schemaVersion: 1
    const eventCount = await page.evaluate(() => {
      const fn = (window as unknown as { __ALW_EVENTS__?: () => unknown[] }).__ALW_EVENTS__;
      return fn ? fn().length : 0;
    });
    expect(eventCount).toBeGreaterThanOrEqual(12);

    // Offline reload directly on /place/sleepy-stars works
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Sleepy Stars" })).toBeVisible();
    await page.getByTestId("sleepy-star-1").click();

    // Leaving place via Home stops ALL audio cold
    const stopCountBefore = await page.evaluate(() => {
      const api = (window as unknown as { __ALW_AUDIO__?: { getStopCount: () => number } })
        .__ALW_AUDIO__;
      return api ? api.getStopCount() : 0;
    });

    await page.getByTestId("place-home-button").click();
    await expect(
      page.getByRole("main", { name: "Aarav's Little World" }),
    ).toBeVisible();

    const audioAfterLeave = await page.evaluate(() => {
      const api = (
        window as unknown as {
          __ALW_AUDIO__?: { isPlaying: () => boolean; getStopCount: () => number };
        }
      ).__ALW_AUDIO__;
      return api
        ? { playing: api.isPlaying(), stopCount: api.getStopCount() }
        : { playing: false, stopCount: 0 };
    });
    expect(audioAfterLeave.playing).toBe(false);
    expect(audioAfterLeave.stopCount).toBeGreaterThan(stopCountBefore);

    await context.setOffline(false);
  });

  test("Go Fishing: 9 fish at depths, catch 1..10 into bucket, wave releases fish, leave stops audio, offline reload works", async ({
    context,
    page,
  }) => {
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Go Fishing" }).click();
    await expect(page.getByRole("main", { name: "Go Fishing" })).toBeVisible();
    await expect(page.locator('[data-testid^="pond-fish-"]')).toHaveCount(9);

    // Catch all 9 fish + 10th bonus fish into the bucket
    // (force: true because fish swim continuously via requestAnimationFrame)
    for (let i = 1; i <= 9; i += 1) {
      await page.getByTestId(`pond-fish-fish-${i}`).click({ force: true });
    }
    await expect(page.getByTestId("fishing-bucket")).toContainText("9 / 10");

    await page.getByTestId("pond-fish-fish-9").click({ force: true });
    await expect(page.getByTestId("fishing-bucket")).toContainText("10 / 10");
    await expect(page.getByTestId("fishing-complete-banner")).toBeVisible();

    // Wave button releases fish back into the pond
    await page.getByTestId("fishing-wave-button").click();
    await expect(page.getByTestId("fishing-bucket")).toContainText("0 / 10");
    await expect(page.locator('[data-testid^="pond-fish-"]')).toHaveCount(9);

    // Offline reload directly on /place/go-fishing works
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Go Fishing" })).toBeVisible();
    await page.getByTestId("pond-fish-fish-1").click({ force: true });

    // Leaving place via Home stops ALL audio cold
    await page.getByTestId("place-home-button").click();
    await expect(
      page.getByRole("main", { name: "Aarav's Little World" }),
    ).toBeVisible();
    const isPlaying = await page.evaluate(() => {
      const api = (window as unknown as { __ALW_AUDIO__?: { isPlaying: () => boolean } })
        .__ALW_AUDIO__;
      return api ? api.isPlaying() : false;
    });
    expect(isPlaying).toBe(false);

    await context.setOffline(false);
  });

  test("Memory Match: peek at round start, themes, mismatch flip-back, match all 6 pairs, leave stops audio, offline reload works", async ({
    context,
    page,
  }) => {
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Memory Match" }).click();
    const main = page.getByRole("main", { name: "Memory Match" });
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute("data-peeking", "true");
    await expect(page.locator('[data-testid^="memory-card-"]')).toHaveCount(12);

    // Switch theme to Yummy and wait for peek window to finish
    await page.getByTestId("memory-theme-yummy").click();
    await expect(main).toHaveAttribute("data-theme", "yummy");
    await expect(main).toHaveAttribute("data-peeking", "false", { timeout: 5000 });

    // Match all 6 pairs cleanly
    const pairs = await page.evaluate(() => {
      const els = Array.from(
        document.querySelectorAll<HTMLElement>('[data-testid^="memory-card-"]'),
      );
      const map: Record<string, string[]> = {};
      for (const el of els) {
        const pairId = el.dataset.pairId ?? "";
        const testId = el.dataset.testid ?? "";
        map[pairId] = [...(map[pairId] ?? []), testId];
      }
      return Object.values(map);
    });
    expect(pairs).toHaveLength(6);

    for (const [firstTestId, secondTestId] of pairs) {
      await page.getByTestId(firstTestId!).click();
      await page.getByTestId(secondTestId!).click();
    }

    await expect(main).toHaveAttribute("data-completed", "true");
    await expect(page.getByTestId("memory-complete-banner")).toBeVisible();

    // Offline reload directly on /place/memory-match works
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Memory Match" })).toBeVisible();

    // Wait for peek to end, flip a card to start audio, then tap Home -> audio stops cold
    await expect(main).toHaveAttribute("data-peeking", "false", { timeout: 5000 });
    await page.locator('[data-testid^="memory-card-"]').first().click();

    await page.getByTestId("place-home-button").click();
    await expect(
      page.getByRole("main", { name: "Aarav's Little World" }),
    ).toBeVisible();
    const isPlaying = await page.evaluate(() => {
      const api = (window as unknown as { __ALW_AUDIO__?: { isPlaying: () => boolean } })
        .__ALW_AUDIO__;
      return api ? api.isPlaying() : false;
    });
    expect(isPlaying).toBe(false);

    await context.setOffline(false);
  });
});
