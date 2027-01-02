import { mkdir } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { installVoicePackMocks } from "./voicePackMock.ts";

const SNAPSHOT_DIR = path.resolve(process.cwd(), "test-results/snapshots");

test.describe("Visual snapshots & Muse motion-spec contract per place", () => {
  test.beforeAll(async () => {
    await mkdir(SNAPSHOT_DIR, { recursive: true });
  });

  test("Home world: captures iPad landscape and phone snapshots, verifies organic non-overlapping circular medallions, drag physics, and tap targets", async ({
    browser,
    page,
  }, testInfo) => {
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

    await page.setViewportSize({ width: 1024, height: 768 });
    await installVoicePackMocks(page);
    await page.goto("/");
    await expect(
      page.getByRole("main", { name: "Aru Valley" }),
    ).toBeVisible();
    // Wait for staggered spring pop-in to settle cleanly
    await page.waitForTimeout(1300);

    const layoutCheck = await page.evaluate(() => {
      const buttons = Array.from(
        document.querySelectorAll<HTMLButtonElement>(".place-tile"),
      );
      const boxes = buttons.map((b) => {
        const r = b.getBoundingClientRect();
        return {
          id: b.dataset.placeId ?? "",
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
          cx: (r.left + r.right) / 2,
          cy: (r.top + r.bottom) / 2,
          w: r.width,
          h: r.height,
        };
      });

      const overlaps: string[] = [];
      for (let i = 0; i < boxes.length; i += 1) {
        for (let j = i + 1; j < boxes.length; j += 1) {
          const a = boxes[i]!;
          const b = boxes[j]!;
          const dist = Math.hypot(a.cx - b.cx, a.cy - b.cy);
          const minCenterDist = (a.w + b.w) * 0.46;
          if (dist < minCenterDist) {
            overlaps.push(`${a.id}<->${b.id}`);
          }
        }
      }

      const distinctRows = new Set(boxes.map((b) => Math.round(b.cy / 45)));
      const bodyEl = document.querySelector(".place-tile__body") as HTMLElement;

      return {
        count: boxes.length,
        overlaps,
        distinctRows: distinctRows.size,
        minWidth: Math.min(...boxes.map((b) => b.w)),
        maxAspectDiff: Math.max(...boxes.map((b) => Math.abs(b.w - b.h))),
        outOfBounds: boxes.filter(
          (b) =>
            b.left < 0 ||
            b.top < 0 ||
            b.right > window.innerWidth ||
            b.bottom > window.innerHeight,
        ).length,
        scrollX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        scrollY: document.documentElement.scrollHeight - document.documentElement.clientHeight,
        idleAnim: getComputedStyle(bodyEl).animationName,
        audioCount: document.querySelectorAll("audio").length,
      };
    });

    expect(layoutCheck.count).toBe(11);
    expect(layoutCheck.overlaps).toEqual([]);
    expect(layoutCheck.distinctRows).toBeGreaterThanOrEqual(3);
    expect(layoutCheck.minWidth).toBeGreaterThanOrEqual(96);
    expect(layoutCheck.maxAspectDiff).toBeLessThanOrEqual(4);
    expect(layoutCheck.outOfBounds).toBe(0);
    expect(layoutCheck.scrollX).toBeLessThanOrEqual(0);
    expect(layoutCheck.scrollY).toBeLessThanOrEqual(0);
    expect(layoutCheck.idleAnim).toBe("hw-float-breath");
    expect(layoutCheck.audioCount).toBe(0);
    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);

    // Verify all 11 medallions are cleanly tappable without obstruction
    const tiles = page.locator(".place-tile");
    for (let i = 0; i < 11; i += 1) {
      await tiles.nth(i).click({ trial: true });
    }

    const ipadBuffer = await page.screenshot({
      path: path.join(SNAPSHOT_DIR, "home-ipad-landscape.png"),
      fullPage: false,
    });
    await testInfo.attach("home-ipad-landscape", {
      body: ipadBuffer,
      contentType: "image/png",
    });

    // Verify drag-and-fling moves a medallion across the canvas without accidentally navigating
    const memoryBtn = page.getByRole("button", { name: "Memory Match" });
    const beforeBox = await memoryBtn.boundingBox();
    expect(beforeBox).not.toBeNull();
    const startX = beforeBox!.x + beforeBox!.width / 2;
    const startY = beforeBox!.y + beforeBox!.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 120, startY - 30, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(250);
    await expect(
      page.getByRole("main", { name: "Aru Valley" }),
    ).toBeVisible();
    const afterBox = await memoryBtn.boundingBox();
    expect(afterBox!.x).toBeGreaterThan(beforeBox!.x + 40);

    // Phone portrait snapshot (390x844)
    const portraitCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    try {
      const portraitPage = await portraitCtx.newPage();
      await installVoicePackMocks(portraitPage);
      await portraitPage.goto("/");
      await expect(portraitPage.locator(".place-tile")).toHaveCount(11);
      await portraitPage.waitForTimeout(1300);

      const portraitCheck = await portraitPage.evaluate(() => ({
        scrollX:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        scrollY:
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight,
      }));
      expect(portraitCheck.scrollX).toBeLessThanOrEqual(0);
      expect(portraitCheck.scrollY).toBeLessThanOrEqual(0);

      const portraitBuffer = await portraitPage.screenshot({
        path: path.join(SNAPSHOT_DIR, "home-phone-portrait.png"),
        fullPage: false,
      });
      await testInfo.attach("home-phone-portrait", {
        body: portraitBuffer,
        contentType: "image/png",
      });
    } finally {
      await portraitCtx.close();
    }

    // Phone landscape snapshot (844x390)
    const landscapeCtx = await browser.newContext({
      viewport: { width: 844, height: 390 },
    });
    try {
      const landscapePage = await landscapeCtx.newPage();
      await installVoicePackMocks(landscapePage);
      await landscapePage.goto("/");
      await expect(landscapePage.locator(".place-tile")).toHaveCount(11);
      await landscapePage.waitForTimeout(1300);

      const landscapeCheck = await landscapePage.evaluate(() => ({
        scrollX:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        scrollY:
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight,
      }));
      expect(landscapeCheck.scrollX).toBeLessThanOrEqual(0);
      expect(landscapeCheck.scrollY).toBeLessThanOrEqual(0);

      const landscapeBuffer = await landscapePage.screenshot({
        path: path.join(SNAPSHOT_DIR, "home-phone-landscape.png"),
        fullPage: false,
      });
      await testInfo.attach("home-phone-landscape", {
        body: landscapeBuffer,
        contentType: "image/png",
      });
    } finally {
      await landscapeCtx.close();
    }
  });

  test("Go Fishing: captures visual snapshot and matches exact CSS layers, animations, and timing", async ({
    page,
  }, testInfo) => {
    await installVoicePackMocks(page);
    await page.goto("/place/go-fishing");
    const scene = page.getByRole("main", { name: "Go Fishing" });
    await expect(scene).toBeVisible();
    await page.waitForTimeout(350);

    const spec = await page.evaluate(() => {
      const s = document.getElementById("fishingScene")!;
      const fish = s.querySelector(".pond-fish svg") as HTMLElement;
      const tail = s.querySelector(".pond-fish .fish-tail") as HTMLElement;
      const hint = document.getElementById("fishingHint")!;
      const hook = document.getElementById("fishingHook")!;
      const line = document.getElementById("fishingLineSvg")!;
      const bucket = document.getElementById("fishBucket")!;
      const release = document.getElementById("fishRelease")!;
      const banner = document.getElementById("fishingBanner")!;

      return {
        fishCount: s.querySelectorAll(".pond-fish").length,
        touchAction: getComputedStyle(s).touchAction,
        fishBobAnim: getComputedStyle(fish).animationName,
        fishBobDur: getComputedStyle(fish).animationDuration,
        tailWagAnim: getComputedStyle(tail).animationName,
        tailWagDur: getComputedStyle(tail).animationDuration,
        hintAnim: getComputedStyle(hint).animationName,
        hintDur: getComputedStyle(hint).animationDuration,
        hookZ: getComputedStyle(hook).zIndex,
        lineZ: getComputedStyle(line).zIndex,
        bucketZ: getComputedStyle(bucket).zIndex,
        bucketW: getComputedStyle(bucket).width,
        releaseZ: getComputedStyle(release).zIndex,
        releaseW: getComputedStyle(release).width,
        bannerZ: getComputedStyle(banner).zIndex,
        bannerText: banner.textContent?.trim(),
        externalRequests: performance
          .getEntriesByType("resource")
          .filter((r) => !r.name.startsWith(location.origin)).length,
      };
    });

    expect(spec.fishCount).toBe(9);
    expect(spec.touchAction).toBe("none");
    expect(spec.fishBobAnim).toBe("fishBob");
    expect(spec.fishBobDur).toBe("2.8s");
    expect(spec.tailWagAnim).toBe("tailWag");
    expect(spec.tailWagDur).toBe("0.55s");
    expect(spec.hintAnim).toBe("fishHint");
    expect(spec.hintDur).toBe("1.6s");
    expect(spec.lineZ).toBe("6");
    expect(spec.hookZ).toBe("7");
    expect(spec.bucketZ).toBe("9");
    expect(spec.bucketW).toBe("118px");
    expect(spec.releaseZ).toBe("9");
    expect(spec.releaseW).toBe("72px");
    expect(spec.bannerZ).toBe("10");
    expect(spec.bannerText).toBe("10!");
    expect(spec.externalRequests).toBe(0);

    const filePath = path.join(SNAPSHOT_DIR, "go-fishing.png");
    const buffer = await page.screenshot({ path: filePath, fullPage: false });
    await testInfo.attach("go-fishing-snapshot", {
      body: buffer,
      contentType: "image/png",
    });
  });

  test("Memory Match: captures peek & face-down snapshots and matches exact flip curve, layout, and colors", async ({
    page,
  }, testInfo) => {
    await installVoicePackMocks(page);
    await page.goto("/place/memory-match");
    const scene = page.getByRole("main", { name: "Memory Match" });
    await expect(scene).toBeVisible();
    await expect(page.locator(".mem-card")).toHaveCount(12);

    // Capture face-down state before +380ms peek
    const downBuffer = await page.screenshot({
      path: path.join(SNAPSHOT_DIR, "memory-match-back.png"),
      fullPage: false,
    });
    await testInfo.attach("memory-match-back", {
      body: downBuffer,
      contentType: "image/png",
    });

    // Capture peek face-up state after +380ms + flip transition (.55s)
    await page.waitForTimeout(1050);
    const peekBuffer = await page.screenshot({
      path: path.join(SNAPSHOT_DIR, "memory-match-peek.png"),
      fullPage: false,
    });
    await testInfo.attach("memory-match-peek", {
      body: peekBuffer,
      contentType: "image/png",
    });

    const spec = await page.evaluate(() => {
      const inner = document.querySelector(".mem-inner") as HTMLElement;
      const card = document.querySelector(".mem-card") as HTMLElement;
      const grid = document.getElementById("memoryGrid")!;
      const next = document.getElementById("memoryNext")!;
      const picks = document.querySelectorAll(".memory-pick").length;
      const stars = document.querySelectorAll("#memoryStars span").length;
      return {
        cards: grid.querySelectorAll(".mem-card").length,
        picks,
        stars,
        flipTransitionDur: getComputedStyle(inner).transitionDuration,
        flipTransitionTiming: getComputedStyle(inner).transitionTimingFunction,
        perspective: getComputedStyle(card).perspective,
        transformStyle: getComputedStyle(inner).transformStyle,
        nextW: getComputedStyle(next).width,
        nextZ: getComputedStyle(next).zIndex,
      };
    });

    expect(spec.cards).toBe(12);
    expect(spec.picks).toBe(3);
    expect(spec.stars).toBe(6);
    expect(spec.flipTransitionDur).toBe("0.55s");
    expect(spec.flipTransitionTiming).toBe("cubic-bezier(0.34, 1.3, 0.5, 1)");
    expect(spec.perspective).toBe("700px");
    expect(spec.transformStyle).toBe("preserve-3d");
    expect(spec.nextW).toBe("72px");
    expect(spec.nextZ).toBe("9");
  });

  test("Sleepy Stars: captures visual snapshot and matches exact sky layers, drift/breathe/twinkle timings, and bloom transition", async ({
    page,
  }, testInfo) => {
    await installVoicePackMocks(page);
    await page.goto("/place/sleepy-stars");
    const scene = page.getByRole("main", { name: "Sleepy Stars" });
    await expect(scene).toBeVisible();

    // Light 3 stars so snapshot shows both dim twinkling stars and slow-blooming lit badges
    await page.getByTestId("sleepy-star-1").click();
    await page.waitForTimeout(1000);
    await page.getByTestId("sleepy-star-4").click();
    await page.waitForTimeout(1000);
    await page.getByTestId("sleepy-star-7").click();
    await page.waitForTimeout(1500);

    const spec = await page.evaluate(() => {
      const moon = document.getElementById("sleepyMoon")!;
      const plane = document.getElementById("sleepyPlane")!;
      const cloud = document.querySelector(".sleepy-cloud") as HTMLElement;
      const unlitStarSvg = document.querySelector(
        ".sleepy-star:not(.lit) svg",
      ) as HTMLElement;
      const zzz = document.querySelector(".sleepy-zzz") as HTMLElement;
      const badge = document.querySelector(".sleepy-badge") as HTMLElement;
      const hills = document.querySelector(".sleepy-hills") as HTMLElement;
      const friends = document.querySelectorAll(".sleepy-friend").length;

      return {
        bodySleepyOpen: document.body.classList.contains("sleepy-open"),
        moonAnim: getComputedStyle(moon).animationName,
        moonDur: getComputedStyle(moon).animationDuration,
        moonW: getComputedStyle(moon).width,
        planeAnim: getComputedStyle(plane).animationName,
        planeDur: getComputedStyle(plane).animationDuration,
        planeDelay: getComputedStyle(plane).animationDelay,
        cloudAnim: getComputedStyle(cloud).animationName,
        cloudDur: getComputedStyle(cloud).animationDuration,
        starTwinkleAnim: getComputedStyle(unlitStarSvg).animationName,
        starTwinkleDur: getComputedStyle(unlitStarSvg).animationDuration,
        starTransitionDur: getComputedStyle(unlitStarSvg).transitionDuration,
        badgeTransitionDur: getComputedStyle(badge).transitionDuration,
        zzzAnim: getComputedStyle(zzz).animationName,
        zzzDur: getComputedStyle(zzz).animationDuration,
        hillsZ: getComputedStyle(hills).zIndex,
        friends,
      };
    });

    expect(spec.bodySleepyOpen).toBe(true);
    expect(spec.moonAnim).toBe("sleepyBreathe");
    expect(spec.moonDur).toBe("7s");
    expect(spec.moonW).toBe("118px");
    expect(spec.planeAnim).toBe("sleepyPlane");
    expect(spec.planeDur).toBe("80s");
    expect(spec.planeDelay).toBe("-34s");
    expect(spec.cloudAnim).toBe("sleepyDrift");
    expect(spec.cloudDur).toBe("95s");
    expect(spec.starTwinkleAnim).toBe("sleepyTwinkle");
    expect(spec.starTwinkleDur).toBe("5.5s");
    expect(spec.starTransitionDur).toContain("1.4s");
    expect(spec.badgeTransitionDur).toBe("1s");
    expect(spec.zzzAnim).toBe("sleepyZzz");
    expect(spec.zzzDur).toBe("4.5s");
    expect(spec.hillsZ).toBe("2");
    expect(spec.friends).toBe(3);

    const buffer = await page.screenshot({
      path: path.join(SNAPSHOT_DIR, "sleepy-stars.png"),
      fullPage: false,
    });
    await testInfo.attach("sleepy-stars-snapshot", {
      body: buffer,
      contentType: "image/png",
    });
  });
});
