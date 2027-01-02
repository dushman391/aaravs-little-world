import type { LinesPatternStep, LinesPatternsPack } from "@alw/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AudioSequencer } from "../audio/AudioSequencer.ts";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";
import { spawnConfettiBurst, spawnSparkles } from "./effects.ts";
import { RecordedVoiceEngine } from "./tracing/recordedAudio.ts";
import {
  buildConnectModel,
  buildDemoTimeline,
  buildTraceModel,
  computeStrokePrefixRatio,
  createConnectState,
  createSnapInkState,
  evaluatePatternCompletion,
  interpolateMoveSteps,
  liftSnapInk,
  lightDotsAt,
  resetSnapInk,
  sampleDemoTimeline,
  snapSegmentsToPolylines,
  traceTrailTo,
  updateConnectState,
} from "./tracing/tracingEngine.ts";
import { VoiceStatusPill } from "./tracing/VoiceStatusPill.tsx";
import "./tracing/tracing.css";

interface LinesPatternsPlaceProps {
  readonly pack: LinesPatternsPack;
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly voiceStatus?: "loading" | "ready" | "error";
  readonly voiceError?: string | null;
  readonly onRetryVoice?: () => void;
  readonly onGoHome: () => void;
}

const BOARD_W = 150;
const BOARD_H = 100;
const CONNECT_ENTER_R = 6.6;
const CONNECT_EXIT_R = 9;
const PATTERN_DOT_R = 6.6;

interface LinesDiagApi {
  getStepIndex: () => number;
  getStepId: () => string;
  getProgress: () => number;
  isDone: () => boolean;
  isDemoActive: () => boolean;
  getInkPolylines: () => readonly string[];
  getStopCount: () => number;
  getMissingVoiceCount: () => number;
  getPraiseText: () => string;
}

function getDemoSpeed(step: LinesPatternStep, totalLen: number): number {
  if (step.kind === "connect") return 58;
  return Math.min(105, Math.max(50, totalLen / 4.5));
}

