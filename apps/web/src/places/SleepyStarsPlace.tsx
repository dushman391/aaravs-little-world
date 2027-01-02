import type { ContentPack } from "@alw/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  SLEEPY_STARS_VOLUME,
  type AudioSequencer,
} from "../audio/AudioSequencer.ts";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";
import { MemoryCardArt } from "./MemoryCardArt.tsx";

interface SleepyStarsPlaceProps {
  readonly pack: ContentPack["sleepyStars"];
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly onGoHome: () => void;
  /** Optional timing overrides for deterministic unit tests (defaults match Muse spec verbatim). */
  readonly starLockMs?: number;
  readonly dimDelaySoundMs?: number;
  readonly dimDelayMutedMs?: number;
  readonly resetAfterDimMs?: number;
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

/**
 * Faithful port of the Muse Sleepy Stars scene (docs/port-specs/sleepy-stars.md):
 * - Deep-blue night sky, hills SVG, slow drifting clouds (95s), plane (80s, -34s), breathing moon (7s)
 * - 10 dim twinkling stars (5.5s, delay i*0.7s) with slow 1.4s bloom + 1s badge fade
 * - Sleeping owl, bear, cat with floating "z z" (4.5s)
 * - Full volume (1.0) voice-only counting (no ambient tones/pads)
 * - At 10: goodnight queue -> 9500ms (sound) / 3200ms (muted) -> slow dim -> 2600ms reset
 */
export function SleepyStarsPlace({
  pack,
  audio,
  events,
  onGoHome,
  starLockMs = 950,
  dimDelaySoundMs = 9500,
  dimDelayMutedMs = 3200,
  resetAfterDimMs = 2600,
}: SleepyStarsPlaceProps) {
  const [litOrder, setLitOrder] = useState<Readonly<Record<number, number>>>({});
  const [dimming, setDimming] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => audio.isMuted());

  const openedAtRef = useRef<number>(Date.now());
  const lockedRef = useRef(false);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countRef = useRef(0);

  const litCount = Object.keys(litOrder).length;
  const completed = litCount >= pack.stars.length;

