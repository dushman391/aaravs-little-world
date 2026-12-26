import {
  VOICE_PACK_ALLOWED_OBJECT_KEYS,
  VOICE_PACK_DEVICE_TOKEN_HEADER,
  VOICE_PACK_KV_KEYS,
  VOICE_PACK_MANIFEST_PATH,
  VOICE_PACK_OBJECT_KEYS,
  VOICE_PACK_OBJECT_PATH_PREFIX,
  VOICE_PACK_P1_CLIP_KEYS,
  validateAudioSpriteSegmentMap,
  type AudioSpriteSegment,
  type VoicePackManifest,
} from "@alw/shared";
import type { Hono } from "hono";

const SIGNED_URL_TTL_SECONDS = 3600;
const MAX_SIGNED_URL_TTL_SECONDS = 86_400;
const AUDIO_CACHE_CONTROL = "private, max-age=300";

const ALLOWED_KEY_SET = new Set<string>(VOICE_PACK_ALLOWED_OBJECT_KEYS);
const HEX_SHA256_REGEX = /^[0-9a-f]{64}$/;
const DIGITS_REGEX = /^\d+$/;

const encoder = new TextEncoder();

function bytesToHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!HEX_SHA256_REGEX.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function isSafeRelativeObjectKey(key: string): boolean {
  return (
    key.length > 0 &&
    !key.startsWith("/") &&
    !key.includes("..") &&
    !key.includes("\\") &&
    !key.includes("\0")
  );
}

