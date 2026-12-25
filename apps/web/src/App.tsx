import { APP_NAME, TOP_10_PLACES, type PlaceId } from "@alw/shared";
import { useEffect, useState } from "react";
import { PlaceDock } from "./components/PlaceDock.tsx";
import {
  registerServiceWorker,
  type ServiceWorkerStatus,
} from "./pwa/registerServiceWorker.ts";
import "./App.css";

const APP_VERSION =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.1.0";

export function App() {
  const [selectedPlaceId, setSelectedPlaceId] = useState<PlaceId | null>(null);
  const [swStatus, setSwStatus] = useState<ServiceWorkerStatus>({
    registered: false,
    updateWaiting: false,
  });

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

  const handleSelectPlace = (placeId: PlaceId) => {
    setSelectedPlaceId((current) => (current === placeId ? null : placeId));
  };

  return (
    <main
      className="world-shell"
      data-app-version={APP_VERSION}
      data-sw-registered={String(swStatus.registered)}
      data-sw-update-waiting={String(swStatus.updateWaiting)}
      aria-label={APP_NAME}
    >
      <div className="world-sky" aria-hidden="true">
        <span className="world-sun" />
        <span className="world-cloud world-cloud--left" />
        <span className="world-cloud world-cloud--right" />
        <span className="world-hill world-hill--back" />
        <span className="world-hill world-hill--front" />
      </div>

      <header className="world-header">
        <h1 className="world-title">{APP_NAME}</h1>
      </header>

      <section className="world-stage">
        <PlaceDock
          places={TOP_10_PLACES}
          selectedPlaceId={selectedPlaceId}
          onSelectPlace={handleSelectPlace}
        />
      </section>
    </main>
  );
}

export default App;