  const clearTimers = useCallback(() => {
    if (lockTimerRef.current !== null) {
      clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const resetSky = useCallback(() => {
    clearTimers();
    countRef.current = 0;
    lockedRef.current = false;
    setDimming(false);
    setLitOrder({});
  }, [clearTimers]);

  useEffect(() => {
    const startTs = Date.now();
    openedAtRef.current = startTs;
    document.body.classList.add("sleepy-open");

    events.record({
      type: "place_open",
      placeId: "sleepy-stars",
      skillId: "numeracy.count-1-10",
      ts: startTs,
    });

    return () => {
      document.body.classList.remove("sleepy-open");
      clearTimers();
      lockedRef.current = false;
      audio.stopAll();
      events.record({
        type: "place_close",
        placeId: "sleepy-stars",
        skillId: "numeracy.count-1-10",
        durationMs: Math.max(0, Date.now() - openedAtRef.current),
      });
    };
  }, [audio, clearTimers, events]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audio.setMuted(next);
  };

  const handleStarTap = (starIndex: number, colorName: string) => {
    if (lockedRef.current || litOrder[starIndex] !== undefined) {
      return;
    }

    lockedRef.current = true;
    const nextCount = countRef.current + 1;
    countRef.current = nextCount;
    setLitOrder((prev) => ({ ...prev, [starIndex]: nextCount }));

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

    const countWord = COUNT_WORDS[nextCount - 1] ?? String(nextCount);
    const countClipUrl = pack.countClipUrls?.[nextCount];
    const colorClipUrl = pack.colorClipUrls?.[colorName];
    if (nextCount >= pack.stars.length) {
      // Voice only — softTone() explicitly removed in Muse spec
      void audio.playQueue([
        {
          key: "num-10",
          voiceText: countWord,
          ...(countClipUrl !== undefined ? { voiceClipUrl: countClipUrl } : {}),
          volume: SLEEPY_STARS_VOLUME,
        },
        {
          key: `color-${colorName}`,
          voiceText: colorName,
          ...(colorClipUrl !== undefined ? { voiceClipUrl: colorClipUrl } : {}),
          volume: SLEEPY_STARS_VOLUME,
        },
        {
          key: "sleep-goodnight",
          voiceText: pack.goodnightCue.voiceText,
          ...(pack.goodnightCue.voiceClipUrl !== undefined
            ? { voiceClipUrl: pack.goodnightCue.voiceClipUrl }
            : {}),
          volume: SLEEPY_STARS_VOLUME,
        },
      ]);

      const waitMs = audio.isMuted() ? dimDelayMutedMs : dimDelaySoundMs;
      resetTimerRef.current = setTimeout(() => {
        setDimming(true);
        resetTimerRef.current = setTimeout(() => {
          resetSky();
        }, resetAfterDimMs);
      }, waitMs);
    } else {
      void audio.playQueue([
        {
          key: `num-${nextCount}`,
          voiceText: countWord,
          ...(countClipUrl !== undefined ? { voiceClipUrl: countClipUrl } : {}),
          volume: SLEEPY_STARS_VOLUME,
        },
        {
          key: `color-${colorName}`,
          voiceText: colorName,
          ...(colorClipUrl !== undefined ? { voiceClipUrl: colorClipUrl } : {}),
          volume: SLEEPY_STARS_VOLUME,
        },
      ]);

      lockTimerRef.current = setTimeout(() => {
        lockedRef.current = false;
        lockTimerRef.current = null;
      }, starLockMs);
    }
  };

  const handleMoonTap = () => {
    void audio.say({
      voiceText: pack.goodnightCue.voiceText,
      ...(pack.goodnightCue.voiceClipUrl !== undefined
        ? { voiceClipUrl: pack.goodnightCue.voiceClipUrl }
        : {}),
      volume: SLEEPY_STARS_VOLUME,
    });
  };

  const handleShhTap = () => {
    void audio.say({
      voiceText: pack.shhCue?.voiceText ?? "Shh.",
      ...(pack.shhCue?.voiceClipUrl !== undefined
        ? { voiceClipUrl: pack.shhCue.voiceClipUrl }
        : {}),
      volume: SLEEPY_STARS_VOLUME,
    });
  };

  const handleFriendTap = (friend: "owl" | "bear" | "cat") => {
    const friendClipUrl = pack.friendClipUrls?.[friend];
    void audio.playQueue([
      {
        key: friend,
        voiceText: friend,
        ...(friendClipUrl !== undefined ? { voiceClipUrl: friendClipUrl } : {}),
        volume: SLEEPY_STARS_VOLUME,
      },
      {
        key: "sleep-shh",
        voiceText: pack.shhCue?.voiceText ?? "Shh.",
        ...(pack.shhCue?.voiceClipUrl !== undefined
          ? { voiceClipUrl: pack.shhCue.voiceClipUrl }
          : {}),
        volume: SLEEPY_STARS_VOLUME,
      },
    ]);
  };

  const handleLeave = () => {
    document.body.classList.remove("sleepy-open");
    clearTimers();
    audio.stopAll();
    onGoHome();
  };

  return (
    <main
      className={`scene sleepy${dimming ? " dimming" : ""}`}
      id="sleepyScene"
      data-place-screen="sleepy-stars"
      data-asleep-count={litCount}
      data-dimming={String(dimming)}
      data-completed={String(completed)}
      aria-label="Sleepy Stars"
    >
      <button
        type="button"
        className="floating-home floating-home--dark"
        aria-label="Home"
        data-testid="place-home-button"
        onClick={handleLeave}
      >
        <svg viewBox="0 0 32 32" className="floating-home__icon" aria-hidden="true">
          <path
            d="M5 15.5L16 6l11 9.5v10a2 2 0 0 1-2 2h-6v-7h-6v7H7a2 2 0 0 1-2-2v-10z"
            fill="currentColor"
          />
        </svg>
        <span>Home</span>
      </button>

      <button
        type="button"
        className="floating-sleepy-mute"
        aria-label={muted ? "Unmute sound" : "Mute sound"}
        aria-pressed={muted}
        data-testid="sleepy-mute-toggle"
        onClick={handleToggleMute}
      >
        {muted ? "Muted" : "Voice"}
      </button>

      <div className="sleepy-dots" id="sleepyDots" data-testid="sleepy-dots" aria-hidden="true">
        {pack.stars.map((star, idx) => (
          <span
            key={star.index}
            className={idx < litCount ? "on" : undefined}
            data-testid={`sleepy-dot-${idx + 1}`}
          />
        ))}
      </div>

      <button
        type="button"
        className="sleepy-cloud"
        style={{ top: "9%", left: "7%", width: "104px", height: "104px" }}
        data-sleepy-cloud="1"
        aria-label="Sleepy cloud"
        onClick={handleShhTap}
      >
        <MemoryCardArt artKey="cloud" />
      </button>

      <button
        type="button"
        className="sleepy-cloud"
        style={{
          top: "63%",
          left: "21%",
          width: "82px",
          height: "82px",
          animationDelay: "-40s",
        }}
        data-sleepy-cloud="2"
        aria-label="Sleepy cloud"
        onClick={handleShhTap}
      >
        <MemoryCardArt artKey="cloud" />
      </button>

      <button
        type="button"
        className="sleepy-plane"
        id="sleepyPlane"
        data-testid="sleepy-plane"
        aria-label="Sleepy airplane"
        onClick={handleShhTap}
      >
        <MemoryCardArt artKey="airplane" />
      </button>

      <button
        type="button"
        className="sleepy-moon"
        id="sleepyMoon"
        data-testid="sleepy-moon"
        aria-label="Goodnight moon"
        onClick={handleMoonTap}
      >
        <MemoryCardArt artKey="moon" />
      </button>

      <svg
        className="sleepy-hills"
        viewBox="0 0 1000 190"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,80 Q260,10 540,62 T1000,48 L1000,190 L0,190 Z"
          fill="#1B2A4A"
        />
        <path
          d="M0,128 Q320,66 640,108 T1000,100 L1000,190 L0,190 Z"
          fill="#141F3A"
        />
      </svg>

      <div id="sleepyStars">
        {pack.stars.map((star, idx) => {
          const orderNum = litOrder[star.index];
          const isLit = orderNum !== undefined;
          const delay = `${idx * 0.7}s`;
          return (
            <button
              key={star.index}
              type="button"
              className={`sleepy-star${isLit ? " lit" : ""}`}
              style={{
                left: `${star.xPercent}%`,
                top: `${star.yPercent}%`,
                animationDelay: delay,
              }}
              aria-label={isLit ? `${star.colorName} star ${orderNum}` : "Sleepy star"}
              aria-pressed={isLit}
              data-testid={`sleepy-star-${star.index}`}
              data-asleep={String(isLit)}
              onClick={() => handleStarTap(star.index, star.colorName)}
            >
              <svg
                viewBox="0 0 100 100"
                style={{ animationDelay: delay }}
                aria-hidden="true"
              >
                <path
                  d="M50 8l11 25 27 3-20 18 6 27-24-14-24 14 6-27L12 36l27-3z"
                  fill={star.fill}
                />
              </svg>
              <span className="sleepy-badge" data-testid={`sleepy-badge-${star.index}`}>
                {isLit ? orderNum : ""}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="sleepy-friend"
        style={{ left: "7%" }}
        data-sleepy-friend="owl"
        aria-label="Sleepy owl"
        onClick={() => handleFriendTap("owl")}
      >
        <MemoryCardArt artKey="owl" />
        <span className="sleepy-zzz">z z</span>
      </button>

      <button
        type="button"
        className="sleepy-friend"
        style={{ left: "45%" }}
        data-sleepy-friend="bear"
        aria-label="Sleepy bear"
        onClick={() => handleFriendTap("bear")}
      >
        <MemoryCardArt artKey="bear" />
        <span className="sleepy-zzz">z z</span>
      </button>

      <button
        type="button"
        className="sleepy-friend"
        style={{ right: "7%" }}
        data-sleepy-friend="cat"
        aria-label="Sleepy cat"
        onClick={() => handleFriendTap("cat")}
      >
        <MemoryCardArt artKey="cat" />
        <span className="sleepy-zzz">z z</span>
      </button>
    </main>
  );
}
