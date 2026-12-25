import type { ContentPack } from "@alw/shared";
import { useEffect, useRef, useState } from "react";
import {
  SLEEPY_STARS_VOLUME,
  type AudioSequencer,
} from "../audio/AudioSequencer.ts";
import { PlaceChrome } from "../components/PlaceChrome.tsx";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";

interface SleepyStarsPlaceProps {
  readonly pack: ContentPack["sleepyStars"];
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly onGoHome: () => void;
}

const COUNT_WORDS = [
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
] as const;

export function SleepyStarsPlace({
  pack,
  audio,
  events,
  onGoHome,
}: SleepyStarsPlaceProps) {
  // Map of star.index -> spoken order number (1..10) when tucked to sleep
  const [asleepOrder, setAsleepOrder] = useState<Readonly<Record<number, number>>>(
    {},
  );
  const [muted, setMuted] = useState<boolean>(() => audio.isMuted());
  const openedAtRef = useRef<number>(Date.now());

  const asleepCount = Object.keys(asleepOrder).length;
  const allAsleep = asleepCount === pack.stars.length;

  useEffect(() => {
    const startTs = Date.now();
    openedAtRef.current = startTs;
    events.record({
      type: "place_open",
      placeId: "sleepy-stars",
      skillId: "numeracy.count-1-10",
      ts: startTs,
    });

    return () => {
      audio.stopAll();
      events.record({
        type: "place_close",
        placeId: "sleepy-stars",
        skillId: "numeracy.count-1-10",
        durationMs: Math.max(0, Date.now() - openedAtRef.current),
      });
    };
  }, [audio, events]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audio.setMuted(next);
  };

  const handleStarTap = (starIndex: number, colorName: string) => {
    if (asleepOrder[starIndex] !== undefined) {
      return;
    }

    const nextNumber = asleepCount + 1;
    const countWord = COUNT_WORDS[nextNumber - 1] ?? String(nextNumber);
    const nextOrder = { ...asleepOrder, [starIndex]: nextNumber };
    setAsleepOrder(nextOrder);

    events.record({
      type: "attempt",
      placeId: "sleepy-stars",
      skillId: "numeracy.count-1-10",
    });
    events.record({
      type: "success",
      placeId: "sleepy-stars",
      skillId: "colors.naming",
    });

    if (nextNumber === pack.stars.length) {
      void audio.playSequence({
        voiceText: `${countWord}. ${colorName} star. ${pack.goodnightCue.voiceText}`,
        soundId: pack.goodnightCue.soundId,
        volume: SLEEPY_STARS_VOLUME,
      });
    } else {
      void audio.playSequence({
        voiceText: `${countWord}. ${colorName} star.`,
        soundId: "twinkle",
        volume: SLEEPY_STARS_VOLUME,
      });
    }
  };

  const handleResetSky = () => {
    audio.stopAll();
    setAsleepOrder({});
  };

  const handleLeave = () => {
    audio.stopAll();
    onGoHome();
  };

  const skyDimOpacity = 0.08 + (asleepCount / pack.stars.length) * 0.42;

  return (
    <main
      className={`place-screen sleepy-sky${allAsleep ? " sleepy-sky--goodnight" : ""}`}
      data-place-screen="sleepy-stars"
      data-asleep-count={asleepCount}
      data-completed={String(allAsleep)}
      aria-label="Sleepy Stars"
    >
      <div
        className="sleepy-sky__veil"
        style={{ opacity: skyDimOpacity }}
        aria-hidden="true"
      />

      <PlaceChrome
        title="Sleepy Stars"
        dark
        onGoHome={handleLeave}
        rightControls={
          <div className="sleepy-controls">
            <span className="sleepy-counter" aria-live="polite">
              {asleepCount} / {pack.stars.length}
            </span>
            <button
              type="button"
              className="place-pill place-pill--dark"
              aria-label={muted ? "Unmute sound" : "Mute sound"}
              aria-pressed={muted}
              data-testid="sleepy-mute-toggle"
              onClick={handleToggleMute}
            >
              {muted ? "Muted" : "Soft Voice"}
            </button>
          </div>
        }
      />

      <section className="sleepy-stage" aria-label="Night sky">
        {/* Smiling Crescent Moon — taps reset when all stars are asleep */}
        <button
          type="button"
          className={`sleepy-moon${allAsleep ? " sleepy-moon--awake" : ""}`}
          aria-label={allAsleep ? "Goodnight moon — tap to wake stars" : "Moon"}
          data-testid="sleepy-moon"
          onClick={allAsleep ? handleResetSky : undefined}
        >
          <svg viewBox="0 0 96 96" className="sleepy-moon__svg" aria-hidden="true">
            <path
              d="M58 14a32 32 0 1 0 22 56 26 26 0 1 1-22-56z"
              fill={allAsleep ? "#FFE699" : "#E9D8A6"}
            />
            {allAsleep ? (
              <>
                <path
                  d="M36 46q4 4 8 0"
                  fill="none"
                  stroke="#3B4268"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M36 58q8 6 16 0"
                  fill="none"
                  stroke="#3B4268"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </>
            ) : null}
          </svg>
          {allAsleep ? (
            <span className="sleepy-moon__caption">Goodnight</span>
          ) : null}
        </button>

        {/* 10 Tap-to-Sleep Stars */}
        {pack.stars.map((star) => {
          const orderNum = asleepOrder[star.index];
          const isAsleep = orderNum !== undefined;
          return (
            <button
              key={star.index}
              type="button"
              className={`sleepy-star${isAsleep ? " sleepy-star--asleep" : ""}`}
              style={{
                left: `${star.xPercent}%`,
                top: `${star.yPercent}%`,
                filter: isAsleep
                  ? "brightness(0.55)"
                  : `drop-shadow(0 0 14px ${star.glow})`,
              }}
              aria-label={
                isAsleep
                  ? `${star.colorName} star ${orderNum} asleep`
                  : `Tap ${star.colorName} star`
              }
              aria-pressed={isAsleep}
              data-testid={`sleepy-star-${star.index}`}
              data-asleep={String(isAsleep)}
              onClick={() => handleStarTap(star.index, star.colorName)}
            >
              <svg viewBox="0 0 72 72" className="sleepy-star__svg" aria-hidden="true">
                <path
                  d="M36 6l8.6 18.2L65 27l-14.8 14L53.8 61 36 51.3 18.2 61l3.6-20L7 27l20.4-2.8z"
                  fill={star.fill}
                />
                {isAsleep ? (
                  <>
                    <path
                      d="M27 36q3 3 6 0M39 36q3 3 6 0"
                      fill="none"
                      stroke="#2B3252"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M33 43q3 2 6 0"
                      fill="none"
                      stroke="#2B3252"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </>
                ) : (
                  <>
                    <circle cx="30" cy="35" r="2.6" fill="#2B3252" />
                    <circle cx="42" cy="35" r="2.6" fill="#2B3252" />
                    <path
                      d="M32 42q4 3 8 0"
                      fill="none"
                      stroke="#2B3252"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </svg>
              {isAsleep ? (
                <span className="sleepy-star__badge">{orderNum}</span>
              ) : null}
            </button>
          );
        })}

        {/* Cozy bottom hills with sleeping Owl, Bear, and Cat */}
        <svg
          viewBox="0 0 1024 220"
          className="sleepy-animals"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 130 Q260 55 540 120 T1024 105 L1024 220 L0 220 Z"
            fill="#142342"
          />
          <path
            d="M0 160 Q320 110 680 155 T1024 140 L1024 220 L0 220 Z"
            fill="#0D1933"
          />

          {/* Sleeping Owl on left branch */}
          <g transform="translate(135, 96)">
            <path d="M-40 62 Q20 48 92 60" stroke="#4A3728" strokeWidth="10" strokeLinecap="round" fill="none" />
            <ellipse cx="32" cy="34" rx="28" ry="30" fill="#7D6B91" />
            <ellipse cx="32" cy="40" rx="18" ry="18" fill="#B5A6C9" />
            <path d="M10 12 L18 22 L6 24 Z M54 12 L46 22 L58 24 Z" fill="#7D6B91" />
            <path d="M19 30 q5 4 10 0 M35 30 q5 4 10 0" stroke="#1F243B" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M29 36 L35 36 L32 41 Z" fill="#F4A261" />
          </g>

          {/* Sleeping Bear in center hill */}
          <g transform="translate(470, 118)">
            <circle cx="24" cy="18" r="10" fill="#8C5E3C" />
            <circle cx="72" cy="18" r="10" fill="#8C5E3C" />
            <ellipse cx="56" cy="52" rx="48" ry="26" fill="#7B5133" />
            <circle cx="48" cy="34" r="24" fill="#8C5E3C" />
            <ellipse cx="48" cy="41" rx="11" ry="8" fill="#C9A27E" />
            <circle cx="48" cy="38" r="3.5" fill="#2B1D14" />
            <path d="M35 32 q4 4 8 0 M53 32 q4 4 8 0" stroke="#2B1D14" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </g>

          {/* Sleeping Cat curled on right hill */}
          <g transform="translate(805, 128)">
            <ellipse cx="44" cy="44" rx="36" ry="22" fill="#D98B5F" />
            <path d="M74 44 Q98 30 88 54" stroke="#D98B5F" strokeWidth="9" strokeLinecap="round" fill="none" />
            <circle cx="26" cy="34" r="18" fill="#E39B71" />
            <path d="M12 22 L16 8 L24 19 Z M28 19 L36 8 L40 22 Z" fill="#D98B5F" />
            <path d="M17 34 q3 3 6 0 M29 34 q3 3 6 0" stroke="#2D1E17" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <circle cx="26" cy="39" r="2.2" fill="#F28482" />
          </g>
        </svg>

        {allAsleep ? (
          <div className="sleepy-goodnight-card" data-testid="sleepy-goodnight-banner">
            <button
              type="button"
              className="place-action-button place-action-button--night"
              data-testid="sleepy-reset-button"
              onClick={handleResetSky}
            >
              Wake Stars Again
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}
