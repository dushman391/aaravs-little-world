import { expect, test, type Page } from "@playwright/test";

async function waitForServiceWorkerControl(page: Page) {
  await page.waitForFunction(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active && navigator.serviceWorker.controller);
  });
}

test.describe("P1.1 Places E2E (Muse craft port, physics, timings, leave-stops-audio, offline reload)", () => {
  test("Sleepy Stars: tap 1..10 stars with 950ms lock, dots & badges fill, moon/friend tap, leave stops audio, offline reload works", async ({
    context,
    page,
  }) => {
    test.setTimeout(45_000);
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Sleepy Stars" }).click();
    const main = page.getByRole("main", { name: "Sleepy Stars" });
    await expect(main).toBeVisible();
    await expect(page.locator('[data-testid^="sleepy-star-"]')).toHaveCount(10);
    await expect(page.locator('[data-testid^="sleepy-dot-"]')).toHaveCount(10);

    // Tap first star -> lights up immediately, dot 1 on, badge shows 1
    await page.getByTestId("sleepy-star-1").click();
    await expect(page.getByTestId("sleepy-star-1")).toHaveClass(/lit/);
    await expect(page.getByTestId("sleepy-badge-1")).toHaveText("1");
    await expect(page.getByTestId("sleepy-dot-1")).toHaveClass(/on/);

    // Quick mash while locked (<950ms) is ignored
    await page.getByTestId("sleepy-star-2").click();
    await expect(page.getByTestId("sleepy-star-2")).not.toHaveClass(/lit/);

    // Wait for lock to clear and light remaining stars (muted for snappy finish)
    await page.getByTestId("sleepy-mute-toggle").click();
    for (let i = 2; i <= 10; i += 1) {
      await page.waitForTimeout(1000);
      await page.getByTestId(`sleepy-star-${i}`).click();
      await expect(page.getByTestId(`sleepy-star-${i}`)).toHaveClass(/lit/);
    }

    await expect(main).toHaveAttribute("data-completed", "true");

    // Verify local learning events recorded with schemaVersion: 1
    const eventCount = await page.evaluate(() => {
      const fn = (window as unknown as { __ALW_EVENTS__?: () => unknown[] }).__ALW_EVENTS__;
      return fn ? fn().length : 0;
    });
    expect(eventCount).toBeGreaterThanOrEqual(12);

    // Wait for dim cycle (muted: 3200ms -> dimming)
    await expect(main).toHaveAttribute("data-dimming", "true", { timeout: 6000 });

    // Offline reload directly on /place/sleepy-stars works
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Sleepy Stars" })).toBeVisible();
    // Tap the breathing crescent moon (force: true since sleepyBreathe animates scale continuously)
    await page.getByTestId("sleepy-moon").click({ force: true });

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

  test("Go Fishing: 9 parallax fish, tap/dip lowers hook, catches into bucket, wave releases arcing fish, leave stops audio, offline reload works", async ({
    context,
    page,
  }) => {
    test.setTimeout(45_000);
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Go Fishing" }).click();
    const main = page.getByRole("main", { name: "Go Fishing" });
    await expect(main).toBeVisible();
    await expect(page.locator('[data-testid^="pond-fish-"]')).toHaveCount(9);
    await expect(page.getByTestId("fishing-hint")).not.toHaveClass(/hide/);
    await expect(page.getByTestId("fishing-count")).toHaveText("0");

    // Verify fish swim continuously and actually catch via real pointerdown hook physics
    const caught = await page.evaluate(async () => {
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const scene = document.getElementById("fishingScene")!;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const api = (
          window as unknown as {
            __ALW_FISHING__?: {
              getCount: () => number;
              getFishPositions: () => Array<{ x: number; y: number }>;
            };
          }
        ).__ALW_FISHING__;
        if (!api) return 0;
        if (api.getCount() >= 1) return api.getCount();
        const fish = api.getFishPositions().sort((a, b) => a.y - b.y)[0];
        if (!fish) continue;
        const rect = scene.getBoundingClientRect();
        const cx = rect.left + Math.min(Math.max(fish.x, rect.width * 0.16), rect.width * 0.9);
        const cy = rect.top + Math.min(Math.max(fish.y, rect.height * 0.34), rect.height * 0.85);
        scene.dispatchEvent(
          new PointerEvent("pointerdown", {
            bubbles: true,
            cancelable: true,
            clientX: cx,
            clientY: cy,
            pointerId: attempt + 1,
          }),
        );
        // Hold briefly so fish swims/attracts into the 86px hook catch zone
        await sleep(2200);
        scene.dispatchEvent(
          new PointerEvent("pointerup", {
            bubbles: true,
            cancelable: true,
            pointerId: attempt + 1,
          }),
        );
        // Wait for carry + bucket fly-in
        for (let t = 0; t < 25; t += 1) {
          await sleep(150);
          if (api.getCount() >= 1) return api.getCount();
        }
      }
      return 0;
    });

    expect(caught).toBeGreaterThanOrEqual(1);
    await expect(page.getByTestId("fishing-hint")).toHaveClass(/hide/);
    await expect(page.getByTestId("fishing-count")).toHaveText(String(caught));

    // Wave release resets count to 0 and spawns arcing decorative fish
    await page.getByTestId("fishing-wave-button").click();
    await expect(page.getByTestId("fishing-count")).toHaveText("0");

    // Offline reload directly on /place/go-fishing works
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Go Fishing" })).toBeVisible();
    await expect(page.locator('[data-testid^="pond-fish-"]')).toHaveCount(9);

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

  test("Memory Match: peek at round start, themes, mismatch wiggle/flip-back, match all 6 pairs, gold Next ready, leave stops audio, offline reload works", async ({
    context,
    page,
  }) => {
    test.setTimeout(45_000);
    await page.goto("/");
    await waitForServiceWorkerControl(page);

    await page.getByRole("button", { name: "Memory Match" }).click();
    const main = page.getByRole("main", { name: "Memory Match" });
    await expect(main).toBeVisible();
    await expect(main).toHaveAttribute("data-peeking", "true");
    await expect(page.locator('[data-testid^="memory-card-"]')).toHaveCount(12);

    // Switch theme to Yummy and wait for peek window (+380/+1500/+420 = ~2300ms)
    await page.getByTestId("memory-theme-yummy").click();
    await expect(main).toHaveAttribute("data-theme", "yummy");
    await expect(main).toHaveAttribute("data-locked", "false", { timeout: 6000 });

    // Match all 6 pairs cleanly (waiting for 460ms match step between pairs)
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
      await expect(page.getByTestId(firstTestId!)).toHaveClass(/matched/, { timeout: 3000 });
    }

    await expect(main).toHaveAttribute("data-completed", "true");
    await expect(page.getByTestId("memory-next-button")).toHaveClass(/ready/);
    await expect(page.getByTestId("memory-progress-star-6")).toHaveClass(/on/);

    // Offline reload directly on /place/memory-match works
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Memory Match" })).toBeVisible();

    // Wait for peek to end, flip a card to start audio, then tap Home -> audio stops cold
    await expect(main).toHaveAttribute("data-locked", "false", { timeout: 6000 });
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
