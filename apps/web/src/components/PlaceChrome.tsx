import type { ReactNode } from "react";

interface PlaceChromeProps {
  readonly title: string;
  readonly dark?: boolean;
  readonly onGoHome: () => void;
  readonly rightControls?: ReactNode;
}

export function PlaceChrome({
  title,
  dark = false,
  onGoHome,
  rightControls,
}: PlaceChromeProps) {
  return (
    <header className={`place-chrome${dark ? " place-chrome--dark" : ""}`}>
      <button
        type="button"
        className="home-button"
        aria-label="Home"
        data-testid="place-home-button"
        onClick={onGoHome}
      >
        <svg viewBox="0 0 32 32" className="home-button__icon" aria-hidden="true">
          <path
            d="M5 15.5L16 6l11 9.5v10a2 2 0 0 1-2 2h-6v-7h-6v7H7a2 2 0 0 1-2-2v-10z"
            fill="currentColor"
          />
        </svg>
        <span className="home-button__label">Home</span>
      </button>

      <h1 className="place-chrome__title">{title}</h1>

      <div className="place-chrome__right">{rightControls}</div>
    </header>
  );
}
