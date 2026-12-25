import type { HealthResponse } from "@alw/shared";
import { describe, expect, it } from "vitest";
import { app } from "./index.ts";

function createTestEnv(overrides?: Partial<Env>): Env {
  return {
    APP_VERSION: "0.2.0",
    ASSETS: {
      fetch: async () => new Response("asset-ok", { status: 200 }),
    } as unknown as Fetcher,
    DB: {} as unknown as D1Database,
    CONTENT_BUCKET: {} as unknown as R2Bucket,
    CONFIG_KV: {} as unknown as KVNamespace,
    ...overrides,
  };
}

describe("workers/api", () => {
  it("returns healthy JSON payload with DB, R2 CONTENT_BUCKET, and KV bindings on GET /api/health", async () => {
    const res = await app.request("/api/health", undefined, createTestEnv());
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const body = (await res.json()) as HealthResponse;
    expect(body.status).toBe("ok");
    expect(body.service).toBe("aaravs-little-world");
    expect(body.version).toBe("0.2.0");
    expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
    expect(body.bindings).toEqual({
      db: true,
      contentBucket: true,
      configKv: true,
    });
  });

  it("reports missing bindings cleanly in isolated preview environments", async () => {
    const res = await app.request(
      "/api/health",
      undefined,
      createTestEnv({
        DB: undefined as unknown as D1Database,
        CONTENT_BUCKET: undefined as unknown as R2Bucket,
        CONFIG_KV: undefined as unknown as KVNamespace,
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as HealthResponse;
    expect(body.bindings).toEqual({
      db: false,
      contentBucket: false,
      configKv: false,
    });
  });

  it("returns 404 JSON for unknown /api/* routes", async () => {
    const res = await app.request("/api/does-not-exist", undefined, createTestEnv());
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not Found" });
  });

  it("delegates non-API routes to ASSETS binding", async () => {
    const res = await app.request("/", undefined, createTestEnv());
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("asset-ok");
  });
});
