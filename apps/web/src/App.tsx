import {
  APP_NAME,
  TOP_10_PLACES,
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
  createDefaultPackLoader,
  fetchAndValidateVoiceManifest,
  readStoredDeviceToken,
} from "./content/fixturePack.ts";
import {
  getVoiceCacheStatus,
  isServiceWorkerControlled,
  readCachedVoicePathSet,
  resolveVoicePackWithCache,
  syncVoicePackCache,
} from "./content/voiceCache.ts";
import {
  learningEvents as defaultLearningEvents,
  type LocalEventBuffer,
} from "./events/eventBuffer.ts";
import type { PairCacheState } from "./pairing/PairScreen.tsx";
import {
  describePairingError,
  pairWithToken,
  parsePairHash,
  stripPairHashFromLocation,
  unpairDevice,
} from "./pairing/pairToken.ts";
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
const PairScreen = lazy(() => import("./pairing/PairScreen.tsx"));

const APP_VERSION =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.2.0";

type AppRoute =
  | { readonly kind: "home" }
  | { readonly kind: "pair" }
  | { readonly kind: "place"; readonly placeId: PlaceId };

function parseRouteFromPath(pathname: string): AppRoute {
  if (/^\/pair\/?$/.test(pathname)) {
    return { kind: "pair" };
  }
  const match = /^\/place\/([a-z-]+)\/?$/.exec(pathname);
  const id = match?.[1];
  if (id && isPlayablePlace(id)) {
    return { kind: "place", placeId: id };
  }
  return { kind: "home" };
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
  const [isPaired, setIsPaired] = useState<boolean>(() =>
    Boolean(readStoredDeviceToken()),
  );
  const [pairBusy, setPairBusy] = useState(false);
  const [pairError, setPairError] = useState<string | null>(null);
  const [pairCacheState, setPairCacheState] = useState<PairCacheState>({
    cached: 0,
    total: 0,
    syncing: false,
  });
  const [swStatus, setSwStatus] = useState<ServiceWorkerStatus>({
    registered: false,
    updateWaiting: false,
  });

  const sessionStartRef = useRef<number>(Date.now());
  const routeRef = useRef<AppRoute>(route);
  const syncAbortRef = useRef<AbortController | null>(null);
  const pendingPairHashRef = useRef<string | null>(null);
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
      if (cachedPaths.size === 0) {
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
      setPairCacheState((prev) => ({ ...prev, syncing: true }));

      void syncVoicePackCache(manifest, {
        signal: controller.signal,
        onProgress: ({ cached, total }) => {
          if (!controller.signal.aborted) {
            setPairCacheState({ cached, total, syncing: true });
          }
        },
      }).then((result) => {
        if (controller.signal.aborted) {
          return;
        }
        setPairCacheState({
          cached: result.cached,
          total: result.total,
          syncing: false,
        });
        void swapToCachedPackIfIdle(manifest);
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

  const handlePairToken = useCallback(
    async (candidateToken: string): Promise<boolean> => {
      setPairBusy(true);
      setPairError(null);
      const result = await pairWithToken(candidateToken);
      setPairBusy(false);

      if (!result.ok) {
        setPairError(describePairingError(result));
        return false;
      }

      setIsPaired(true);
      const cachedPaths = isServiceWorkerControlled()
        ? await readCachedVoicePathSet()
        : new Set<string>();
      const resolved = resolveVoicePackWithCache(
        result.manifest,
        cachedPaths,
        isServiceWorkerControlled(),
      );
      setPack(applyVoicePackManifest(LOCAL_FIXTURE_PACK, resolved));
      warmVoiceCache(result.manifest);
      return true;
    },
    [warmVoiceCache],
  );

  const handleUnpair = useCallback(async () => {
    syncAbortRef.current?.abort();
    syncAbortRef.current = null;
    pendingCachedManifestRef.current = null;
    audio.stopAll();
    setPairBusy(true);
    await unpairDevice();
    setPairBusy(false);
    setPairError(null);
    setIsPaired(false);
    setPairCacheState({ cached: 0, total: 0, syncing: false });
    setPack(LOCAL_FIXTURE_PACK);
  }, [audio]);

  const handleRefreshCache = useCallback(async () => {
    const token = readStoredDeviceToken();
    if (!token) {
      setIsPaired(false);
      return;
    }
    setPairBusy(true);
    setPairError(null);
    const result = await fetchAndValidateVoiceManifest(
      VOICE_PACK_MANIFEST_PATH,
      token,
    );
    setPairBusy(false);
    if (!result.ok) {
      if (result.reason === "unauthorized") {
        await handleUnpair();
      }
      setPairError(describePairingError(result));
      return;
    }
    warmVoiceCache(result.manifest);
  }, [handleUnpair, warmVoiceCache]);

  useEffect(() => {
    let active = true;

    // Custom packLoader injected by tests bypasses default pairing/cache wiring.
    if (packLoader) {
      void packLoader.loadPack().then((loaded) => {
        if (active) {
          setPack(loaded);
        }
      });
      return () => {
        active = false;
      };
    }

    const consumeHashIfPresent = (): string | null => {
      if (typeof window === "undefined") {
        return null;
      }
      const parsed = parsePairHash(window.location.hash);
      if (parsed.hasPairParam) {
        stripPairHashFromLocation();
        if (parsed.token) {
          pendingPairHashRef.current = parsed.token;
        }
      }
      const captured = pendingPairHashRef.current;
      pendingPairHashRef.current = null;
      return captured;
    };

    const loadInitial = async () => {
      const hashToken = consumeHashIfPresent();
      if (hashToken) {
        await handlePairToken(hashToken);
        return;
      }

      const defaultLoader = createDefaultPackLoader(fetch, undefined, {
        onManifestLoaded: (manifest) => {
          if (active) {
            warmVoiceCache(manifest);
          }
        },
      });
      const loaded = await defaultLoader.loadPack();
      if (!active) {
        return;
      }
      setPack(loaded);
      const tokenPresent = Boolean(readStoredDeviceToken());
      setIsPaired(tokenPresent);
      if (tokenPresent) {
        const status = await getVoiceCacheStatus();
        if (active) {
          setPairCacheState((prev) =>
            prev.syncing ? prev : { ...status, syncing: false },
          );
        }
      }
    };

    void loadInitial();

    const onHashChange = () => {
      const parsed = parsePairHash(window.location.hash);
      if (!parsed.hasPairParam) {
        return;
      }
      stripPairHashFromLocation();
      if (parsed.token) {
        void handlePairToken(parsed.token);
      }
    };

    window.addEventListener("hashchange", onHashChange);
    return () => {
      active = false;
      window.removeEventListener("hashchange", onHashChange);
      syncAbortRef.current?.abort();
    };
  }, [handlePairToken, packLoader, warmVoiceCache]);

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

  if (route.kind === "pair") {
    return (
      <Suspense fallback={<main className="pair-screen" aria-label="Device pairing" />}>
        <PairScreen
          paired={isPaired}
          busy={pairBusy}
          error={pairError}
          cacheState={pairCacheState}
          onPair={handlePairToken}
          onUnpair={handleUnpair}
          onRefreshCache={handleRefreshCache}
          onGoHome={navigateHome}
        />
      </Suspense>
    );
  }

  if (route.kind === "place" && route.placeId === "nursery-rhymes") {
    return (
      <Suspense fallback={<main className="rhymes" aria-label="Nursery Rhymes" />}>
        <NurseryRhymesPlace
          pack={pack.nurseryRhymes}
          audio={audio}
          events={events}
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

  return (
    <main
      className="world-shell"
      data-app-version={APP_VERSION}
      data-sw-registered={String(swStatus.registered)}
      data-sw-update-waiting={String(swStatus.updateWaiting)}
      aria-label={APP_NAME}
    >
      <header className="world-header">
        <h1 className="world-title">{APP_NAME}</h1>
      </header>

      <section className="world-stage">
        <PlaceDock
          places={TOP_10_PLACES}
          selectedPlaceId={selectedPlaceholderId}
          onSelectPlace={navigateToPlace}
        />
      </section>
    </main>
  );
}

export default App;
