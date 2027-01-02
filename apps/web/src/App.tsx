import {
  ALL_PLACES,
  APP_NAME,
  VOICE_PACK_MANIFEST_PATH,
  isPlayablePlace,
  type ContentPack,
  type ContentPackLoader,
  type PlaceId,
  type VoicePackManifest,
} from "@alw/shared";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import type { AudioSequencer } from "./audio/AudioSequencer.ts";
import { audioSequencer as defaultAudioSequencer } from "./audio/browserAudioDriver.ts";
import { PlaceDock } from "./components/PlaceDock.tsx";
import {
  LOCAL_FIXTURE_PACK,
  applyVoicePackManifest,
  loadVoicePackStatus,
} from "./content/fixturePack.ts";
import {
  isServiceWorkerControlled,
  readCachedVoicePathSet,
  resolveVoicePackWithCache,
  syncVoicePackCache,
} from "./content/voiceCache.ts";
import {
  learningEvents as defaultLearningEvents,
  type LocalEventBuffer,
} from "./events/eventBuffer.ts";
import { GoFishingPlace } from "./places/GoFishingPlace.tsx";
import {
  registerServiceWorker,
  type ServiceWorkerStatus,
} from "./pwa/registerServiceWorker.ts";
import "./App.css";
import "./places/places.css";

const NurseryRhymesPlace = lazy(
  () => import("./places/NurseryRhymesPlace.tsx"),
);
const SleepyStarsPlace = lazy(() =>
  import("./places/SleepyStarsPlace.tsx").then((m) => ({
    default: m.SleepyStarsPlace,
  })),
);
const MemoryMatchPlace = lazy(() =>
  import("./places/MemoryMatchPlace.tsx").then((m) => ({
    default: m.MemoryMatchPlace,
  })),
);
const LinesPatternsPlace = lazy(() =>
  import("./places/LinesPatternsPlace.tsx").then((m) => ({
    default: m.LinesPatternsPlace,
  })),
);
const WriteLettersPlace = lazy(() =>
  import("./places/WriteLettersPlace.tsx").then((m) => ({
    default: m.WriteLettersPlace,
  })),
);
const ReadWordsPlace = lazy(() =>
  import("./places/ReadWordsPlace.tsx").then((m) => ({
    default: m.ReadWordsPlace,
  })),
);

const APP_VERSION =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.2.0";

export type VoiceLoadStatus = "loading" | "ready" | "error";

type AppRoute =
  | { readonly kind: "home" }
  | { readonly kind: "place"; readonly placeId: PlaceId };

function parseRouteFromPath(pathname: string): AppRoute {
  const match = /^\/place\/([a-z-]+)\/?$/.exec(pathname);
  const id = match?.[1];
  if (id && isPlayablePlace(id)) {
    return { kind: "place", placeId: id };
  }
  return { kind: "home" };
}

/**
 * Interim public-voice decision (#24): legacy `/pair` and `/#pair=...` links
 * are retired as no-ops so they never block audio or leave stale fragments in
 * the URL bar. Proper parent auth returns in P2.
 */
function stripLegacyPairUrl(): void {
  if (typeof window === "undefined") {
    return;
  }
  const { pathname, search, hash } = window.location;
  let nextPath = pathname;
  let changed = false;

  if (/^\/pair\/?$/.test(pathname)) {
    nextPath = "/";
    changed = true;
  }

  let nextHash = hash;
  if (hash && hash !== "#") {
    const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
    if (params.has("pair")) {
      params.delete("pair");
      const remaining = params.toString();
      nextHash = remaining ? `#${remaining}` : "";
      changed = true;
    }
  }

  if (changed) {
    window.history.replaceState(
      window.history.state,
      "",
      `${nextPath}${search}${nextHash}`,
    );
  }
}

export interface AppProps {
  readonly audio?: AudioSequencer;
  readonly events?: LocalEventBuffer;
  readonly packLoader?: ContentPackLoader;
}

