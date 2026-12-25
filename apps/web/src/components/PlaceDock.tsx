import { isPlayablePlace, type PlaceDefinition, type PlaceId } from "@alw/shared";
import { PlaceIcon } from "./PlaceIcon.tsx";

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
  return (
    <nav className="place-dock" aria-label="World places">
      {places.map((place) => {
        const playable = isPlayablePlace(place.id);
        const isSelected = place.id === selectedPlaceId;
        return (
          <button
            key={place.id}
            type="button"
            className={`place-tile${playable ? " place-tile--playable" : " place-tile--upcoming"}${isSelected ? " place-tile--selected" : ""}`}
            style={{
              backgroundColor: place.surfaceColor,
              borderColor:
                isSelected || playable
                  ? place.accentColor
                  : "rgba(255, 255, 255, 0.9)",
            }}
            aria-label={place.label}
            aria-pressed={playable ? undefined : isSelected}
            data-place-id={place.id}
            data-playable={String(playable)}
            onClick={() => onSelectPlace(place.id)}
          >
            <span className="place-tile__icon">
              <PlaceIcon placeId={place.id} accentColor={place.accentColor} />
            </span>
            <span className="place-tile__label">{place.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
