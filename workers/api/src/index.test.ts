import {
  VOICE_PACK_ALLOWED_OBJECT_KEYS,
  VOICE_PACK_DEVICE_TOKEN_HEADER,
  VOICE_PACK_KV_KEYS,
  VOICE_PACK_MANIFEST_PATH,
  VOICE_PACK_OBJECT_KEYS,
  validateVoicePackManifest,
  type HealthResponse,
  type VoicePackManifest,
} from "@alw/shared";
import { describe, expect, it } from "vitest";
import { app } from "./index.ts";
import { signVoiceObjectKey } from "./voicePack.ts";

const TEST_DEVICE_TOKEN = "test-device-token-value-1234567890";
const TEST_SIGNING_SECRET = "test-signing-secret-value-0987654321";

function createMockKv(values: Record<string, string | object | null> = {}): KVNamespace {
  return {
    get: async (key: string, type?: string) => {
      const value = values[key];
      if (value === undefined || value === null) return null;
      if (type === "json") {
        return typeof value === "string" ? JSON.parse(value) : value;
      }
      return typeof value === "string" ? value : JSON.stringify(value);
    },
  } as unknown as KVNamespace;
}

function createMockR2Object(
  key: string,
  bytes: Uint8Array,
  range?: { offset: number; length: number },
): R2ObjectBody {
  const slice = range
    ? bytes.slice(range.offset, range.offset + range.length)
    : bytes;
  return {
    key,
    version: "v1",
    size: bytes.byteLength,
    etag: "etag-1",
    httpEtag: '"etag-1"',
    checksums: {},
    uploaded: new Date("2026-12-26T00:00:00Z"),
    httpMetadata: { contentType: "audio/mpeg" },
    storageClass: "Standard",
    ...(range ? { range } : {}),
    writeHttpMetadata(headers: Headers) {
      headers.set("Content-Type", "audio/mpeg");
    },
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(slice);
        controller.close();
      },
    }),
    bodyUsed: false,
    arrayBuffer: async () => slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength),
    bytes: async () => slice,
    text: async () => new TextDecoder().decode(slice),
    json: async () => JSON.parse(new TextDecoder().decode(slice)),
    blob: async () => new Blob([slice]),
  } as unknown as R2ObjectBody;
}

function parseSingleRange(
  rangeHeader: string | null,
  totalSize: number,
): { offset: number; length: number } | "unsatisfiable" | undefined {
  if (!rangeHeader) return undefined;
  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
  if (!match) return undefined;
  const [, startStr, endStr] = match;
  if (!startStr && !endStr) return undefined;
  if (!startStr && endStr) {
    const suffix = Number.parseInt(endStr, 10);
    if (suffix <= 0 || totalSize === 0) return "unsatisfiable";
    const length = Math.min(suffix, totalSize);
    return { offset: totalSize - length, length };
  }
  const start = Number.parseInt(startStr!, 10);
  if (start >= totalSize) return "unsatisfiable";
  if (!endStr) {
    return { offset: start, length: totalSize - start };
  }
  const end = Number.parseInt(endStr, 10);
  if (end < start) return "unsatisfiable";
  const clampedEnd = Math.min(end, totalSize - 1);
  return { offset: start, length: clampedEnd - start + 1 };
}

function createMockR2(objects: Record<string, Uint8Array>): R2Bucket {
  return {
    head: async (key: string) => {
      const data = objects[key];
      if (!data) return null;
      return {
        key,
        size: data.byteLength,
        httpEtag: '"etag-1"',
        httpMetadata: { contentType: "audio/mpeg" },
        writeHttpMetadata(headers: Headers) {
          headers.set("Content-Type", "audio/mpeg");
        },
      } as unknown as R2Object;
    },
    get: async (key: string, options?: R2GetOptions) => {
      const data = objects[key];
      if (!data) return null;
      const rangeHeader =
        options?.range instanceof Headers ? options.range.get("Range") : null;
      const parsed = parseSingleRange(rangeHeader, data.byteLength);
      if (parsed === "unsatisfiable") {
        throw new Error("The requested range is not satisfiable (10039)");
      }
      return createMockR2Object(key, data, parsed);
    },
  } as unknown as R2Bucket;
}

