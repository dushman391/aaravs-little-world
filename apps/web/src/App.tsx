import {
  APP_NAME,
  TOP_10_PLACES,
  isPlayablePlace,
  type ContentPack,
  type ContentPackLoader,
  type PlaceId,
} from "@alw/shared";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import type { AudioSequencer } from "./audio/AudioSequencer.ts";
import { audioSequencer as defaultAudioSequencer } from "./audio/browserAudioDriver.ts";
import { PlaceDock } from "./components/PlaceDock.tsx";
import { WorldBackdrop } from "./components/WorldBackdrop.tsx";
import {
  LOCAL_FIXTURE_PACK,
  createDefaultPackLoader,
} from "./content/fixturePack.ts";
import {
  learningEvents as defaultLearningEvents,
  type LocalEventBuffer,
} from "./events/eventBuffer.ts";
import { GoFishingPlace } from "./places/GoFishingPlace.tsx";
import { MemoryMatchPlace } from "./places/MemoryMatchPlace.tsx";
import { SleepyStarsPlace } from "./places/SleepyStarsPlace.tsx";
import {
  registerServiceWorker,
  type ServiceWorkerStatus,
} from "./pwa/registerServiceWorker.ts";
import "./App.css";
import "./places/places.css";

const NurseryRhymesPlace = lazy(
  () => import("./places/NurseryRhymesPlace.tsx"),
);

const APP_VERSION =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.2.0";

function parsePlaceFromPath(pathname: string): PlaceId | null {
  const match = /^\/place\/([a-z-]+)\/?$/.exec(pathname);
  const id = match?.[1];
  if (id && isPlayablePlace(id)) {
    return id;
  }
  return null;
}

export interface AppProps {
  readonly audio?: AudioSequencer;
  readonly events?: LocalEventBuffer;
  readonly packLoader?: ContentPackLoader;
}

const defaultPackLoader = createDefaultPackLoader();

export function App({
  audio = defaultAudioSequencer,
  events = defaultLearningEvents,
  packLoader = defaultPackLoader,
}: AppProps = {}) {
  const [activePlaceId, setActivePlaceId] = useState<PlaceId | null>(() =>
    typeof window !== "undefined"
      ? parsePlaceFromPath(window.location.pathname)
      : null,
  );
  const [selectedPlaceholderId, setSelectedPlaceholderId] =
    useState<PlaceId | null>(null);
  const [pack, setPack] = useState<ContentPack>(LOCAL_FIXTURE_PACK);
  const [swStatus, setSwStatus] = useState<ServiceWorkerStatus>({
    registered: false,
    updateWaiting: false,
  });

  const sessionStartRef = useRef<number>(Date.now());
  const shellRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    void packLoader.loadPack().then((loaded) => {
      if (active) {
        setPack(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, [packLoader]);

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
      setActivePlaceId(parsePlaceFromPath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [audio]);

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
      setActivePlaceId(placeId);
      const nextUrl = `/place/${placeId}`;
      if (window.location.pathname !== nextUrl) {
        window.history.pushState({ placeId }, "", nextUrl);
      }
    },
    [audio],
  );

  const navigateHome = useCallback(() => {
    audio.stopAll();
    setActivePlaceId(null);
    if (window.location.pathname !== "/") {
      window.history.pushState({ placeId: null }, "", "/");
    }
  }, [audio]);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const el = shellRef.current;
      if (!el || event.pointerType !== "mouse") return;
      if (
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const py = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      el.style.setProperty("--px", Math.max(-1, Math.min(1, px)).toFixed(3));
      el.style.setProperty("--py", Math.max(-1, Math.min(1, py)).toFixed(3));
    },
    [],
  );

  const handlePointerLeave = useCallback(() => {
    const el = shellRef.current;
    if (!el) return;
    el.style.setProperty("--px", "0");
    el.style.setProperty("--py", "0");
  }, []);

  if (activePlaceId === "nursery-rhymes") {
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

  if (activePlaceId === "sleepy-stars") {
    return (
      <SleepyStarsPlace
        pack={pack.sleepyStars}
        audio={audio}
        events={events}
        onGoHome={navigateHome}
      />
    );
  }

  if (activePlaceId === "go-fishing") {
    return (
      <GoFishingPlace
        pack={pack.goFishing}
        audio={audio}
        events={events}
        onGoHome={navigateHome}
      />
    );
  }

  if (activePlaceId === "memory-match") {
    return (
      <MemoryMatchPlace
        pack={pack.memoryMatch}
        audio={audio}
        events={events}
        onGoHome={navigateHome}
      />
    );
  }

  return (
    <main
      ref={shellRef}
      className="world-shell"
      data-app-version={APP_VERSION}
      data-sw-registered={String(swStatus.registered)}
      data-sw-update-waiting={String(swStatus.updateWaiting)}
      aria-label={APP_NAME}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <WorldBackdrop />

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