function encodeObjectKeyPath(objectKey: string): string {
  return objectKey
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/** Constant-time string comparison by hashing both values to fixed SHA-256 digests first. */
async function timingSafeStringEqual(
  provided: string,
  expected: string,
): Promise<boolean> {
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const subtleWithTiming = crypto.subtle as SubtleCrypto & {
    timingSafeEqual?: (a: ArrayBuffer, b: ArrayBuffer) => boolean;
  };
  if (typeof subtleWithTiming.timingSafeEqual === "function") {
    return subtleWithTiming.timingSafeEqual(providedHash, expectedHash);
  }
  // Node.js Vitest fallback (crypto.subtle.timingSafeEqual is Workers-only)
  const a = new Uint8Array(providedHash);
  const b = new Uint8Array(expectedHash);
  let diff = a.byteLength ^ b.byteLength;
  for (let i = 0; i < a.byteLength; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

export async function signVoiceObjectKey(
  objectKey: string,
  expSec: number,
  signingSecret: string,
): Promise<string> {
  const key = await importHmacKey(signingSecret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${objectKey}:${expSec}`),
  );
  return bytesToHex(signature);
}

async function verifyVoiceObjectSignature(
  objectKey: string,
  expSec: number,
  signatureHex: string,
  signingSecret: string,
): Promise<boolean> {
  const sigBytes = hexToBytes(signatureHex);
  if (!sigBytes) {
    return false;
  }
  const key = await importHmacKey(signingSecret);
  return crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes,
    encoder.encode(`${objectKey}:${expSec}`),
  );
}

async function buildSignedObjectUrl(
  origin: string,
  objectKey: string,
  expSec: number,
  signingSecret: string,
): Promise<string> {
  const sig = await signVoiceObjectKey(objectKey, expSec, signingSecret);
  const url = new URL(
    `${VOICE_PACK_OBJECT_PATH_PREFIX}${encodeObjectKeyPath(objectKey)}`,
    origin,
  );
  url.searchParams.set("exp", String(expSec));
  url.searchParams.set("sig", sig);
  return url.toString();
}

function getMissingBindings(env: Env): boolean {
  return !env.CONFIG_KV || !env.CONTENT_BUCKET;
}

function extractObjectKey(pathname: string): string | null {
  if (!pathname.startsWith(VOICE_PACK_OBJECT_PATH_PREFIX)) {
    return null;
  }
  const rawSuffix = pathname.slice(VOICE_PACK_OBJECT_PATH_PREFIX.length);
  if (!rawSuffix) {
    return null;
  }
  try {
    const decoded = rawSuffix
      .split("/")
      .map((segment) => decodeURIComponent(segment))
      .join("/");
    return isSafeRelativeObjectKey(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

export function registerVoicePackRoutes(app: Hono<{ Bindings: Env }>): void {
  app.get(VOICE_PACK_MANIFEST_PATH, async (c) => {
    c.header("Cache-Control", "no-store");

    // Fail closed before inspecting bindings so unauthorized callers are always
    // rejected in both isolated PR previews and production.
    const providedToken = c.req.header(VOICE_PACK_DEVICE_TOKEN_HEADER)?.trim();
    if (!providedToken) {
      console.log(
        JSON.stringify({
          event: "voice_manifest_denied",
          reason: "missing_token",
        }),
      );
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (getMissingBindings(c.env)) {
      console.log(
        JSON.stringify({
          event: "voice_manifest_unavailable",
          reason: "missing_bindings",
        }),
      );
      return c.json({ error: "Service Unavailable" }, 503);
    }

    const [expectedToken, signingSecret, rawAnimalClips] = await Promise.all([
      c.env.CONFIG_KV.get(VOICE_PACK_KV_KEYS.deviceToken),
      c.env.CONFIG_KV.get(VOICE_PACK_KV_KEYS.signingSecret),
      c.env.CONFIG_KV.get(VOICE_PACK_KV_KEYS.animalClips, "json"),
    ]);

    if (!expectedToken || !signingSecret) {
      console.error(
        JSON.stringify({
          event: "voice_manifest_unavailable",
          reason: "missing_kv_config",
          hasDeviceToken: Boolean(expectedToken),
          hasSigningSecret: Boolean(signingSecret),
        }),
      );
      return c.json({ error: "Service Unavailable" }, 503);
    }

    const validToken = await timingSafeStringEqual(providedToken, expectedToken);
    if (!validToken) {
      console.log(
        JSON.stringify({
          event: "voice_manifest_denied",
          reason: "invalid_token",
        }),
      );
      return c.json({ error: "Unauthorized" }, 401);
    }

    const origin = new URL(c.req.url).origin;
    const expSec = Math.floor(Date.now() / 1000) + SIGNED_URL_TTL_SECONDS;
    const p1Entries = Object.entries(VOICE_PACK_P1_CLIP_KEYS);

    const [rhymesUrl, animalsUrl, signedP1Entries] = await Promise.all([
      buildSignedObjectUrl(
        origin,
        VOICE_PACK_OBJECT_KEYS.rhymesSprite,
        expSec,
        signingSecret,
      ),
      buildSignedObjectUrl(
        origin,
        VOICE_PACK_OBJECT_KEYS.animalsSprite,
        expSec,
        signingSecret,
      ),
      Promise.all(
        p1Entries.map(
          async ([clipId, objectKey]) =>
            [
              clipId,
              await buildSignedObjectUrl(origin, objectKey, expSec, signingSecret),
            ] as const,
        ),
      ),
    ]);

    const animalClips: Readonly<Record<string, AudioSpriteSegment>> | undefined =
      validateAudioSpriteSegmentMap(rawAnimalClips) ? rawAnimalClips : undefined;

    const manifest: VoicePackManifest = {
      rhymesSprite: {
        objectKey: VOICE_PACK_OBJECT_KEYS.rhymesSprite,
        url: rhymesUrl,
      },
      animalsSprite: {
        objectKey: VOICE_PACK_OBJECT_KEYS.animalsSprite,
        url: animalsUrl,
        ...(animalClips ? { clips: animalClips } : {}),
      },
      p1ClipsPrefix: VOICE_PACK_OBJECT_KEYS.p1ClipsPrefix,
      p1ClipKeys: VOICE_PACK_P1_CLIP_KEYS,
      p1ClipUrls: Object.fromEntries(signedP1Entries),
    };

    console.log(
      JSON.stringify({
        event: "voice_manifest_issued",
        objectCount: 2 + signedP1Entries.length,
        hasAnimalClips: Boolean(animalClips),
        expiresAt: expSec,
      }),
    );

    return c.json(manifest, 200);
  });

  app.on(["GET", "HEAD"], `${VOICE_PACK_OBJECT_PATH_PREFIX}*`, async (c) => {
    const reqUrl = new URL(c.req.url);
    const objectKey = extractObjectKey(reqUrl.pathname);
    const expParam = reqUrl.searchParams.get("exp");
    const sigParam = reqUrl.searchParams.get("sig");

    // Reject missing/malformed signatures before checking bindings or allowlist
    // so callers cannot enumerate valid R2 keys.
    if (
      !objectKey ||
      !expParam ||
      !sigParam ||
      !DIGITS_REGEX.test(expParam) ||
      !HEX_SHA256_REGEX.test(sigParam)
    ) {
      c.header("Cache-Control", "no-store");
      console.log(
        JSON.stringify({
          event: "voice_object_denied",
          reason: "invalid_signature_params",
        }),
      );
      return c.json({ error: "Unauthorized" }, 401);
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const expSec = Number.parseInt(expParam, 10);
    if (
      !Number.isSafeInteger(expSec) ||
      expSec < nowSec ||
      expSec > nowSec + MAX_SIGNED_URL_TTL_SECONDS
    ) {
      c.header("Cache-Control", "no-store");
      console.log(
        JSON.stringify({
          event: "voice_object_denied",
          reason: "expired_or_invalid_exp",
        }),
      );
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (getMissingBindings(c.env)) {
      c.header("Cache-Control", "no-store");
      return c.json({ error: "Service Unavailable" }, 503);
    }

    const signingSecret = await c.env.CONFIG_KV.get(VOICE_PACK_KV_KEYS.signingSecret);
    if (!signingSecret) {
      c.header("Cache-Control", "no-store");
      console.error(
        JSON.stringify({
          event: "voice_object_unavailable",
          reason: "missing_signing_secret",
        }),
      );
      return c.json({ error: "Service Unavailable" }, 503);
    }

    const verified = await verifyVoiceObjectSignature(
      objectKey,
      expSec,
      sigParam,
      signingSecret,
    );
    if (!verified) {
      c.header("Cache-Control", "no-store");
      console.log(
        JSON.stringify({
          event: "voice_object_denied",
          reason: "signature_mismatch",
        }),
      );
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (!ALLOWED_KEY_SET.has(objectKey)) {
      c.header("Cache-Control", "no-store");
      console.log(
        JSON.stringify({
          event: "voice_object_not_found",
          reason: "key_not_allowlisted",
        }),
      );
      return c.json({ error: "Not Found" }, 404);
    }

    if (c.req.method === "HEAD") {
      const head = await c.env.CONTENT_BUCKET.head(objectKey);
      if (!head) {
        c.header("Cache-Control", "no-store");
        return c.json({ error: "Not Found" }, 404);
      }
      const headers = new Headers();
      head.writeHttpMetadata(headers);
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "audio/mpeg");
      }
      headers.set("ETag", head.httpEtag);
      headers.set("Accept-Ranges", "bytes");
      headers.set("Content-Length", String(head.size));
      headers.set("Cache-Control", AUDIO_CACHE_CONTROL);
      return new Response(null, { status: 200, headers });
    }

    let object: R2ObjectBody | null;
    try {
      object = c.req.raw.headers.has("If-Range")
        ? await c.env.CONTENT_BUCKET.get(objectKey)
        : await c.env.CONTENT_BUCKET.get(objectKey, { range: c.req.raw.headers });
    } catch (error) {
      if (error instanceof Error && error.message.endsWith("(10039)")) {
        const head = await c.env.CONTENT_BUCKET.head(objectKey);
        if (!head) {
          c.header("Cache-Control", "no-store");
          return c.json({ error: "Not Found" }, 404);
        }
        return new Response("Range Not Satisfiable", {
          status: 416,
          headers: {
            "Content-Range": `bytes */${head.size}`,
            "Cache-Control": "no-store",
          },
        });
      }
      throw error;
    }

    if (!object) {
      c.header("Cache-Control", "no-store");
      return c.json({ error: "Not Found" }, 404);
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "audio/mpeg");
    }
    headers.set("ETag", object.httpEtag);
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", AUDIO_CACHE_CONTROL);

    const range = object.range;
    if (
      range &&
      "offset" in range &&
      typeof range.offset === "number" &&
      typeof range.length === "number" &&
      range.length > 0 &&
      range.length < object.size
    ) {
      const end = range.offset + range.length - 1;
      headers.set("Content-Range", `bytes ${range.offset}-${end}/${object.size}`);
      headers.set("Content-Length", String(range.length));
      return new Response(object.body, { status: 206, headers });
    }

    headers.set("Content-Length", String(object.size));
    return new Response(object.body, { status: 200, headers });
  });
}