export function LinesPatternsPlace({
  pack,
  audio,
  events,
  voiceStatus = "ready",
  voiceError = null,
  onRetryVoice,
  onGoHome,
}: LinesPatternsPlaceProps) {
  const steps = pack.steps;
  const [stepIdx, setStepIdx] = useState(0);
  const [doneSet, setDoneSet] = useState<ReadonlySet<string>>(() => new Set());
  const [litFlags, setLitFlags] = useState<boolean[]>([]);
  const [inkPolylines, setInkPolylines] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [connectFlipped, setConnectFlipped] = useState(false);
  const [stepDone, setStepDone] = useState(false);
  const [demoState, setDemoState] = useState<{
    active: boolean;
    x: number;
    y: number;
    trail: string;
  }>({ active: false, x: 0, y: 0, trail: "" });
  const [missingCount, setMissingCount] = useState(0);

  const step = steps[stepIdx] ?? steps[0]!;
  const sceneRef = useRef<HTMLElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const sparkLayerRef = useRef<HTMLDivElement | null>(null);
  const inkRef = useRef(createSnapInkState());
  const litRef = useRef<boolean[]>([]);
  const connectRef = useRef(
    step.from && step.to ? createConnectState(step.from, step.to) : null,
  );
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const lastMilestoneRef = useRef(0);
  const progressRef = useRef(0);
  const stepDoneRef = useRef(false);
  const stepIdxRef = useRef(0);
  const doneSetRef = useRef<Set<string>>(new Set());
  const firstEntryRef = useRef(true);
  const demoTokenRef = useRef(0);
  const demoRafRef = useRef<number | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const mountedRef = useRef(true);
  const openTsRef = useRef(Date.now());
  const stopCountRef = useRef(0);

  stepIdxRef.current = stepIdx;

  const model = useMemo(() => {
    if (step.kind === "connect" && step.from && step.to) {
      return buildConnectModel(step.from, step.to, 3);
    }
    return buildTraceModel(step.path ? [step.path] : [], 3.2);
  }, [step]);

  const timeline = useMemo(() => buildDemoTimeline(model, 0), [model]);

  const voice = useMemo(
    () =>
      new RecordedVoiceEngine({
        isMuted: () => audio.isMuted(),
        onGlobalStop: () => {
          stopCountRef.current += 1;
          audio.stopAll();
        },
        onMissingClip: () => {
          if (mountedRef.current) {
            setMissingCount((c) => c + 1);
          }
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
    setDemoState({ active: false, x: 0, y: 0, trail: "" });
  }, []);

  const stopAllPlaceActivity = useCallback(() => {
    cancelDemo();
    clearTimers();
    voice.stopAll();
  }, [cancelDemo, clearTimers, voice]);

  const scheduleIdleDemoRef = useRef<() => void>(() => {});
  const runDemo = useCallback(() => {
    if (!mountedRef.current || drawingRef.current || stepDoneRef.current) return;
    if (progressRef.current > 0 || litRef.current.some(Boolean)) return;

    cancelDemo();
    const myToken = demoTokenRef.current;
    const speed = getDemoSpeed(step, timeline.totalDist);
    const startTs = performance.now();

    const tick = (now: number) => {
      if (myToken !== demoTokenRef.current || !mountedRef.current) return;
      const dist = ((now - startTs) / 1000) * speed;
      const frame = sampleDemoTimeline(timeline, dist);
      const trail = frame.trail.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      setDemoState({ active: !frame.hidden, x: frame.x, y: frame.y, trail });

      if (!frame.finished) {
        demoRafRef.current = requestAnimationFrame(tick);
      } else {
        demoRafRef.current = null;
        const restTimer = setTimeout(() => {
          if (myToken !== demoTokenRef.current || !mountedRef.current) return;
          setDemoState({ active: false, x: 0, y: 0, trail: "" });
          const idleTimer = setTimeout(() => {
            if (myToken !== demoTokenRef.current || !mountedRef.current) return;
            scheduleIdleDemoRef.current();
          }, 9000);
          timersRef.current.push(idleTimer);
        }, 650);
        timersRef.current.push(restTimer);
      }
    };

    demoRafRef.current = requestAnimationFrame(tick);
  }, [cancelDemo, step, timeline]);

  scheduleIdleDemoRef.current = runDemo;

  const speakPromptAndArmDemo = useCallback(
    (isFirstEntry: boolean, targetStep: LinesPatternStep) => {
      cancelDemo();
      const clips: { key: string; url?: string }[] = [];
      if (isFirstEntry) {
        const hiUrl = pack.clipUrls?.["lines-hi"];
        clips.push({ key: "lines-hi", ...(hiUrl ? { url: hiUrl } : {}) });
      }
      const promptKey = `lines-prompt-${targetStep.id}`;
      const promptUrl = pack.clipUrls?.[promptKey];
      clips.push({ key: promptKey, ...(promptUrl ? { url: promptUrl } : {}) });

      const fallbackMs = isFirstEntry ? 13000 : 7000;
      voice.playLine(clips, {
        fallbackMs,
        onDone: () => {
          if (!mountedRef.current) return;
          const afterTimer = setTimeout(() => {
            if (mountedRef.current) runDemo();
          }, 350);
          timersRef.current.push(afterTimer);
        },
      });
    },
    [cancelDemo, pack.clipUrls, runDemo, voice],
  );

  // Toggle body.lines-open & lifecycle cleanup
  useEffect(() => {
    mountedRef.current = true;
    openTsRef.current = Date.now();
    document.body.classList.add("lines-open");
    events.record({ type: "place_open", placeId: "lines-patterns" });

    return () => {
      mountedRef.current = false;
      document.body.classList.remove("lines-open");
      stopAllPlaceActivity();
      events.record({
        type: "place_close",
        placeId: "lines-patterns",
        durationMs: Math.max(0, Date.now() - openTsRef.current),
      });
    };
  }, [events, stopAllPlaceActivity]);

  // Reset board whenever step changes
  useEffect(() => {
    clearTimers();
    cancelDemo();
    resetSnapInk(inkRef.current);
    const freshLit = new Array<boolean>(model.dots.length).fill(false);
    litRef.current = freshLit;
    connectRef.current = step.from && step.to ? createConnectState(step.from, step.to) : null;
    drawingRef.current = false;
    lastPtRef.current = null;
    lastMilestoneRef.current = 0;
    progressRef.current = 0;
    stepDoneRef.current = false;
    setLitFlags(freshLit);
    setInkPolylines([]);
    setProgress(0);
    setConnectFlipped(false);
    setStepDone(false);

    const isFirst = firstEntryRef.current;
    firstEntryRef.current = false;
    speakPromptAndArmDemo(isFirst, step);
  }, [cancelDemo, clearTimers, model, speakPromptAndArmDemo, step]);

  // Stop audio immediately if global mute turns on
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
      x: ((clientX - rect.left) / rect.width) * BOARD_W,
      y: ((clientY - rect.top) / rect.height) * BOARD_H,
    };
  };

  const finishStep = useCallback(
    (targetStep: LinesPatternStep) => {
      if (stepDoneRef.current) return;
      stepDoneRef.current = true;
      setStepDone(true);
      progressRef.current = 1;
      setProgress(1);
      const allLit = new Array<boolean>(model.dots.length).fill(true);
      litRef.current = allLit;
      setLitFlags(allLit);

      const nextDone = new Set(doneSetRef.current);
      nextDone.add(targetStep.id);
      doneSetRef.current = nextDone;
      setDoneSet(nextDone);

      const allComplete = steps.every((s) => nextDone.has(s.id));
      events.record({
        type: "success",
        placeId: "lines-patterns",
        skillId: `lines:${targetStep.id}`,
      });

      const layer = sparkLayerRef.current;
      if (layer) {
        const rect = layer.getBoundingClientRect();
        spawnConfettiBurst(rect.width / 2, rect.height / 2, layer, "tracing-spark");
      }

      voice.playPluck(5);
      timersRef.current.push(setTimeout(() => voice.playPluck(7), 180));

      const doneKey = `lines-done-${targetStep.id}`;
      const doneUrl =
        pack.clipUrls?.[doneKey] ??
        pack.cheerClipUrls?.welldone ??
        pack.cheerClipUrls?.greatjob;
      const seqClips: { key: string; url?: string }[] = [
        { key: doneKey, ...(doneUrl ? { url: doneUrl } : {}) },
      ];
      if (allComplete) {
        const allUrl = pack.clipUrls?.["lines-alldone"] ?? pack.cheerClipUrls?.hooray;
        seqClips.push({ key: "lines-alldone", ...(allUrl ? { url: allUrl } : {}) });
        timersRef.current.push(
          setTimeout(() => {
            if (sparkLayerRef.current) {
              const r = sparkLayerRef.current.getBoundingClientRect();
              spawnConfettiBurst(r.width * 0.3, r.height * 0.25, sparkLayerRef.current, "tracing-spark");
              spawnConfettiBurst(r.width * 0.7, r.height * 0.25, sparkLayerRef.current, "tracing-spark");
            }
          }, 650),
        );
      }

      const fallbackMs = allComplete ? 10500 : 6500;
      voice.playLine(seqClips, {
        fallbackMs,
        onDone: () => {
          if (!mountedRef.current) return;
          timersRef.current.push(
            setTimeout(() => {
              if (!mountedRef.current) return;
              if (allComplete) {
                doneSetRef.current = new Set();
                setDoneSet(new Set());
                setStepIdx(0);
              } else {
                setStepIdx((cur) => (cur + 1) % steps.length);
              }
            }, 350),
          );
        },
      });
    },
    [events, model.dots.length, pack.cheerClipUrls, pack.clipUrls, steps, voice],
  );

  const processTracePoint = useCallback(
    (px: number, py: number, isFirstTouch: boolean) => {
      if (stepDoneRef.current) return;

      traceTrailTo(inkRef.current, model, px, py, CONNECT_ENTER_R, CONNECT_EXIT_R);
      setInkPolylines(snapSegmentsToPolylines(inkRef.current.segments));

      if (step.kind === "connect" && step.from && step.to && connectRef.current) {
        const res = updateConnectState(
          connectRef.current,
          step.from,
          step.to,
          px,
          py,
          isFirstTouch,
        );
        setConnectFlipped(connectRef.current.flipped);
        if (res.progressed) {
          progressRef.current = connectRef.current.progress;
          setProgress(connectRef.current.progress);
          const ms = Math.floor(connectRef.current.progress * 4);
          if (connectRef.current.progress < 0.95 && ms > lastMilestoneRef.current) {
            lastMilestoneRef.current = ms;
            voice.playPluck(ms + 2);
            const board = boardRef.current;
            if (board && sparkLayerRef.current) {
              const r = board.getBoundingClientRect();
              spawnSparkles(
                sparkLayerRef.current,
                (px / BOARD_W) * r.width,
                (py / BOARD_H) * r.height,
                ["✨", "⭐"],
                6,
                "tracing-spark",
              );
            }
          }
        }
        if (res.justCompleted) {
          finishStep(step);
        }
        return;
      }

      const newlyLit = lightDotsAt(litRef.current, model.dots, px, py, PATTERN_DOT_R);
      if (newlyLit > 0) {
        setLitFlags([...litRef.current]);
      }
      const ev = evaluatePatternCompletion(
        litRef.current,
        model,
        Boolean(step.strictCompletion),
      );
      if (ev.progress > progressRef.current) {
        progressRef.current = ev.progress;
        setProgress(ev.progress);
        const ms = Math.floor(ev.progress * 4);
        if (ev.progress < 0.95 && ms > lastMilestoneRef.current) {
          lastMilestoneRef.current = ms;
          voice.playPluck(ms + 2);
          const board = boardRef.current;
          if (board && sparkLayerRef.current) {
            const r = board.getBoundingClientRect();
            spawnSparkles(
              sparkLayerRef.current,
              (px / BOARD_W) * r.width,
              (py / BOARD_H) * r.height,
              ["✨", "⭐"],
              6,
              "tracing-spark",
            );
          }
        }
      }
      if (ev.complete) {
        finishStep(step);
      }
    },
    [finishStep, model, step, voice],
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
    events.record({ type: "attempt", placeId: "lines-patterns", skillId: `lines:${step.id}` });
    processTracePoint(pt.x, pt.y, true);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return;
    const pt = toBoardPoint(e.clientX, e.clientY);
    if (!pt) return;
    const prev = lastPtRef.current ?? pt;
    const subSteps = interpolateMoveSteps(prev.x, prev.y, pt.x, pt.y);
    for (const s of subSteps) {
      processTracePoint(s.x, s.y, false);
    }
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
    liftSnapInk(inkRef.current);
  };

  const handlePrev = () => {
    voice.playPluck(2);
    setStepIdx((cur) => (cur + steps.length - 1) % steps.length);
  };

  const handleNext = () => {
    voice.playPluck(5);
    setStepIdx((cur) => (cur + 1) % steps.length);
  };

  const handleReplay = () => {
    voice.playPluck(6);
    if (stepDoneRef.current) {
      const doneKey = `lines-done-${step.id}`;
      const doneUrl = pack.clipUrls?.[doneKey] ?? pack.cheerClipUrls?.welldone;
      voice.playLine([{ key: doneKey, ...(doneUrl ? { url: doneUrl } : {}) }]);
      return;
    }
    if (progressRef.current > 0) {
      runDemo();
    } else {
      speakPromptAndArmDemo(false, step);
    }
  };

  const handleHome = () => {
    voice.playPluck(3);
    stopAllPlaceActivity();
    onGoHome();
  };

  // Expose lightweight diag API for Playwright E2E checks
  useEffect(() => {
    const win = window as unknown as { __ALW_LINES__?: LinesDiagApi };
    win.__ALW_LINES__ = {
      getStepIndex: () => stepIdxRef.current,
      getStepId: () => steps[stepIdxRef.current]?.id ?? "",
      getProgress: () => progressRef.current,
      isDone: () => stepDoneRef.current,
      isDemoActive: () => demoRafRef.current !== null,
      getInkPolylines: () => snapSegmentsToPolylines(inkRef.current.segments),
      getStopCount: () => stopCountRef.current,
      getMissingVoiceCount: () => voice.getMissingKeys().length,
      getPraiseText: () => steps[stepIdxRef.current]?.praiseText ?? "",
    };
    return () => {
      delete win.__ALW_LINES__;
    };
  }, [steps, voice]);

  const paintRatio =
    step.kind === "connect"
      ? progress
      : computeStrokePrefixRatio(litFlags, model.strokes[0]?.dots ?? []);
  const startEndPts =
    step.kind === "connect" && step.from && step.to
      ? connectFlipped
        ? { start: step.to, end: step.from }
        : { start: step.from, end: step.to }
      : {
          start: model.dots[0]
            ? ([model.dots[0].x, model.dots[0].y] as const)
            : ([16, 68] as const),
          end: model.dots.length > 0
            ? ([model.dots[model.dots.length - 1]!.x, model.dots[model.dots.length - 1]!.y] as const)
            : ([134, 68] as const),
        };
  const connectPathD = `M${startEndPts.start[0]} ${startEndPts.start[1]} L${startEndPts.end[0]} ${startEndPts.end[1]}`;
  const paintedPathD = step.kind === "connect" ? connectPathD : (step.path ?? "");

  const voiceNotice =
    voiceStatus === "error"
      ? (voiceError ?? "Voice couldn't load.")
      : missingCount > 0
        ? "Tracing voice clips aren't ready yet."
        : null;

  return (
    <main
      ref={sceneRef}
      className="lines-scene"
      style={{ "--lines-color": step.color } as React.CSSProperties}
      data-step-id={step.id}
      data-done={String(stepDone)}
      data-praise={stepDone ? step.praiseText : ""}
      aria-label="Lines & Patterns"
    >
      <div className="lines-progress" aria-label="Tracing progress">
        {steps.map((item, idx) => (
          <span
            key={item.id}
            data-testid={`lines-dot-${item.id}`}
            className={[
              "lines-progress-dot",
              doneSet.has(item.id) ? "done" : "",
              idx === stepIdx ? "now" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        ))}
      </div>

      <div
        ref={boardRef}
        className={`lines-board${stepDone ? " done" : ""}`}
        data-testid="lines-board"
      >
        <svg
          className="lines-svg"
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          data-testid="lines-svg"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* Ruled guides */}
          <line x1="6" y1="18" x2="144" y2="18" stroke="#DCE9F2" strokeWidth="0.55" />
          <line
            x1="6"
            y1="50"
            x2="144"
            y2="50"
            stroke="#F6D9C8"
            strokeWidth="0.55"
            strokeDasharray="2.2 2.2"
          />
          <line x1="6" y1="82" x2="144" y2="82" stroke="#DCE9F2" strokeWidth="0.55" />

          {/* Soft corridor + center dots */}
          {step.kind === "connect" ? (
            <>
              <path d={connectPathD} className="lines-guide-soft" />
              <path d={connectPathD} className="lines-connect-dash" />
            </>
          ) : (
            <>
              <path d={step.path ?? ""} className="lines-guide-soft" />
              <path d={step.path ?? ""} className="lines-guide-dots" />
            </>
          )}

          {/* Painted prefix progress */}
          <path
            d={paintedPathD}
            className="lines-painted"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={String(100 - 100 * paintRatio)}
          />

          {/* Sample dots (patterns only visually prominent; connect shows softly) */}
          {step.kind === "pattern" &&
            model.dots.map((d) => (
              <circle
                key={d.globalIndex}
                cx={d.x}
                cy={d.y}
                r="1.5"
                className={`trace-dot${litFlags[d.globalIndex] ? " lit" : ""}`}
              />
            ))}

          {/* Child snapped ink trail */}
          {inkPolylines.map((pts, idx) => (
            <polyline key={idx} points={pts} className="write-trail" data-testid="lines-ink" />
          ))}

          {/* Golden demo trail */}
          {demoState.trail && <polyline points={demoState.trail} className="demo-trail" />}

          {/* Start & end dots */}
          {step.kind === "connect" ? (
            <>
              <circle
                cx={startEndPts.start[0]}
                cy={startEndPts.start[1]}
                r="10.4"
                className="trace-start-ring"
              />
              <circle
                cx={startEndPts.start[0]}
                cy={startEndPts.start[1]}
                r="6.8"
                fill={step.color}
                stroke="#fff"
                strokeWidth="2"
              />
              <circle
                cx={startEndPts.start[0]}
                cy={startEndPts.start[1]}
                r="2.4"
                fill="#fff"
              />
              <circle
                cx={startEndPts.end[0]}
                cy={startEndPts.end[1]}
                r="6.8"
                fill={step.color}
                stroke="#fff"
                strokeWidth="2"
                className="trace-partner-pulse"
              />
            </>
          ) : (
            <>
              <circle
                cx={startEndPts.start[0]}
                cy={startEndPts.start[1]}
                r="9.4"
                className="trace-start-ring"
              />
              <circle
                cx={startEndPts.start[0]}
                cy={startEndPts.start[1]}
                r="5.8"
                fill={step.color}
                stroke="#fff"
                strokeWidth="1.6"
              />
              <circle
                cx={startEndPts.end[0]}
                cy={startEndPts.end[1]}
                r="4.6"
                fill={step.color}
                stroke="#fff"
                strokeWidth="1.4"
                className="trace-partner-pulse"
              />
            </>
          )}

          {/* Golden demo dot */}
          {demoState.active && (
            <circle cx={demoState.x} cy={demoState.y} r="3.6" className="demo-dot" />
          )}
        </svg>

        <div ref={sparkLayerRef} className="tracing-confetti-layer" aria-hidden="true" />
      </div>

      <div className="lines-controls">
        <button
          type="button"
          className="lines-ctrl-btn lines-ctrl-btn--prev"
          data-testid="lines-prev-button"
          aria-label="Previous pattern"
          onClick={handlePrev}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          className="lines-ctrl-btn lines-ctrl-btn--next"
          data-testid="lines-next-button"
          aria-label="Next pattern"
          onClick={handleNext}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          className="lines-ctrl-btn lines-ctrl-btn--home"
          data-testid="place-home-button"
          aria-label="Home"
          onClick={handleHome}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          className="lines-ctrl-btn lines-ctrl-btn--replay"
          data-testid="lines-replay-button"
          aria-label="Show demo again"
          onClick={handleReplay}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12a8 8 0 1 1 2.3 5.7M4 12V7m0 5h5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <VoiceStatusPill
        message={voiceNotice}
        onRetry={() => {
          voice.clearMissingKeys();
          setMissingCount(0);
          onRetryVoice?.();
          speakPromptAndArmDemo(false, step);
        }}
        testId="lines-voice-retry"
      />
    </main>
  );
}