export function App({
  audio = defaultAudioSequencer,
  events = defaultLearningEvents,
  packLoader,
}: AppProps = {}) {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== "undefined"
      ? parseRouteFromPath(window.location.pathname)
      : { kind: "home" },
  );
  const [selectedPlaceholderId, setSelectedPlaceholderId] =
    useState<PlaceId | null>(null);
  const [pack, setPack] = useState<ContentPack>(LOCAL_FIXTURE_PACK);
  const [voiceStatus, setVoiceStatus] = useState<VoiceLoadStatus>("loading");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [swStatus, setSwStatus] = useState<ServiceWorkerStatus>({
    registered: false,
    updateWaiting: false,
  });

  const sessionStartRef = useRef<number>(Date.now());
  const routeRef = useRef<AppRoute>(route);
  const syncAbortRef = useRef<AbortController | null>(null);
  const loadRequestIdRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);
  const pendingCachedManifestRef = useRef<VoicePackManifest | null>(null);
  routeRef.current = route;

  const swapToCachedPackIfIdle = useCallback(
    async (manifest: VoicePackManifest) => {
      if (!isServiceWorkerControlled()) {
        return;
      }
      if (routeRef.current.kind === "place") {
        pendingCachedManifestRef.current = manifest;
        return;
      }
      const cachedPaths = await readCachedVoicePathSet();
      if (cachedPaths.size === 0 || !mountedRef.current) {
        return;
      }
      const resolved = resolveVoicePackWithCache(manifest, cachedPaths, true);
      pendingCachedManifestRef.current = null;
      setPack(applyVoicePackManifest(LOCAL_FIXTURE_PACK, resolved));
    },
    [],
  );

  const warmVoiceCache = useCallback(
    (manifest: VoicePackManifest) => {
      syncAbortRef.current?.abort();
      const controller = new AbortController();
      syncAbortRef.current = controller;

      void syncVoicePackCache(manifest, {
        signal: controller.signal,
      }).then(() => {
        if (!controller.signal.aborted && mountedRef.current) {
          void swapToCachedPackIfIdle(manifest);
        }
      });
    },
    [swapToCachedPackIfIdle],
  );

  const applyPendingCachedPack = useCallback(() => {
    const pending = pendingCachedManifestRef.current;
    if (pending && routeRef.current.kind !== "place") {
      void swapToCachedPackIfIdle(pending);
    }
  }, [swapToCachedPackIfIdle]);

  const loadVoicePack = useCallback(async () => {
    const reqId = loadRequestIdRef.current + 1;
    loadRequestIdRef.current = reqId;
    setVoiceStatus("loading");
    setVoiceError(null);

    if (packLoader) {
      try {
        const loaded = await packLoader.loadPack();
        if (mountedRef.current && loadRequestIdRef.current === reqId) {
          setPack(loaded);
          setVoiceStatus("ready");
        }
      } catch {
        if (mountedRef.current && loadRequestIdRef.current === reqId) {
          setVoiceStatus("error");
          setVoiceError("Voice audio could not be loaded. Try again.");
        }
      }
      return;
    }

    const result = await loadVoicePackStatus(VOICE_PACK_MANIFEST_PATH, fetch, {
      enableOfflineCache: true,
      onManifestLoaded: (manifest) => {
        if (mountedRef.current && loadRequestIdRef.current === reqId) {
          warmVoiceCache(manifest);
        }
      },
    });

    if (!mountedRef.current || loadRequestIdRef.current !== reqId) {
      return;
    }

    if (result.ok) {
      setPack(result.pack);
      setVoiceStatus("ready");
      setVoiceError(null);
    } else {
      setPack(LOCAL_FIXTURE_PACK);
      setVoiceStatus("error");
      setVoiceError(result.error);
    }
  }, [packLoader, warmVoiceCache]);

  const handleRetryVoice = useCallback(() => {
    void loadVoicePack();
  }, [loadVoicePack]);

  useEffect(() => {
    mountedRef.current = true;
    stripLegacyPairUrl();
    void loadVoicePack();

    const onHashChange = () => {
      stripLegacyPairUrl();
    };
    window.addEventListener("hashchange", onHashChange);

    return () => {
      mountedRef.current = false;
      window.removeEventListener("hashchange", onHashChange);
      syncAbortRef.current?.abort();
    };
  }, [loadVoicePack]);

  useEffect(() => {
    const startTs = Date.now();
    sessionStartRef.current = startTs;
    events.record({ type: "session_start", ts: startTs });

    const onPageHide = () => {
      audio.stopAll();
      events.record({
        type: "session_end",
        durationMs: Math.max(0, Date.now() - sessionStartRef.current),
      });
    };

    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [audio, events]);

  useEffect(() => {
    let active = true;
    let dispose: (() => void) | undefined;

    void registerServiceWorker({
      onStatusChange: (status) => {
        if (active) {
          setSwStatus(status);
        }
      },
    }).then((handle) => {
      if (!active) {
        handle?.dispose();
        return;
      }
      dispose = handle?.dispose;
    });

    return () => {
      active = false;
      dispose?.();
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      audio.stopAll();
      const next = parseRouteFromPath(window.location.pathname);
      routeRef.current = next;
      setRoute(next);
      if (next.kind !== "place") {
        applyPendingCachedPack();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [applyPendingCachedPack, audio]);

  const navigateToPlace = useCallback(
    (placeId: PlaceId) => {
      if (!isPlayablePlace(placeId)) {
        setSelectedPlaceholderId((current) =>
          current === placeId ? null : placeId,
        );
        return;
      }

      audio.stopAll();
      setSelectedPlaceholderId(null);
      const next: AppRoute = { kind: "place", placeId };
      routeRef.current = next;
      setRoute(next);
      const nextUrl = `/place/${placeId}`;
      if (window.location.pathname !== nextUrl) {
        window.history.pushState({ placeId }, "", nextUrl);
      }
    },
    [audio],
  );

  const navigateHome = useCallback(() => {
    audio.stopAll();
    const next: AppRoute = { kind: "home" };
    routeRef.current = next;
    setRoute(next);
    if (window.location.pathname !== "/") {
      window.history.pushState({ placeId: null }, "", "/");
    }
    applyPendingCachedPack();
  }, [applyPendingCachedPack, audio]);

  if (route.kind === "place" && route.placeId === "nursery-rhymes") {
    return (
      <Suspense fallback={<main className="rhymes" aria-label="Nursery Rhymes" />}>
        <NurseryRhymesPlace
          pack={pack.nurseryRhymes}
          audio={audio}
          events={events}
          voiceStatus={voiceStatus}
          voiceError={voiceError}
          onRetryVoice={handleRetryVoice}
          onGoHome={navigateHome}
        />
      </Suspense>
    );
  }

  if (route.kind === "place" && route.placeId === "sleepy-stars") {
    return (
      <Suspense fallback={<main className="scene sleepy" aria-label="Sleepy Stars" />}>
        <SleepyStarsPlace
          pack={pack.sleepyStars}
          audio={audio}
          events={events}
          onGoHome={navigateHome}
        />
      </Suspense>
    );
  }

  if (route.kind === "place" && route.placeId === "go-fishing") {
    return (
      <GoFishingPlace
        pack={pack.goFishing}
        audio={audio}
        events={events}
        onGoHome={navigateHome}
      />
    );
  }

  if (route.kind === "place" && route.placeId === "memory-match") {
    return (
      <Suspense fallback={<main className="scene memory-scene" aria-label="Memory Match" />}>
        <MemoryMatchPlace
          pack={pack.memoryMatch}
          audio={audio}
          events={events}
          onGoHome={navigateHome}
        />
      </Suspense>
    );
  }

  if (route.kind === "place" && route.placeId === "lines-patterns") {
    return (
      <Suspense fallback={<main className="scene lines-scene" aria-label="Lines & Patterns" />}>
        <LinesPatternsPlace
          pack={pack.linesPatterns}
          audio={audio}
          events={events}
          voiceStatus={voiceStatus}
          voiceError={voiceError}
          onRetryVoice={handleRetryVoice}
          onGoHome={navigateHome}
        />
      </Suspense>
    );
  }

  if (route.kind === "place" && route.placeId === "write-letters") {
    return (
      <Suspense fallback={<main className="scene write-scene" aria-label="Write Letters" />}>
        <WriteLettersPlace
          pack={pack.writeLetters}
          animalsSprite={pack.voicePack?.animalsSprite}
          audio={audio}
          events={events}
          voiceStatus={voiceStatus}
          voiceError={voiceError}
          onRetryVoice={handleRetryVoice}
          onGoHome={navigateHome}
        />
      </Suspense>
    );
  }

  if (route.kind === "place" && route.placeId === "read-words") {
    return (
      <Suspense fallback={<main className="scene read-scene" aria-label="Read Words" />}>
        <ReadWordsPlace
          pack={pack.readWords}
          audio={audio}
          events={events}
          voiceStatus={voiceStatus}
          voiceError={voiceError}
          onRetryVoice={handleRetryVoice}
          onGoHome={navigateHome}
        />
      </Suspense>
    );
  }

  return (
    <main
      className="world-shell"
      data-app-version={APP_VERSION}
      data-sw-registered={String(swStatus.registered)}
      data-sw-update-waiting={String(swStatus.updateWaiting)}
      data-voice-status={voiceStatus}
      aria-label={APP_NAME}
    >
      <header className="world-header">
        <h1 className="world-title">{APP_NAME}</h1>
      </header>

      <section className="world-stage">
        <PlaceDock
          places={ALL_PLACES}
          selectedPlaceId={selectedPlaceholderId}
          onSelectPlace={navigateToPlace}
        />
      </section>

      {voiceStatus === "error" && (
        <div
          className="voice-retry-pill"
          role="alert"
          data-testid="home-voice-retry-banner"
        >
          <span>{voiceError ?? "Voice couldn't load."}</span>
          <button
            type="button"
            className="voice-retry-pill__btn"
            data-testid="home-voice-retry-button"
            onClick={handleRetryVoice}
          >
            Retry
          </button>
        </div>
      )}
    </main>
  );
}

export default App;
