import type { ContentPack, PondFishItem } from "@alw/shared";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  DEFAULT_PLACE_VOLUME,
  type AudioSequencer,
} from "../audio/AudioSequencer.ts";
import { PlaceChrome } from "../components/PlaceChrome.tsx";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";

interface GoFishingPlaceProps {
  readonly pack: ContentPack["goFishing"];
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly onGoHome: () => void;
}

interface SwimmingFish {
  readonly spec: PondFishItem;
  readonly xPercent: number;
  readonly direction: 1 | -1;
  readonly caught: boolean;
}

const MAX_BUCKET_FISH = 10;

function createInitialFish(fish: readonly PondFishItem[]): SwimmingFish[] {
  return fish.map((spec) => ({
    spec,
    xPercent: spec.startXPercent,
    direction: spec.direction,
    caught: false,
  }));
}

export function GoFishingPlace({
  pack,
  audio,
  events,
  onGoHome,
}: GoFishingPlaceProps) {
  const [fishList, setFishList] = useState<SwimmingFish[]>(() =>
    createInitialFish(pack.fish),
  );
  const [bucketColors, setBucketColors] = useState<string[]>([]);
  const [hookPos, setHookPos] = useState<{ x: number; y: number }>({
    x: 50,
    y: 26,
  });
  const [dragging, setDragging] = useState(false);
  const [waveActive, setWaveActive] = useState(false);

  const pondRef = useRef<HTMLDivElement | null>(null);
  const openedAtRef = useRef<number>(Date.now());
  const waveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const catchCount = bucketColors.length;
  const bucketFull = catchCount >= MAX_BUCKET_FISH;

  useEffect(() => {
    const startTs = Date.now();
    openedAtRef.current = startTs;
    events.record({
      type: "place_open",
      placeId: "go-fishing",
      skillId: "numeracy.count-1-10",
      ts: startTs,
    });

    return () => {
      if (waveTimerRef.current !== null) {
        clearTimeout(waveTimerRef.current);
      }
      audio.stopAll();
      events.record({
        type: "place_close",
        placeId: "go-fishing",
        skillId: "numeracy.count-1-10",
        durationMs: Math.max(0, Date.now() - openedAtRef.current),
      });
    };
  }, [audio, events]);

  // Smooth gentle pond swimming loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dtSec = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      setFishList((prev) =>
        prev.map((fish) => {
          if (fish.caught) return fish;
          let nextX = fish.xPercent + fish.direction * fish.spec.speed * dtSec;
          let nextDir = fish.direction;
          if (nextX > 90) {
            nextX = 90;
            nextDir = -1;
          } else if (nextX < 10) {
            nextX = 10;
            nextDir = 1;
          }
          return { ...fish, xPercent: nextX, direction: nextDir };
        }),
      );

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const catchFishById = (fishId: string, targetX?: number, targetY?: number) => {
    if (bucketFull) {
      return;
    }

    const found = fishList.find((f) => f.spec.id === fishId && !f.caught);
    if (!found) {
      return;
    }

    setHookPos({
      x: targetX ?? found.xPercent,
      y: targetY ?? found.spec.yPercent,
    });

    const nextCount = catchCount + 1;
    const countWord = pack.countWords[nextCount - 1] ?? String(nextCount);

    setBucketColors((prev) => [...prev, found.spec.color]);
    setFishList((prev) => {
      const updated = prev.map((item) =>
        item.spec.id === fishId ? { ...item, caught: true } : item,
      );
      // When all 9 pond fish are caught and count is 9, invite one cheerful
      // golden bonus fish back into the pond so toddlers can count to 10!
      const remaining = updated.filter((item) => !item.caught).length;
      if (remaining === 0 && nextCount < MAX_BUCKET_FISH) {
        return updated.map((item, idx) =>
          idx === updated.length - 1
            ? { ...item, caught: false, xPercent: 18, direction: 1 }
            : item,
        );
      }
      return updated;
    });

    events.record({
      type: "attempt",
      placeId: "go-fishing",
      skillId: "numeracy.count-1-10",
    });
    events.record({
      type: "success",
      placeId: "go-fishing",
      skillId: "numeracy.count-1-10",
    });

    if (nextCount >= MAX_BUCKET_FISH) {
      void audio.playSequence({
        voiceText: `${countWord}. ${pack.bucketFullCue.voiceText}`,
        soundId: pack.bucketFullCue.soundId,
        volume: DEFAULT_PLACE_VOLUME,
      });
    } else {
      void audio.playSequence({
        voiceText: `${countWord}. ${found.spec.name}.`,
        soundId: found.spec.soundId,
        volume: DEFAULT_PLACE_VOLUME,
      });
    }
  };

  const moveHookFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = pondRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return;
    }
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(24, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
    setHookPos({ x: xPct, y: yPct });

    // Check if hook touches a swimming fish
    const hit = fishList.find(
      (f) =>
        !f.caught &&
        Math.abs(f.xPercent - xPct) <= 9 &&
        Math.abs(f.spec.yPercent - yPct) <= 8,
    );
    if (hit) {
      catchFishById(hit.spec.id, xPct, yPct);
    }
  };

  const handleReleaseWave = () => {
    setWaveActive(true);
    if (waveTimerRef.current !== null) {
      clearTimeout(waveTimerRef.current);
    }
    waveTimerRef.current = setTimeout(() => {
      setWaveActive(false);
    }, 650);

    setBucketColors([]);
    setFishList(createInitialFish(pack.fish));
    setHookPos({ x: 50, y: 26 });

    void audio.playSequence({
      voiceText: pack.releaseCue.voiceText,
      soundId: pack.releaseCue.soundId,
      volume: DEFAULT_PLACE_VOLUME,
    });
  };

  const handleLeave = () => {
    audio.stopAll();
    onGoHome();
  };

  return (
    <main
      className="place-screen fishing-screen"
      data-place-screen="go-fishing"
      data-bucket-count={catchCount}
      data-completed={String(bucketFull)}
      aria-label="Go Fishing"
    >
      <PlaceChrome
        title="Go Fishing"
        onGoHome={handleLeave}
        rightControls={
          <div className="fishing-controls">
            <div
              className="fishing-bucket"
              data-testid="fishing-bucket"
              aria-label={`Bucket has ${catchCount} of ${MAX_BUCKET_FISH} fish`}
            >
              <span className="fishing-bucket__dots" aria-hidden="true">
                {bucketColors.map((color, idx) => (
                  <span
                    key={`${color}-${idx}`}
                    className="fishing-bucket__dot"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              <span className="fishing-bucket__count">
                {catchCount} / {MAX_BUCKET_FISH}
              </span>
            </div>

            <button
              type="button"
              className="place-pill place-pill--wave"
              aria-label="Wave release fish"
              data-testid="fishing-wave-button"
              onClick={handleReleaseWave}
            >
              <svg viewBox="0 0 28 20" className="wave-btn-icon" aria-hidden="true">
                <path
                  d="M2 10 Q7 3 14 10 T26 10 M2 16 Q7 9 14 16 T26 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
              <span>Wave</span>
            </button>
          </div>
        }
      />

      <div
        ref={pondRef}
        className={`pond-stage${waveActive ? " pond-stage--wave" : ""}`}
        data-testid="fishing-pond"
        onPointerDown={(e) => {
          setDragging(true);
          moveHookFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (dragging) {
            moveHookFromPointer(e);
          }
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        {/* Pond bank, lily pads, reeds, and depth layers */}
        <div className="pond-bank" aria-hidden="true">
          <div className="pond-dock-board" />
        </div>
        <div className="pond-water pond-water--shallow" aria-hidden="true" />
        <div className="pond-water pond-water--mid" aria-hidden="true" />
        <div className="pond-water pond-water--deep" aria-hidden="true" />

        {/* Fishing line & hook */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="fishing-line-overlay"
          aria-hidden="true"
        >
          <line
            x1="50"
            y1="14"
            x2={hookPos.x}
            y2={hookPos.y}
            stroke="#334155"
            strokeWidth="0.45"
          />
          <circle cx={hookPos.x} cy={hookPos.y} r="1.4" fill="#F59F00" />
          <path
            d={`M ${hookPos.x} ${hookPos.y} v 2.6 a 1.5 1.5 0 0 1 -3 0`}
            fill="none"
            stroke="#475569"
            strokeWidth="0.55"
            strokeLinecap="round"
          />
        </svg>

        {/* 9 Swimming Fish across 3 depths */}
        {fishList.map((fish) =>
          fish.caught ? null : (
            <button
              key={fish.spec.id}
              type="button"
              className="pond-fish"
              style={{
                left: `${fish.xPercent}%`,
                top: `${fish.spec.yPercent}%`,
                transform: `translate(-50%, -50%) scaleX(${fish.direction})`,
              }}
              aria-label={`Catch ${fish.spec.name}`}
              data-testid={`pond-fish-${fish.spec.id}`}
              data-depth={fish.spec.depth}
              onPointerDown={(e) => {
                e.stopPropagation();
                catchFishById(fish.spec.id, fish.xPercent, fish.spec.yPercent);
              }}
              onClick={(e) => {
                e.stopPropagation();
                catchFishById(fish.spec.id, fish.xPercent, fish.spec.yPercent);
              }}
            >
              <svg viewBox="0 0 84 48" className="pond-fish__svg" aria-hidden="true">
                <path d="M16 24 L2 10 L6 24 L2 38 Z" fill={fish.spec.finColor} />
                <ellipse cx="44" cy="24" rx="28" ry="15" fill={fish.spec.color} />
                <path d="M36 9 Q46 1 54 11" fill={fish.spec.finColor} />
                <circle cx="58" cy="20" r="4.2" fill="#FFFFFF" />
                <circle cx="59.5" cy="20" r="2" fill="#1E293B" />
                <path
                  d="M65 28 q-4 3-8 0"
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          ),
        )}

        {bucketFull ? (
          <div className="fishing-complete-banner" data-testid="fishing-complete-banner">
            <button
              type="button"
              className="place-action-button"
              data-testid="fishing-release-again"
              onClick={handleReleaseWave}
            >
              Splash &amp; Swim Free
            </button>
          </div>
        ) : null}
      </div>
    </main>
  );
}
