import type { NurseryRhymesPack, RhymeId } from "@alw/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AudioSequencer } from "../audio/AudioSequencer.ts";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";
import { RHYME_PICKER_ICONS } from "./nursery-rhymes/pickerIcons.ts";
import {
  RhymeAudioController,
  type RhymeAudioTraceEntry,
  type RhymeTapAudioMode,
} from "./nursery-rhymes/rhymeAudioController.ts";
import { RHYME_SCENE_BUILDERS } from "./nursery-rhymes/scenes/index.ts";
import type { RhymeHotspotDef, RhymeSceneApi } from "./nursery-rhymes/types.ts";
import "./nursery-rhymes/nurseryRhymes.css";

interface NurseryRhymesPlaceProps {
  readonly pack: NurseryRhymesPack;
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly voiceStatus?: "loading" | "ready" | "error";
  readonly voiceError?: string | null;
  readonly onRetryVoice?: () => void;
  readonly onGoHome: () => void;
}

interface RhymesDiagApi {
  getSceneId: () => RhymeId;
  getPlayingId: () => RhymeId | null;
  isPlaying: () => boolean;
  isPausedForTap: () => boolean;
  getProgress: () => number;
  getSongVolume: () => number;
  getActiveTapMode: () => RhymeTapAudioMode;
  getStopCount: () => number;
  isFixtureFallback: () => boolean;
  isSofter: () => boolean;
  getTrace: () => readonly RhymeAudioTraceEntry[];
  getHotspots: () => readonly string[];
}

