import { SIMPLE_LINES_STEPS, WRITE_LETTERS_ITEMS } from "@alw/shared";
import { describe, expect, it } from "vitest";
import {
  computePhonemeSliceSec,
  evaluateSliderLetters,
  findSettledLetterIndex,
  getDotPos,
  rdMagnet,
} from "./readWordsMath.ts";
import {
  buildConnectModel,
  buildDemoTimeline,
  buildTraceModel,
  computeStrokePrefixRatio,
  createConnectState,
  createSnapInkState,
  evaluatePatternCompletion,
  interpolateMoveSteps,
  lightDotsAt,
  parseSvgPathToPolylines,
  sampleDemoTimeline,
  traceTrailTo,
  updateConnectState,
} from "./tracingEngine.ts";

describe("tracingEngine geometry, snap ink, and completion", () => {
  it("parses all 7 simple Lines steps and all 26 Write Letters SVG paths cleanly", () => {
    for (const step of SIMPLE_LINES_STEPS) {
      if (step.kind === "pattern" && step.path) {
        const polys = parseSvgPathToPolylines(step.path);
        expect(polys.length).toBeGreaterThanOrEqual(1);
        expect(polys[0]!.length).toBeGreaterThanOrEqual(3);
      }
    }
    for (const item of WRITE_LETTERS_ITEMS) {
      const model = buildTraceModel(item.strokes, 3.4);
      expect(model.strokes.length).toBe(item.strokes.length);
      expect(model.dots.length).toBeGreaterThanOrEqual(8);
    }
  });

  it("supports connect-the-dots from either end, pauses off-line >10, never reverses, and completes at threshold", () => {
    const from: readonly [number, number] = [28, 50];
    const to: readonly [number, number] = [122, 50];
    const st = createConnectState(from, to);

    // First touch nearer right endpoint flips origin/target
    updateConnectState(st, from, to, 120, 50, true);
    expect(st.flipped).toBe(true);

    // Move partway left on line
    const r1 = updateConnectState(st, from, to, 80, 50, false);
    expect(r1.progressed).toBe(true);
    const pAfterR1 = st.progress;
    expect(pAfterR1).toBeGreaterThan(0.35);

    // Wander far off-line (>10) -> paint pauses, never goes backwards
    const rOff = updateConnectState(st, from, to, 50, 72, false);
    expect(rOff.progressed).toBe(false);
    expect(st.progress).toBe(pAfterR1);

    // Move backwards on line -> never reverses
    const rBack = updateConnectState(st, from, to, 100, 50, false);
    expect(rBack.progressed).toBe(false);
    expect(st.progress).toBe(pAfterR1);

    // Reach target within 11 units -> completes
    const rEnd = updateConnectState(st, from, to, 34, 52, false);
    expect(rEnd.justCompleted).toBe(true);
    expect(st.done).toBe(true);
    expect(st.progress).toBe(1);
  });

  it("snaps ink to track centre with hysteresis (enter 6.6, exit 9) and creates new segment on re-entry", () => {
    const model = buildConnectModel([28, 50], [122, 50], 3);
    const ink = createSnapInkState();

    // Outside enter radius (7.5 > 6.6) -> does not start ink
    expect(traceTrailTo(ink, model, 50, 57.5, 6.6, 9)).toBe(false);
    expect(ink.segments).toHaveLength(0);

    // Wobble inside corridor (y=55, dist=5 <= 6.6) -> snaps strictly to y=50
    expect(traceTrailTo(ink, model, 50, 55, 6.6, 9)).toBe(true);
    expect(ink.segments).toHaveLength(1);
    expect(ink.segments[0]![0]).toEqual({ x: 50, y: 50 });

    // Still inside exit radius (y=58, dist=8 <= 9) -> keeps drawing on track centre
    expect(traceTrailTo(ink, model, 60, 58, 6.6, 9)).toBe(true);
    expect(ink.segments[0]![1]).toEqual({ x: 60, y: 50 });

    // Exit outside radius (y=62, dist=12 > 9) -> lifts segment cleanly
    expect(traceTrailTo(ink, model, 70, 62, 6.6, 9)).toBe(false);
    expect(ink.activeSegment).toBeNull();

    // Re-enter -> fresh segment
    expect(traceTrailTo(ink, model, 80, 52, 6.6, 9)).toBe(true);
    expect(ink.segments).toHaveLength(2);
  });

  it("enforces narrow radius-5 corridor and strict 96/85 multi-stroke completion for Write Letters (A crossbar missing must NOT finish)", () => {
    const letterA = WRITE_LETTERS_ITEMS.find((l) => l.letter === "A")!;
    const model = buildTraceModel(letterA.strokes, 3.4);
    const lit = new Array<boolean>(model.dots.length).fill(false);

    // Touch beside letter (dist = 6 > 5) lights zero dots
    expect(lightDotsAt(lit, model.dots, 50 + 6, 14, 5)).toBe(0);

    // Trace ONLY stroke 0 (inverted V) completely; leave crossbar (stroke 1) unlit
    for (const d of model.strokes[0]!.dots) {
      lightDotsAt(lit, model.dots, d.x, d.y, 5);
    }
    const partial = evaluatePatternCompletion(lit, model, true);
    expect(partial.complete).toBe(false);
    expect(partial.strokeRatios[0]).toBe(1);
    expect(partial.strokeRatios[1]).toBeLessThan(0.85);

    // Now trace crossbar -> completes!
    for (const d of model.strokes[1]!.dots) {
      lightDotsAt(lit, model.dots, d.x, d.y, 5);
    }
    const done = evaluatePatternCompletion(lit, model, true);
    expect(done.complete).toBe(true);
    expect(done.progress).toBe(1);
  });

  it("evaluates plain 92%+6-chunks completion (half-trace never completes) and prefix gaps<=2", () => {
    const zigzag = SIMPLE_LINES_STEPS.find((s) => s.id === "zigzag")!;
    const model = buildTraceModel([zigzag.path!], 3.2);
    const lit = new Array<boolean>(model.dots.length).fill(false);

    // Half trace never completes
    for (let i = 0; i < Math.floor(model.dots.length / 2); i += 1) {
      lit[i] = true;
    }
    expect(evaluatePatternCompletion(lit, model, false).complete).toBe(false);

    // Prefix allows gap <= 2
    const prefixLit = new Array<boolean>(10).fill(false);
    prefixLit[0] = true;
    prefixLit[1] = true;
    // gap of 2 unlit
    prefixLit[4] = true;
    expect(computeStrokePrefixRatio(prefixLit, model.dots.slice(0, 10))).toBeCloseTo(0.5, 2);
  });

  it("interpolates fast drags every 2 units and builds Write Letters demo with 14-unit stroke gap", () => {
    const steps = interpolateMoveSteps(0, 0, 20, 0);
    expect(steps).toHaveLength(10);

    const letterA = WRITE_LETTERS_ITEMS.find((l) => l.letter === "A")!;
    const model = buildTraceModel(letterA.strokes, 3.4);
    const timeline = buildDemoTimeline(model, 14);
    const stroke0End = timeline.segments[0]!.endDist;
    const gapFrame = sampleDemoTimeline(timeline, stroke0End + 5);
    expect(gapFrame.hidden).toBe(true);
    const stroke1Start = sampleDemoTimeline(timeline, stroke0End + 15);
    expect(stroke1Start.hidden).toBe(false);
    expect(stroke1Start.strokeIndex).toBe(1);
  });
});