function createSampleMp3Bytes(length = 4096): Uint8Array {
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i += 1) {
    bytes[i] = i % 251;
  }
  return bytes;
}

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

  describe("voice pack manifest and signed R2 object routes", () => {
    const sampleRhymes = createSampleMp3Bytes(4096);
    const sampleAnimals = createSampleMp3Bytes(2048);

    function createVoiceEnv(overrides?: Partial<Env>): Env {
      return createTestEnv({
        CONFIG_KV: createMockKv({
          [VOICE_PACK_KV_KEYS.deviceToken]: TEST_DEVICE_TOKEN,
          [VOICE_PACK_KV_KEYS.signingSecret]: TEST_SIGNING_SECRET,
          [VOICE_PACK_KV_KEYS.animalClips]: {
            cow: { start: 0.5, dur: 1.2 },
            sheep: { start: 2.0, dur: 1.1 },
          },
        }),
        CONTENT_BUCKET: createMockR2({
          [VOICE_PACK_OBJECT_KEYS.rhymesSprite]: sampleRhymes,
          [VOICE_PACK_OBJECT_KEYS.animalsSprite]: sampleAnimals,
        }),
        ...overrides,
      });
    }

    it("rejects unauthorized manifest requests in both prod and isolated previews", async () => {
      const noHeaderProd = await app.request(
        VOICE_PACK_MANIFEST_PATH,
        undefined,
        createVoiceEnv(),
      );
      expect(noHeaderProd.status).toBe(401);
      expect(noHeaderProd.headers.get("cache-control")).toBe("no-store");

      const noHeaderPreview = await app.request(
        VOICE_PACK_MANIFEST_PATH,
        undefined,
        createTestEnv({
          CONFIG_KV: undefined as unknown as KVNamespace,
          CONTENT_BUCKET: undefined as unknown as R2Bucket,
        }),
      );
      expect(noHeaderPreview.status).toBe(401);

      const wrongToken = await app.request(
        VOICE_PACK_MANIFEST_PATH,
        { headers: { [VOICE_PACK_DEVICE_TOKEN_HEADER]: "wrong" } },
        createVoiceEnv(),
      );
      expect(wrongToken.status).toBe(401);
    });

    it("returns 503 when token header is sent but preview/KV bindings are unavailable", async () => {
      const previewRes = await app.request(
        VOICE_PACK_MANIFEST_PATH,
        { headers: { [VOICE_PACK_DEVICE_TOKEN_HEADER]: TEST_DEVICE_TOKEN } },
        createTestEnv({
          CONFIG_KV: undefined as unknown as KVNamespace,
          CONTENT_BUCKET: undefined as unknown as R2Bucket,
        }),
      );
      expect(previewRes.status).toBe(503);

      const missingKvKeysRes = await app.request(
        VOICE_PACK_MANIFEST_PATH,
        { headers: { [VOICE_PACK_DEVICE_TOKEN_HEADER]: TEST_DEVICE_TOKEN } },
        createVoiceEnv({ CONFIG_KV: createMockKv({}) }),
      );
      expect(missingKvKeysRes.status).toBe(503);
    });

    it("returns a valid signed VoicePackManifest for all 17 keys without leaking secrets", async () => {
      const res = await app.request(
        `https://aaravs-little-world.example${VOICE_PACK_MANIFEST_PATH}`,
        { headers: { [VOICE_PACK_DEVICE_TOKEN_HEADER]: TEST_DEVICE_TOKEN } },
        createVoiceEnv(),
      );
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("no-store");

      const rawText = await res.text();
      expect(rawText).not.toContain(TEST_DEVICE_TOKEN);
      expect(rawText).not.toContain(TEST_SIGNING_SECRET);

      const manifest = JSON.parse(rawText) as VoicePackManifest;
      expect(validateVoicePackManifest(manifest)).toEqual({ ok: true, errors: [] });
      expect(manifest.rhymesSprite.url).toContain("/api/voice-pack/object/assets/voice/rhymes.mp3?");
      expect(manifest.animalsSprite.url).toContain("/api/voice-pack/object/assets/sfx/animals.mp3?");
      expect(manifest.animalsSprite.clips).toEqual({
        cow: { start: 0.5, dur: 1.2 },
        sheep: { start: 2.0, dur: 1.1 },
      });
      expect(Object.keys(manifest.p1ClipUrls ?? {})).toHaveLength(15);
      expect(VOICE_PACK_ALLOWED_OBJECT_KEYS).toHaveLength(17);
    });

    it("serves HEAD, full GET, and Range 206/416 requests for signed object URLs and rejects invalid/expired/unlisted requests", async () => {
      const env = createVoiceEnv();
      const manifestRes = await app.request(
        `https://aaravs-little-world.example${VOICE_PACK_MANIFEST_PATH}`,
        { headers: { [VOICE_PACK_DEVICE_TOKEN_HEADER]: TEST_DEVICE_TOKEN } },
        env,
      );
      const manifest = (await manifestRes.json()) as VoicePackManifest;
      const rhymesUrl = manifest.rhymesSprite.url!;

      // Unsigned & listing requests are denied
      const unsignedRes = await app.request(
        "https://aaravs-little-world.example/api/voice-pack/object/assets/voice/rhymes.mp3",
        undefined,
        env,
      );
      expect(unsignedRes.status).toBe(401);

      const listRes = await app.request(
        "https://aaravs-little-world.example/api/voice-pack/object/",
        undefined,
        env,
      );
      expect(listRes.status).toBe(401);

      // Tampered object key using rhymes signature is rejected
      const parsedRhymesUrl = new URL(rhymesUrl);
      const tamperedRes = await app.request(
        `https://aaravs-little-world.example/api/voice-pack/object/assets/sfx/animals.mp3${parsedRhymesUrl.search}`,
        undefined,
        env,
      );
      expect(tamperedRes.status).toBe(401);

      // Expired URL is rejected
      const expiredExp = Math.floor(Date.now() / 1000) - 60;
      const expiredSig = await signVoiceObjectKey(
        VOICE_PACK_OBJECT_KEYS.rhymesSprite,
        expiredExp,
        TEST_SIGNING_SECRET,
      );
      const expiredRes = await app.request(
        `https://aaravs-little-world.example/api/voice-pack/object/assets/voice/rhymes.mp3?exp=${expiredExp}&sig=${expiredSig}`,
        undefined,
        env,
      );
      expect(expiredRes.status).toBe(401);

      // Non-allowlisted key returns 404 even with a valid signature
      const futureExp = Math.floor(Date.now() / 1000) + 300;
      const privateKey = "family/private-photo.jpg";
      const privateSig = await signVoiceObjectKey(
        privateKey,
        futureExp,
        TEST_SIGNING_SECRET,
      );
      const unlistedRes = await app.request(
        `https://aaravs-little-world.example/api/voice-pack/object/${privateKey}?exp=${futureExp}&sig=${privateSig}`,
        undefined,
        env,
      );
      expect(unlistedRes.status).toBe(404);

      // HEAD returns metadata without body
      const headRes = await app.request(rhymesUrl, { method: "HEAD" }, env);
      expect(headRes.status).toBe(200);
      expect(headRes.headers.get("content-type")).toBe("audio/mpeg");
      expect(headRes.headers.get("accept-ranges")).toBe("bytes");
      expect(headRes.headers.get("content-length")).toBe(String(sampleRhymes.byteLength));
      expect(headRes.headers.get("cache-control")).toBe("private, max-age=300");

      // Full GET streams complete object
      const fullRes = await app.request(rhymesUrl, undefined, env);
      expect(fullRes.status).toBe(200);
      expect(fullRes.headers.get("accept-ranges")).toBe("bytes");
      expect(fullRes.headers.get("content-length")).toBe(String(sampleRhymes.byteLength));
      expect(new Uint8Array(await fullRes.arrayBuffer())).toEqual(sampleRhymes);

      // Range bytes=0-1023 returns 206 Partial Content with exact slice
      const partialRes = await app.request(
        rhymesUrl,
        { headers: { Range: "bytes=0-1023" } },
        env,
      );
      expect(partialRes.status).toBe(206);
      expect(partialRes.headers.get("content-range")).toBe(
        `bytes 0-1023/${sampleRhymes.byteLength}`,
      );
      expect(partialRes.headers.get("content-length")).toBe("1024");
      expect(partialRes.headers.get("content-type")).toBe("audio/mpeg");
      expect(new Uint8Array(await partialRes.arrayBuffer())).toEqual(
        sampleRhymes.slice(0, 1024),
      );

      // Open-ended range bytes=4080-
      const openEndRes = await app.request(
        rhymesUrl,
        { headers: { Range: "bytes=4080-" } },
        env,
      );
      expect(openEndRes.status).toBe(206);
      expect(openEndRes.headers.get("content-range")).toBe(
        `bytes 4080-4095/${sampleRhymes.byteLength}`,
      );
      expect(new Uint8Array(await openEndRes.arrayBuffer())).toEqual(
        sampleRhymes.slice(4080),
      );

      // Suffix range bytes=-16
      const suffixRes = await app.request(
        rhymesUrl,
        { headers: { Range: "bytes=-16" } },
        env,
      );
      expect(suffixRes.status).toBe(206);
      expect(suffixRes.headers.get("content-range")).toBe(
        `bytes 4080-4095/${sampleRhymes.byteLength}`,
      );
      expect(new Uint8Array(await suffixRes.arrayBuffer())).toEqual(
        sampleRhymes.slice(4080),
      );

      // Unsatisfiable range returns 416 with Content-Range: bytes */size
      const outOfRangeRes = await app.request(
        rhymesUrl,
        { headers: { Range: "bytes=999999-" } },
        env,
      );
      expect(outOfRangeRes.status).toBe(416);
      expect(outOfRangeRes.headers.get("content-range")).toBe(
        `bytes */${sampleRhymes.byteLength}`,
      );
    });
  });
});
