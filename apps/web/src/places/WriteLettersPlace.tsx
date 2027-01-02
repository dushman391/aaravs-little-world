import type { AnimalSoundSpriteRef, WriteLetterItem, WriteLettersPack } from "@alw/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AudioSequencer } from "../audio/AudioSequencer.ts";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";
import { centerOf, spawnConfettiBurst, spawnSparkles } from "./effects.ts";
import { RecordedVoiceEngine } from "./tracing/recordedAudio.ts";
import { TracingArt } from "./tracing/TracingArt.tsx";
import {
  buildDemoTimeline,
  buildTraceModel,
  createSnapInkState,
  evaluatePatternCompletion,
  interpolateMoveSteps,
  liftSnapInk,
  lightDotsAt,
  resetSnapInk,
  sampleDemoTimeline,
  snapSegmentsToPolylines,
  traceTrailTo,
} from "./tracing/tracingEngine.ts";
import { VoiceStatusPill } from "./tracing/VoiceStatusPill.tsx";
import "./tracing/tracing.css";

interface WriteLettersPlaceProps {
  readonly pack: WriteLettersPack;
  readonly animalsSprite?: AnimalSoundSpriteRef | undefined;
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly voiceStatus?: "loading" | "ready" | "error";
  readonly voiceError?: string | null;
  readonly onRetryVoice?: () => void;
  readonly onGoHome: () => void;
}

const BOARD_SIZE = 100;
const WRITE_DOT_R = 5;
const WRITE_ENTER_R = 5.5;
const WRITE_EXIT_R = 8;
const WRITE_DEMO_SPEED = 52;
const WRITE_DEMO_GAP_UNITS = 14;

interface WriteDiagApi {
  getLetterIndex: () => number;
  getLetter: () => string;
  getProgress: () => number;
  isDone: () => boolean;
  isDemoActive: () => boolean;
  getStrokeRatios: () => readonly number[];
  getMissingVoiceCount: () => number;
  getStopCount: () => number;
}