describe("readWordsMath magnetic dwell & hysteresis", () => {
  it("passes monotonically through every dot (i+0.5)/n and both ends", () => {
    const n = 6;
    expect(rdMagnet(0, n)).toBeCloseTo(0, 5);
    expect(rdMagnet(1, n)).toBeCloseTo(1, 5);
    for (let i = 0; i < n; i += 1) {
      const pos = getDotPos(i, n);
      expect(rdMagnet(pos, n)).toBeCloseTo(pos, 5);
    }

    let prev = -1;
    for (let k = 0; k <= 200; k += 1) {
      const val = rdMagnet(k / 200, n);
      expect(val).toBeGreaterThanOrEqual(prev);
      prev = val;
    }

    // Settled ring check
    expect(findSettledLetterIndex(getDotPos(2, n), n)).toBe(2);
    expect(findSettledLetterIndex(0, n)).toBe(-1);
  });

  it("activates letters at dotPos-0.015, drags back only below dotPos-0.06, and tightens fast sweep slices", () => {
    const n = 3;
    const init = [false, false, false];
    // Fast jump to end activates all 3 letters in order
    const jump = evaluateSliderLetters(0.99, n, init);
    expect(jump.activatedIndices).toEqual([0, 1, 2]);
    expect(jump.nextActive).toEqual([true, true, true]);

    // Small wobble just below dot 2 (0.8333 - 0.03) stays active (hysteresis!)
    const hold = evaluateSliderLetters(getDotPos(2, n) - 0.03, n, jump.nextActive);
    expect(hold.deactivatedIndices).toEqual([]);

    // Drag back below -0.06 deactivates letter 2
    const back = evaluateSliderLetters(getDotPos(2, n) - 0.07, n, jump.nextActive);
    expect(back.deactivatedIndices).toEqual([2]);

    // Slice timing: 52ms normal, 34ms if lag > 180ms
    expect(computePhonemeSliceSec(0.05)).toBe(0.052);
    expect(computePhonemeSliceSec(0.25)).toBe(0.034);
  });
});
