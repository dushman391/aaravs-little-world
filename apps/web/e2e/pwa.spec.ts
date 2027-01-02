import { readFile } from "node:fs/promises";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { installVoicePackMocks } from "./voicePackMock.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, "../dist");

const EXPECTED_PLACES = [
  "Nursery Rhymes",
  "Go Fishing",
  "School Day",
  "Memory Match",
  "Spinning Globe",
  "Sleepy Stars",
  "Write Letters",
  "Sink or Float",
  "Picture Puzzle",
  "Read Words",
  "Lines & Patterns",
];

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

test.describe("PWA shell, offline reload, and between-session update", () => {
  test("home screen loads full-screen landscape with all 11 places and valid installable manifest", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    const externalRequests: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("request", (req) => {
      const url = new URL(req.url());
      if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") {
        externalRequests.push(req.url());
      }
    });

    await installVoicePackMocks(page);
    await page.goto("/");
    await expect(page).toHaveTitle("Aru Valley");
    await expect(page.getByRole("heading", { level: 1, name: "Aru Valley" })).toBeVisible();

    // All 11 places render as buttons (10 proven places + Lines & Patterns)
    for (const label of EXPECTED_PLACES) {
      await expect(page.getByRole("button", { name: label })).toBeVisible();
    }

    // Full-screen landscape without page scrollbars
    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
    }));
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
    expect(layout.scrollHeight).toBeLessThanOrEqual(layout.clientHeight);

    // PWA manifest & icon checks (installability contract)
    const manifestLink = page.locator('link[rel="manifest"]');
    await expect(manifestLink).toHaveAttribute("href", "/manifest.webmanifest");

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      name: string;
      short_name: string;
      display: string;
      orientation: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
    };
    expect(manifest.name).toBe("Aru Valley");
    expect(manifest.short_name).toBe("Aru Valley");
    expect(manifest.display).toBe("standalone");
    expect(manifest.orientation).toBe("landscape");
    expect(manifest.icons.some((i) => i.sizes === "192x192")).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === "512x512")).toBe(true);
    expect(manifest.icons.some((i) => i.purpose === "maskable")).toBe(true);

    for (const icon of manifest.icons) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.status()).toBe(200);
      expect(iconRes.headers()["content-type"]).toContain("image/png");
    }

    // Privacy invariant: zero third-party requests, zero console errors
    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("airplane-mode reload after first load renders home screen offline", async ({
    context,
    page,
  }) => {
    await installVoicePackMocks(page);
    await page.goto("/");
    await expect(page).toHaveTitle("Aru Valley");
    await expect(page.getByRole("heading", { level: 1, name: "Aru Valley" })).toBeVisible();

    // Wait for the Service Worker to install, activate, and control this page
    await page.waitForFunction(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active && navigator.serviceWorker.controller);
    });

    // Enable airplane mode (fully offline) and reload
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });

    for (const label of EXPECTED_PLACES) {
      await expect(page.getByRole("button", { name: label })).toBeVisible();
    }

    // Offline SPA navigation fallback also renders app shell & playable place cleanly
    await page.goto("/place/go-fishing", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main", { name: "Go Fishing" })).toBeVisible();

    await context.setOffline(false);
  });

  test("deploying a visible change never swaps mid-session and updates automatically on next launch", async ({
    browser,
  }) => {
    let activeRelease: "v1" | "v2" = "v1";

    const server = http.createServer(async (req, res) => {
      const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
      const pathname = reqUrl.pathname === "/" ? "/index.html" : reqUrl.pathname;
      const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
      const filePath = path.join(DIST_DIR, safePath);

      try {
        let body = await readFile(filePath);
        const ext = path.extname(filePath);
        const contentType = MIME_TYPES[ext] ?? "application/octet-stream";

        if (activeRelease === "v2" && safePath === "/index.html") {
          const html = body
            .toString("utf8")
            .replace("<html lang=\"en\">", "<html lang=\"en\" data-release=\"v2\">")
            .replace(
              "<title>Aru Valley</title>",
              "<title>Aru Valley — Updated</title>",
            );
          body = Buffer.from(html, "utf8");
        } else if (activeRelease === "v2" && safePath === "/sw.js") {
          const sw = body
            .toString("utf8")
            .replace("alw-shell-", "alw-shell-v2-");
          body = Buffer.from(sw, "utf8");
        }

        res.writeHead(200, {
          "Content-Type": contentType,
          "Cache-Control": "no-store",
        });
        res.end(body);
      } catch {
        const fallback = await readFile(path.join(DIST_DIR, "index.html"));
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(fallback);
      }
    });

    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;

    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      serviceWorkers: "allow",
    });

    try {
      // Session 1: launches on v1
      const page1 = await context.newPage();
      await page1.goto(baseUrl);
      await expect(page1).toHaveTitle("Aru Valley");
      await expect(page1.locator("html")).not.toHaveAttribute("data-release", "v2");

      // Wait until SW v1 is active and controlling Session 1
      await page1.waitForFunction(async () => {
        const reg = await navigator.serviceWorker.ready;
        return Boolean(reg.active && navigator.serviceWorker.controller);
      });

      // Deploy v2 while Session 1 is still open and playing
      activeRelease = "v2";

      // Trigger update check while Session 1 is active
      await page1.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      });

      // Wait for SW v2 to finish installing and enter the WAITING state
      await page1.waitForFunction(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        return Boolean(reg?.waiting);
      });

      // Assert active session was NOT disrupted or swapped mid-game
      await expect(page1).toHaveTitle("Aru Valley");
      await expect(page1.locator("html")).not.toHaveAttribute("data-release", "v2");
      await expect(page1.locator("main")).toHaveAttribute(
        "data-sw-update-waiting",
        "true",
      );

      // End Session 1 (triggers pagehide -> ACTIVATE_ON_SESSION_END)
      await page1.close();

      // Session 2: next launch automatically gets v2 with zero manual action
      const page2 = await context.newPage();
      await page2.goto(baseUrl);
      await expect(page2).toHaveTitle("Aru Valley — Updated");
      await expect(page2.locator("html")).toHaveAttribute("data-release", "v2");

      // And Session 2 works completely offline on v2!
      await context.setOffline(true);
      await page2.reload({ waitUntil: "domcontentloaded" });
      await expect(page2).toHaveTitle("Aru Valley — Updated");
      await expect(page2.getByRole("button", { name: "Nursery Rhymes" })).toBeVisible();
    } finally {
      await context.close();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