export function WriteLettersPlace({
  pack,
  animalsSprite,
  audio,
  events,
  voiceStatus = "ready",
  voiceError = null,
  onRetryVoice,
  onGoHome,
}: WriteLettersPlaceProps) {
  const letters = pack.letters;
  const [letterIdx, setLetterIdx] = useState(0);
  const [doneSet, setDoneSet] = useState<ReadonlySet<string>>(() => new Set());
  const [litFlags, setLitFlags] = useState<boolean[]>([]);
  const [inkPolylines, setInkPolylines] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [letterDone, setLetterDone] = useState(false);
  const [animalBounce, setAnimalBounce] = useState(false);
  const [demoState, setDemoState] = useState<{
    active: boolean;
    x: number;
    y: number;
    trails: string[];
  }>({ active: false, x: 0, y: 0, trails: [] });
  const [missingCount, setMissingCount] = useState(0);

  const item = letters[letterIdx] ?? letters[0]!;
  const boardRef = useRef<HTMLDivElement | null>(null);
  const animalRef = useRef<HTMLButtonElement | null>(null);
  const sparkLayerRef = useRef<HTMLDivElement | null>(null);
  const inkRef = useRef(createSnapInkState());
  const litRef = useRef<boolean[]>([]);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const lastMilestoneRef = useRef(0);
  const progressRef = useRef(0);
  const strokeRatiosRef = useRef<number[]>([]);
  const letterDoneRef = useRef(false);
  const letterIdxRef = useRef(0);
  const doneSetRef = useRef<Set<string>>(new Set());
  const firstEntryRef = useRef(true);
  const demoTokenRef = useRef(0);
  const demoRafRef = useRef<number | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const mountedRef = useRef(true);
  const openTsRef = useRef(Date.now());
  const stopCountRef = useRef(0);

  letterIdxRef.current = letterIdx;

  const model = useMemo(() => buildTraceModel(item.strokes, 3.4), [item.strokes]);
  const timeline = useMemo(
    () => buildDemoTimeline(model, WRITE_DEMO_GAP_UNITS),
    [model],
  );

  const voice = useMemo(
    () =>
      new RecordedVoiceEngine({
        isMuted: () => audio.isMuted(),
        onGlobalStop: () => {
          stopCountRef.current += 1;
          audio.stopAll();
        },
        onMissingClip: () => {
          if (mountedRef.current) setMissingCount((c) => c + 1);
        },
      }),
    [audio],
  );

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current.length = 0;
  }, []);

  const cancelDemo = useCallback(() => {
    demoTokenRef.current += 1;
    if (demoRafRef.current !== null) {
      cancelAnimationFrame(demoRafRef.current);
      demoRafRef.current = null;
    }
    setDemoState({ active: false, x: 0, y: 0, trails: [] });
  }, []);

  const stopAllPlaceActivity = useCallback(() => {
    cancelDemo();
    clearTimers();
    voice.stopAll();
  }, [cancelDemo, clearTimers, voice]);

  const scheduleIdleDemoRef = useRef<() => void>(() => {});
  const runDemo = useCallback(() => {
    if (!mountedRef.current || drawingRef.current || letterDoneRef.current) return;
    if (litRef.current.some(Boolean)) return;

    cancelDemo();
    const myToken = demoTokenRef.current;
    const startTs = performance.now();
    const completedTrails: string[] = [];
    let lastStroke = -1;

    const tick = (now: number) => {
      if (myToken !== demoTokenRef.current || !mountedRef.current) return;
      const dist = ((now - startTs) / 1000) * WRITE_DEMO_SPEED;
      const frame = sampleDemoTimeline(timeline, dist);

      // Fresh trail polyline per stroke when stroke changes
      if (frame.strokeIndex !== lastStroke && lastStroke >= 0 && lastStroke < model.strokes.length) {
        const doneStroke = model.strokes[lastStroke]!;
        completedTrails.push(
          doneStroke.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
        );
      }
      lastStroke = frame.strokeIndex;
      const activeTrail = frame.trail
        .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(" ");
      setDemoState({
        active: !frame.hidden,
        x: frame.x,
        y: frame.y,
        trails: activeTrail ? [...completedTrails, activeTrail] : [...completedTrails],
      });

      if (!frame.finished) {
        demoRafRef.current = requestAnimationFrame(tick);
      } else {
        demoRafRef.current = null;
        timersRef.current.push(
          setTimeout(() => {
            if (myToken !== demoTokenRef.current || !mountedRef.current) return;
            setDemoState({ active: false, x: 0, y: 0, trails: [] });
            timersRef.current.push(
              setTimeout(() => {
                if (myToken !== demoTokenRef.current || !mountedRef.current) return;
                scheduleIdleDemoRef.current();
              }, 9000),
            );
          }, 650),
        );
      }
    };

    demoRafRef.current = requestAnimationFrame(tick);
  }, [cancelDemo, model.strokes, timeline]);

  scheduleIdleDemoRef.current = runDemo;

  const speakPromptAndArmDemo = useCallback(
    (isFirstEntry: boolean, targetItem: WriteLetterItem) => {
      cancelDemo();
      const ch = targetItem.letter.toLowerCase();
      const clips: { key: string; url?: string }[] = [];
      if (isFirstEntry) {
        const hiUrl = pack.clipUrls?.["trace-hi"];
        clips.push({ key: "trace-hi", ...(hiUrl ? { url: hiUrl } : {}) });
      }
      const promptKey = `trace-prompt-${ch}`;
      const promptUrl = pack.clipUrls?.[promptKey];
      clips.push({ key: promptKey, ...(promptUrl ? { url: promptUrl } : {}) });

      voice.playLine(clips, {
        fallbackMs: isFirstEntry ? 11500 : 6000,
        onDone: () => {
          if (!mountedRef.current) return;
          timersRef.current.push(
            setTimeout(() => {
              if (mountedRef.current) runDemo();
            }, 350),
          );
        },
      });
    },
    [cancelDemo, pack.clipUrls, runDemo, voice],
  );

  useEffect(() => {
    mountedRef.current = true;
    openTsRef.current = Date.now();
    events.record({ type: "place_open", placeId: "write-letters" });
    return () => {
      mountedRef.current = false;
      stopAllPlaceActivity();
      events.record({
        type: "place_close",
        placeId: "write-letters",
        durationMs: Math.max(0, Date.now() - openTsRef.current),
      });
    };
  }, [events, stopAllPlaceActivity]);

  useEffect(() => {
    clearTimers();
    cancelDemo();
    resetSnapInk(inkRef.current);
    const freshLit = new Array<boolean>(model.dots.length).fill(false);
    litRef.current = freshLit;
    drawingRef.current = false;
    lastPtRef.current = null;
    lastMilestoneRef.current = 0;
    progressRef.current = 0;
    strokeRatiosRef.current = model.strokes.map(() => 0);
    letterDoneRef.current = false;
    setLitFlags(freshLit);
    setInkPolylines([]);
    setProgress(0);
    setLetterDone(false);
    setAnimalBounce(false);

    const isFirst = firstEntryRef.current;
    firstEntryRef.current = false;
    speakPromptAndArmDemo(isFirst, item);
  }, [cancelDemo, clearTimers, item, model, speakPromptAndArmDemo]);

  useEffect(() => {
    return audio.subscribe(() => {
      if (audio.isMuted()) {
        stopAllPlaceActivity();
      }
    });
  }, [audio, stopAllPlaceActivity]);

  const toBoardPoint = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * BOARD_SIZE,
      y: ((clientY - rect.top) / rect.height) * BOARD_SIZE,
    };
  };

  const finishLetter = useCallback(
    (targetItem: WriteLetterItem) => {
      if (letterDoneRef.current) return;
      letterDoneRef.current = true;
      setLetterDone(true);
      setAnimalBounce(true);
      progressRef.current = 1;
      setProgress(1);
      const allLit = new Array<boolean>(model.dots.length).fill(true);
      litRef.current = allLit;
      setLitFlags(allLit);

      const nextDone = new Set(doneSetRef.current);
      nextDone.add(targetItem.letter);
      doneSetRef.current = nextDone;
      setDoneSet(nextDone);

      const allComplete = letters.every((l) => nextDone.has(l.letter));
      events.record({
        type: "success",
        placeId: "write-letters",
        skillId: `write:${targetItem.letter}`,
      });

      if (boardRef.current && sparkLayerRef.current) {
        const bc = centerOf(boardRef.current, sparkLayerRef.current);
        spawnConfettiBurst(bc.x, bc.y, sparkLayerRef.current, "tracing-spark");
      }
      if (animalRef.current && sparkLayerRef.current) {
        const ac = centerOf(animalRef.current, sparkLayerRef.current);
        spawnSparkles(
          sparkLayerRef.current,
          ac.x,
          ac.y,
          ["✨", "⭐"],
          10,
          "tracing-spark",
        );
      }

      voice.playPluck(5);
      timersRef.current.push(setTimeout(() => voice.playPluck(7), 180));

      const ch = targetItem.letter.toLowerCase();
      const doneKey = `trace-done-${ch}`;
      const doneUrl =
        pack.clipUrls?.[doneKey] ??
        pack.animalClipUrls?.[targetItem.animalKey] ??
        pack.cheerClipUrls?.welldone;
      const steps: {
        key: string;
        url?: string;
        segment?: { start: number; dur: number };
        kind?: "line" | "animal_sfx";
      }[] = [{ key: doneKey, ...(doneUrl ? { url: doneUrl } : {}) }];

      if (allComplete) {
        const allUrl = pack.clipUrls?.["trace-alldone"] ?? pack.cheerClipUrls?.hooray;
        steps.push({ key: "trace-alldone", ...(allUrl ? { url: allUrl } : {}) });
        timersRef.current.push(
          setTimeout(() => {
            if (sparkLayerRef.current) {
              const r = sparkLayerRef.current.getBoundingClientRect();
              spawnConfettiBurst(r.width * 0.3, r.height * 0.25, sparkLayerRef.current, "tracing-spark");
              spawnConfettiBurst(r.width * 0.7, r.height * 0.25, sparkLayerRef.current, "tracing-spark");
            }
          }, 700),
        );
      }

      // Real animal sound alone after celebration (never faked for the 7 no-sound animals)
      const animalSeg = targetItem.hasRealSound
        ? animalsSprite?.clips?.[targetItem.animalKey]
        : undefined;
      if (animalSeg && animalsSprite?.url) {
        steps.push({
          key: `sfx-${targetItem.animalKey}`,
          url: animalsSprite.url,
          segment: animalSeg,
          kind: "animal_sfx",
        });
      }

      const advanceDelay = animalSeg ? 350 : 450;
      const fallbackMs =
        (allComplete ? 10500 : 6500) + (animalSeg ? (animalSeg.dur + 4) * 1000 : 0);

      voice.playLine(steps, {
        gapMs: 80,
        fallbackMs,
        onDone: () => {
          if (!mountedRef.current) return;
          timersRef.current.push(
            setTimeout(() => {
              if (!mountedRef.current) return;
              if (allComplete) {
                doneSetRef.current = new Set();
                setDoneSet(new Set());
                setLetterIdx(0);
              } else {
                setLetterIdx((cur) => (cur + 1) % letters.length);
              }
            }, advanceDelay),
          );
        },
      });
    },
    [
      animalsSprite,
      events,
      letters,
      model.dots.length,
      pack.animalClipUrls,
      pack.cheerClipUrls,
      pack.clipUrls,
      voice,
    ],
  );

  const processTracePoint = useCallback(
    (px: number, py: number) => {
      if (letterDoneRef.current) return;

      traceTrailTo(inkRef.current, model, px, py, WRITE_ENTER_R, WRITE_EXIT_R);
      setInkPolylines(snapSegmentsToPolylines(inkRef.current.segments));

      const newlyLit = lightDotsAt(litRef.current, model.dots, px, py, WRITE_DOT_R);
      if (newlyLit > 0) {
        setLitFlags([...litRef.current]);
      }

      // Strict 96% total AND every stroke >= 85%
      const ev = evaluatePatternCompletion(litRef.current, model, true);
      strokeRatiosRef.current = ev.strokeRatios;
      if (ev.progress > progressRef.current) {
        progressRef.current = ev.progress;
        setProgress(ev.progress);
        const ms = Math.floor(ev.progress * 4);
        if (ev.progress < 0.96 && ms > lastMilestoneRef.current) {
          lastMilestoneRef.current = ms;
          voice.playPluck(ms + 2);
          if (boardRef.current && sparkLayerRef.current) {
            const r = boardRef.current.getBoundingClientRect();
            const sr = sparkLayerRef.current.getBoundingClientRect();
            spawnSparkles(
              sparkLayerRef.current,
              r.left - sr.left + (px / BOARD_SIZE) * r.width,
              r.top - sr.top + (py / BOARD_SIZE) * r.height,
              ["✨", "⭐"],
              6,
              "tracing-spark",
            );
          }
        }
      }

      if (ev.complete) {
        finishLetter(item);
      }
    },
    [finishLetter, item, model, voice],
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    cancelDemo();
    const pt = toBoardPoint(e.clientX, e.clientY);
    if (!pt) return;
    drawingRef.current = true;
    lastPtRef.current = pt;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events may not support capture
    }
    events.record({ type: "attempt", placeId: "write-letters", skillId: `write:${item.letter}` });
    processTracePoint(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return;
    const pt = toBoardPoint(e.clientX, e.clientY);
    if (!pt) return;
    const prev = lastPtRef.current ?? pt;
    for (const s of interpolateMoveSteps(prev.x, prev.y, pt.x, pt.y)) {
      processTracePoint(s.x, s.y);
    }
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
    liftSnapInk(inkRef.current);
  };

  const handleAnimalTap = () => {
    if (animalRef.current && typeof animalRef.current.animate === "function") {
      animalRef.current.animate(
        [
          { transform: `scale(${(0.86 + 0.14 * progress).toFixed(3)}) rotate(0deg)` },
          { transform: `scale(${(0.86 + 0.14 * progress + 0.12).toFixed(3)}) rotate(-4deg)` },
          { transform: `scale(${(0.86 + 0.14 * progress).toFixed(3)}) rotate(0deg)` },
        ],
        { duration: 480, easing: "ease" },
      );
    }
    const ch = item.letter.toLowerCase();
    const animalVoiceKey = `trace-animal-${ch}`;
    const animalVoiceUrl = pack.clipUrls?.[animalVoiceKey] ?? pack.animalClipUrls?.[item.animalKey];
    const seq: {
      key: string;
      url?: string;
      segment?: { start: number; dur: number };
      kind?: "line" | "animal_sfx";
    }[] = [{ key: animalVoiceKey, ...(animalVoiceUrl ? { url: animalVoiceUrl } : {}) }];

    const animalSeg = item.hasRealSound ? animalsSprite?.clips?.[item.animalKey] : undefined;
    if (animalSeg && animalsSprite?.url) {
      seq.push({
        key: `sfx-${item.animalKey}`,
        url: animalsSprite.url,
        segment: animalSeg,
        kind: "animal_sfx",
      });
    }
    voice.playLine(seq, { gapMs: 80 });
  };

  const handlePrev = () => {
    voice.playPluck(2);
    setLetterIdx((cur) => (cur + 25) % letters.length);
  };

  const handleNext = () => {
    voice.playPluck(5);
    setLetterIdx((cur) => (cur + 1) % letters.length);
  };

  const handleReplay = () => {
    voice.playPluck(6);
    if (litRef.current.some(Boolean)) {
      runDemo();
    } else {
      speakPromptAndArmDemo(false, item);
    }
  };

  const handleHome = () => {
    stopAllPlaceActivity();
    onGoHome();
  };

  useEffect(() => {
    const win = window as unknown as { __ALW_WRITE__?: WriteDiagApi };
    win.__ALW_WRITE__ = {
      getLetterIndex: () => letterIdxRef.current,
      getLetter: () => letters[letterIdxRef.current]?.letter ?? "",
      getProgress: () => progressRef.current,
      isDone: () => letterDoneRef.current,
      isDemoActive: () => demoRafRef.current !== null,
      getStrokeRatios: () => strokeRatiosRef.current,
      getMissingVoiceCount: () => voice.getMissingKeys().length,
      getStopCount: () => stopCountRef.current,
    };
    return () => {
      delete win.__ALW_WRITE__;
    };
  }, [letters, voice]);

  const startDot = model.dots[0] ?? { x: 50, y: 14 };
  const animalFilter = `saturate(${(0.25 + 0.75 * progress).toFixed(2)}) opacity(${(0.55 + 0.45 * progress).toFixed(2)})`;
  const animalScale = `scale(${(0.86 + 0.14 * progress).toFixed(3)})`;

  const voiceNotice =
    voiceStatus === "error"
      ? (voiceError ?? "Voice couldn't load.")
      : missingCount > 0
        ? "Letter voice clips aren't ready yet."
        : null;

  return (
    <main
      className="write-scene"
      style={{ "--write-color": item.color } as React.CSSProperties}
      data-letter={item.letter}
      data-animal={item.animalKey}
      data-done={String(letterDone)}
      aria-label="Write Letters"
    >
      <button
        type="button"
        className="write-home-btn"
        data-testid="place-home-button"
        aria-label="Home"
        onClick={handleHome}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" fill="currentColor" />
        </svg>
      </button>

      <div className="write-progress" aria-label="Alphabet progress">
        {letters.map((l, idx) => (
          <span
            key={l.letter}
            data-testid={`write-dot-${l.letter}`}
            className={[
              "write-progress-dot",
              doneSet.has(l.letter) ? "done" : "",
              idx === letterIdx ? "now" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        ))}
      </div>

      <div className="write-main">
        <div
          ref={boardRef}
          className={`write-board${letterDone ? " done" : ""}`}
          data-testid="write-board"
        >
          <button
            type="button"
            className="write-letter-chip"
            data-testid="write-letter-chip"
            aria-label={`Hear letter ${item.letter}`}
            onClick={handleReplay}
          >
            {item.letter}
          </button>

          <svg
            className="lines-svg"
            viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
            data-testid="write-svg"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <line x1="6" y1="14" x2="94" y2="14" stroke="#DCE9F2" strokeWidth="0.55" />
            <line
              x1="6"
              y1="50"
              x2="94"
              y2="50"
              stroke="#F6D9C8"
              strokeWidth="0.55"
              strokeDasharray="2.2 2.2"
            />
            <line x1="6" y1="86" x2="94" y2="86" stroke="#DCE9F2" strokeWidth="0.55" />

            {item.strokes.map((d, idx) => (
              <path key={idx} d={d} className="write-guide-bg" />
            ))}

            {demoState.trails.map((pts, idx) => (
              <polyline key={idx} points={pts} className="demo-trail" />
            ))}

            {model.dots.map((d) => (
              <circle
                key={d.globalIndex}
                cx={d.x}
                cy={d.y}
                r="1.6"
                className={`trace-dot${litFlags[d.globalIndex] ? " lit" : ""}`}
              />
            ))}

            {inkPolylines.map((pts, idx) => (
              <polyline key={idx} points={pts} className="write-trail" data-testid="write-ink" />
            ))}

            <circle cx={startDot.x} cy={startDot.y} r="3.1" className="write-start-dot" />

            {demoState.active && (
              <circle cx={demoState.x} cy={demoState.y} r="3.4" className="demo-dot" />
            )}
          </svg>
        </div>

        <div className="write-side">
          <button
            ref={animalRef}
            type="button"
            className={`write-animal-btn${animalBounce ? " bounce" : ""}`}
            style={{ filter: animalFilter, transform: animalScale }}
            data-testid="write-animal-button"
            aria-label={`${item.letter} is for ${item.animalName}`}
            onClick={handleAnimalTap}
          >
            <span className="write-animal-art">
              <TracingArt artKey={item.animalKey} />
            </span>
            <span className="write-animal-badge" aria-hidden="true">
              {item.letter}
            </span>
          </button>

          <div className="write-controls">
            <button
              type="button"
              className="write-ctrl-btn"
              data-testid="write-prev-button"
              aria-label="Previous letter"
              onClick={handlePrev}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="write-ctrl-btn"
              data-testid="write-replay-button"
              aria-label="Show demo"
              onClick={handleReplay}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 20l4.5-1 10-10-3.5-3.5-10 10zM13.5 6.5l4 4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="write-ctrl-btn"
              data-testid="write-next-button"
              aria-label="Next letter"
              onClick={handleNext}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div ref={sparkLayerRef} className="tracing-confetti-layer" aria-hidden="true" />

      <VoiceStatusPill
        message={voiceNotice}
        onRetry={() => {
          voice.clearMissingKeys();
          setMissingCount(0);
          onRetryVoice?.();
          speakPromptAndArmDemo(false, item);
        }}
        testId="write-voice-retry"
      />
    </main>
  );
}
