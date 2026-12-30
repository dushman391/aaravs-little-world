import {
  VOICE_PACK_DEVICE_TOKEN_HEADER,
  VOICE_PACK_MANIFEST_PATH,
  type VoicePackManifest,
} from "@alw/shared";
import {
  clearStoredDeviceToken,
  fetchAndValidateVoiceManifest,
  writeStoredDeviceToken,
  type ManifestValidationResult,
} from "../content/fixturePack.ts";
import {
  clearVoicePackCache,
  saveManifestMeta,
  type StorageLike,
} from "../content/voiceCache.ts";

export interface ParsedPairHash {
  readonly hasPairParam: boolean;
  readonly token: string | null;
}

export function parsePairHash(hash: string): ParsedPairHash {
  if (!hash || hash === "#") {
    return { hasPairParam: false, token: null };
  }
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  const params = new URLSearchParams(raw);
  if (!params.has("pair")) {
    return { hasPairParam: false, token: null };
  }
  const token = params.get("pair")?.trim() ?? "";
  return {
    hasPairParam: true,
    token: token.length > 0 ? token : null,
  };
}

/**
 * Removes the `pair` hash parameter immediately via `history.replaceState` so
 * tokens never linger in the URL bar, browser history, or screenshots.
 */
export function stripPairHashFromLocation(
  loc: Pick<Location, "pathname" | "search" | "hash"> = window.location,
  hist: Pick<History, "replaceState" | "state"> = window.history,
): void {
  if (!loc.hash || loc.hash === "#") {
    return;
  }
  const raw = loc.hash.startsWith("#") ? loc.hash.slice(1) : loc.hash;
  const params = new URLSearchParams(raw);
  if (!params.has("pair")) {
    return;
  }
  params.delete("pair");
  const remaining = params.toString();
  const nextUrl = `${loc.pathname}${loc.search}${remaining ? `#${remaining}` : ""}`;
  hist.replaceState(hist.state, "", nextUrl);
}

export interface PairWithTokenOptions {
  readonly manifestUrl?: string | undefined;
  readonly fetchImpl?: typeof fetch | undefined;
  readonly storage?: StorageLike | null | undefined;
  readonly deviceTokenHeader?: string | undefined;
}

export type PairWithTokenResult =
  | { readonly ok: true; readonly manifest: VoicePackManifest }
  | Exclude<ManifestValidationResult, { readonly ok: true }>
  | {
      readonly ok: false;
      readonly status: null;
      readonly reason: "empty";
    };

/**
 * Validates the candidate device token against the manifest endpoint BEFORE
 * saving it to localStorage, keeping unpaired devices fail-closed.
 */
export async function pairWithToken(
  rawToken: string,
  options: PairWithTokenOptions = {},
): Promise<PairWithTokenResult> {
  const token = rawToken.trim();
  if (!token) {
    return { ok: false, status: null, reason: "empty" };
  }

  const result = await fetchAndValidateVoiceManifest(
    options.manifestUrl ?? VOICE_PACK_MANIFEST_PATH,
    token,
    options.fetchImpl ?? fetch,
    options.deviceTokenHeader ?? VOICE_PACK_DEVICE_TOKEN_HEADER,
  );
  if (!result.ok) {
    return result;
  }

  writeStoredDeviceToken(token, options.storage);
  saveManifestMeta(result.manifest, options.storage);
  return { ok: true, manifest: result.manifest };
}

export function describePairingError(
  result: Exclude<PairWithTokenResult, { readonly ok: true }>,
): string {
  switch (result.reason) {
    case "empty":
      return "Enter a device token.";
    case "unauthorized":
      return "Token was rejected by the server.";
    case "unavailable":
      return result.status
        ? `Voice service unavailable (HTTP ${result.status}).`
        : "Voice service unavailable.";
    case "invalid":
      return "Server returned an unexpected manifest response.";
    case "network":
      return "Could not reach the server. Check your connection and try again.";
  }
}

export async function unpairDevice(options?: {
  readonly storage?: StorageLike | null | undefined;
  readonly cacheStorage?: CacheStorage | null | undefined;
}): Promise<void> {
  clearStoredDeviceToken(options?.storage);
  await clearVoicePackCache({
    storage: options?.storage,
    cacheStorage: options?.cacheStorage,
  });
}