export function NurseryRhymesPlace({
  pack,
  audio,
  events,
  voiceStatus = "ready",
  voiceError = null,
  onRetryVoice,
  onGoHome,
}: NurseryRhymesPlaceProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<RhymeSceneApi | null>(null);
  const rafRef = useRef<number | null>(null);
  const openTsRef = useRef<number>(Date.now());
  const sceneIdRef = useRef<RhymeId>("twinkle");

  const [sceneId, setSceneId] = useState<RhymeId>("twinkle");
  const [playingId, setPlayingId] = useState<RhymeId | null>(null);
  const [softer, setSofter] = useState(false);
  const [hotspots, setHotspots] = useState<readonly RhymeHotspotDef[]>([]);

  const controller = useMemo(
    () =>
      new RhymeAudioController({
        pack,
        isSoundOn: () => !audio.isMuted(),
        stopGlobalAudio: () => audio.stopAll(),
        onStateChange: (nextId) => {
          setPlayingId(nextId);
        },
      }),
    [pack, audio],
  );

  // Stop rhyme cold if global mute turns on
  useEffect(() => {
    const unsubscribe = audio.subscribe(() => {
      if (audio.isMuted()) {
        controller.stopRhyme();
      }
    });
    return unsubscribe;
  }, [audio, controller]);

  // Mount scene builder & run rAF animation loop while place is open
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    sceneIdRef.current = sceneId;
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const builder = RHYME_SCENE_BUILDERS[sceneId];
    const api = builder({
      stage: mount,
      reduced,
      playName: (part) => {
        controller.playName(part);
        events.record({ type: "attempt", placeId: "nursery-rhymes", skillId: `${sceneId}:${part}` });
      },
      sequencedNameAnimal: (part, animal) => {
        controller.sequencedNameAnimal(part, animal);
        events.record({ type: "attempt", placeId: "nursery-rhymes", skillId: `${sceneId}:${part}` });
      },
      sequencedName: (part) => {
        controller.sequencedName(part);
        events.record({ type: "attempt", placeId: "nursery-rhymes", skillId: `${sceneId}:${part}` });
      },
      onVisualTap: (rhymeId, target) => {
        events.record({ type: "attempt", placeId: "nursery-rhymes", skillId: `${rhymeId}:${target}` });
      },
    });
    apiRef.current = api;
    setHotspots(api.hotspots);

    // Paint initial idle/current frame immediately
    try {
      api.update(0, 0, controller.progress(), controller.isPlaying());
    } catch {
      // One bad frame never stops the place
    }

    let startMs: number | null = null;
    let lastMs: number | null = null;
    let active = true;

    const tick = (nowMs: number) => {
      if (!active) return;
      if (startMs === null) {
        startMs = nowMs;
        lastMs = nowMs;
      }
      const elapsed = (nowMs - startMs) / 1000;
      const dt = Math.min(0.05, Math.max(0, (nowMs - (lastMs ?? nowMs)) / 1000));
      lastMs = nowMs;
      try {
        api.update(elapsed, dt, controller.progress(), controller.isPlaying());
      } catch {
        // One bad frame never stops the place
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      active = false;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      apiRef.current = null;
      mount.innerHTML = "";
    };
  }, [sceneId, controller, events]);

  // Sync hotspots initial frame after React commits the hotspot buttons
  useEffect(() => {
    try {
      apiRef.current?.update(0, 0, controller.progress(), controller.isPlaying());
    } catch {
      // Guard against bad frame
    }
  }, [hotspots, controller]);

  // Place lifecycle: open/close events, pagehide stop-all, unmount no-leak cleanup
  useEffect(() => {
    openTsRef.current = Date.now();
    events.record({ type: "place_open", placeId: "nursery-rhymes" });

    const onPageHide = () => {
      controller.stopRhyme();
      audio.stopAll();
    };
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.removeEventListener("pagehide", onPageHide);
      controller.stopRhyme();
      audio.stopAll();
      events.record({
        type: "place_close",
        placeId: "nursery-rhymes",
        durationMs: Math.max(0, Date.now() - openTsRef.current),
      });
    };
  }, [controller, audio, events]);

  // Read-only diagnostic handle mirroring __ALW_AUDIO__ / __ALW_FISHING__
  useEffect(() => {
    const win = window as unknown as { __ALW_RHYMES__?: RhymesDiagApi };
    win.__ALW_RHYMES__ = {
      getSceneId: () => sceneIdRef.current,
      getPlayingId: () => controller.getCurrentId(),
      isPlaying: () => controller.isPlaying(),
      isPausedForTap: () => controller.isSongPausedForTap(),
      getProgress: () => controller.progress(),
      getSongVolume: () => controller.getSongVolume(),
      getActiveTapMode: () => controller.getActiveTapMode(),
      getStopCount: () => controller.getStopCount(),
      isFixtureFallback: () => controller.isUsingFixtureFallback(),
      isSofter: () => controller.isSofter(),
      getTrace: () => controller.getTrace(),
      getHotspots: () => apiRef.current?.hotspots.map((h) => h.name) ?? [],
    };
    return () => {
      delete win.__ALW_RHYMES__;
    };
  }, [controller]);

  const handlePickRhyme = useCallback(
    (id: RhymeId) => {
      if (voiceStatus !== "ready") {
        // Never fall back to silent virtual rhymes when voice failed or is still loading.
        return;
      }
      events.record({ type: "attempt", placeId: "nursery-rhymes", skillId: `pick:${id}` });
      if (controller.getCurrentId() === id) {
        // Re-tap playing rhyme = stop and freeze at finalP
        controller.toggleRhyme(id);
        return;
      }
      if (sceneIdRef.current !== id) {
        controller.stopRhyme();
        controller.resetFinalP(0);
        setSceneId(id);
        controller.playRhyme(id);
      } else {
        controller.playRhyme(id);
      }
    },
    [controller, events, voiceStatus],
  );

  const handleToggleVolume = useCallback(() => {
    setSofter(controller.toggleSofter());
  }, [controller]);

  const handleGoHome = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    controller.stopRhyme();
    audio.stopAll();
    onGoHome();
  }, [controller, audio, onGoHome]);

  return (
    <main
      className="rhymes"
      aria-label="Nursery Rhymes"
      data-scene-rhyme={sceneId}
      data-active-rhyme={playingId ?? ""}
      data-softer={String(softer)}
      data-voice-status={voiceStatus}
      data-fixture-audio={String(controller.isUsingFixtureFallback())}
    >
      <button
        type="button"
        className="floating-home"
        aria-label="Home"
        data-testid="place-home-button"
        onClick={handleGoHome}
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
        className="rhyme-vol"
        data-testid="rhyme-vol-toggle"
        aria-label={softer ? "Softer volume" : "Full volume"}
        aria-pressed={softer}
        onClick={handleToggleVolume}
      >
        <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
          <path d="M4 10h5l6-5v18l-6-5H4z" fill="#1c3d5a" />
          <path
            d="M18.5 10a5.5 5.5 0 0 1 0 8"
            fill="none"
            stroke="#1c3d5a"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {!softer && (
            <path
              d="M21.8 6.8a10 10 0 0 1 0 14.4"
              fill="none"
              stroke="#1c3d5a"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>

      <div className="rhyme-stage" data-testid="rhyme-stage">
        <div
          ref={mountRef}
          className="rhyme-scene-mount"
          style={{ position: "absolute", inset: 0 }}
        />
        {hotspots.map((spot) => (
          <button
            key={`${sceneId}-${spot.name}`}
            type="button"
            className="rhyme-hotspot"
            data-testid={`rhyme-hotspot-${spot.name}`}
            aria-label={spot.label}
            style={{
              left: `${spot.x}%`,
              top: `${spot.y}%`,
              width: `${spot.w}%`,
              height: `${spot.h}%`,
            }}
            onClick={() => apiRef.current?.tap(spot.name)}
          />
        ))}
      </div>

      {voiceStatus === "error" && (
        <div
          className="rhyme-voice-error"
          role="alert"
          data-testid="voice-retry-banner"
        >
          <p className="rhyme-voice-error__title">Voice couldn&apos;t load</p>
          {voiceError && (
            <p className="rhyme-voice-error__detail">{voiceError}</p>
          )}
          {onRetryVoice && (
            <button
              type="button"
              className="rhyme-voice-error__btn"
              data-testid="voice-retry-button"
              onClick={onRetryVoice}
            >
              Retry
            </button>
          )}
        </div>
      )}

      <nav className="rhyme-bar" aria-label="Choose a nursery rhyme">
        {pack.rhymes.map((rhyme) => {
          const isPlaying = playingId === rhyme.id;
          return (
            <button
              key={rhyme.id}
              type="button"
              className={`rhyme-btn${isPlaying ? " playing" : ""}`}
              data-testid={`rhyme-btn-${rhyme.id}`}
              aria-label={rhyme.label}
              aria-pressed={isPlaying}
              onClick={() => handlePickRhyme(rhyme.id)}
              dangerouslySetInnerHTML={{ __html: RHYME_PICKER_ICONS[rhyme.id] }}
            />
          );
        })}
      </nav>
    </main>
  );
}

export default NurseryRhymesPlace;
