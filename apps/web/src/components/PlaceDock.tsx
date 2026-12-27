import { isPlayablePlace, type PlaceDefinition, type PlaceId } from "@alw/shared";
import { useEffect, useRef, useState } from "react";
import { PlaceIcon } from "./PlaceIcon.tsx";

type BiomeKind = "sky" | "meadow" | "pond";

const PLACE_BIOME: Record<PlaceId, BiomeKind> = {
  "nursery-rhymes": "sky",
  "spinning-globe": "meadow",
  "write-letters": "meadow",
  "sleepy-stars": "sky",
  "school-day": "meadow",
  "memory-match": "meadow",
  "picture-puzzle": "meadow",
  "go-fishing": "pond",
  "sink-or-float": "pond",
  "read-words": "meadow",
};

const LAUNCH_DELAY_MS = 190;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface PlaceDockProps {
  readonly places: readonly PlaceDefinition[];
  readonly selectedPlaceId: PlaceId | null;
  readonly onSelectPlace: (placeId: PlaceId) => void;
}

export function PlaceDock({
  places,
  selectedPlaceId,
  onSelectPlace,
}: PlaceDockProps) {
  const [launchingPlaceId, setLaunchingPlaceId] = useState<PlaceId | null>(null);
  const [poppedPlaceId, setPoppedPlaceId] = useState<PlaceId | null>(null);
  const launchTimerRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
      }
      if (popTimerRef.current !== null) {
        window.clearTimeout(popTimerRef.current);
      }
    };
  }, []);

  const handlePlaceClick = (placeId: PlaceId) => {
    const playable = isPlayablePlace(placeId);

    if (!playable) {
      if (!prefersReducedMotion()) {
        setPoppedPlaceId(placeId);
        if (popTimerRef.current !== null) {
          window.clearTimeout(popTimerRef.current);
        }
        popTimerRef.current = window.setTimeout(() => {
          setPoppedPlaceId((cur) => (cur === placeId ? null : cur));
        }, 360);
      }
      onSelectPlace(placeId);
      return;
    }

    if (launchingPlaceId !== null) {
      return;
    }

    if (prefersReducedMotion()) {
      onSelectPlace(placeId);
      return;
    }

    setLaunchingPlaceId(placeId);
    launchTimerRef.current = window.setTimeout(() => {
      launchTimerRef.current = null;
      setLaunchingPlaceId(null);
      onSelectPlace(placeId);
    }, LAUNCH_DELAY_MS);
  };

  return (
    <nav className="place-dock" aria-label="World places">
      {places.map((place, index) => {
        const playable = isPlayablePlace(place.id);
        const isSelected = place.id === selectedPlaceId;
        const isPopping =
          place.id === launchingPlaceId || place.id === poppedPlaceId;
        const biome = PLACE_BIOME[place.id];

        return (
          <button
            key={place.id}
            type="button"
            className={[
              "place-tile",
              `place-tile--${place.id}`,
              `place-tile--biome-${biome}`,
              playable ? "place-tile--playable" : "place-tile--upcoming",
              isSelected ? "place-tile--selected" : "",
              isPopping ? "place-tile--popping" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            style={{
              "--place-accent": place.accentColor,
              "--place-surface": place.surfaceColor,
              "--idle-delay": `${-(index * 0.65).toFixed(2)}s`,
              "--idle-dur": `${(4.2 + (index % 4) * 0.55).toFixed(2)}s`,
            } as React.CSSProperties}
            aria-label={place.label}
            aria-pressed={playable ? undefined : isSelected}
            data-place-id={place.id}
            data-playable={String(playable)}
            onClick={() => handlePlaceClick(place.id)}
          >
            <span className="place-tile__shadow" aria-hidden="true" />
            <span className="place-tile__pedestal" aria-hidden="true" />
            <span className="place-tile__object">
              <span className="place-tile__icon">
                <PlaceIcon placeId={place.id} accentColor={place.accentColor} />
              </span>
            </span>
            <span className="place-tile__sparkles" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="place-tile__label">{place.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
