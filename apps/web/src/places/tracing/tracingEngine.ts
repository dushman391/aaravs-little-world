export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface SampleDot {
  readonly x: number;
  readonly y: number;
  readonly strokeIndex: number;
  readonly localIndex: number;
  readonly globalIndex: number;
  readonly arcLength: number;
}

export interface GuideSegment {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly strokeIndex: number;
}

export interface SampledStroke {
  readonly points: readonly Point2D[];
  readonly dots: readonly SampleDot[];
  readonly length: number;
  readonly pathData: string;
}

export interface TraceModel {
  readonly strokes: readonly SampledStroke[];
  readonly dots: readonly SampleDot[];
  readonly segments: readonly GuideSegment[];
  readonly totalLength: number;
}

export interface ProjectionResult {
  readonly x: number;
  readonly y: number;
  readonly t: number;
  readonly dist: number;
  readonly distSq: number;
}

export interface SnapInkState {
  activeStrokeIndex: number | null;
  activeSegment: Point2D[] | null;
  segments: Point2D[][];
  lastX: number | null;
  lastY: number | null;
}

export interface ConnectState {
  origin: Point2D;
  target: Point2D;
  flipped: boolean;
  progress: number;
  done: boolean;
}

const TOKEN_RE = /[MLHVQZmlhvqz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g;

function distBetween(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Pure SVG path parser supporting M/L/H/V/Q/Z (and relative variants).
 * Avoids DOM getTotalLength() so geometry runs identically in Node tests and browsers.
 */
export function parseSvgPathToPolylines(d: string): Point2D[][] {
  const tokens = d.match(TOKEN_RE);
  if (!tokens) return [];

  const subpaths: Point2D[][] = [];
  let current: Point2D[] = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let i = 0;
  let cmd = "";

  const isCmd = (tok: string): boolean => /^[MLHVQZmlhvqz]$/.test(tok);
  const nextNum = (): number => Number.parseFloat(tokens[i++] ?? "0");

  while (i < tokens.length) {
    if (isCmd(tokens[i]!)) {
      cmd = tokens[i++]!;
    }
    switch (cmd) {
      case "M":
      case "m": {
        const x = nextNum();
        const y = nextNum();
        const nx = cmd === "m" ? cx + x : x;
        const ny = cmd === "m" ? cy + y : y;
        if (current.length > 0) subpaths.push(current);
        current = [{ x: nx, y: ny }];
        cx = nx;
        cy = ny;
        sx = nx;
        sy = ny;
        cmd = cmd === "m" ? "l" : "L";
        break;
      }
      case "L":
      case "l": {
        const x = nextNum();
        const y = nextNum();
        const nx = cmd === "l" ? cx + x : x;
        const ny = cmd === "l" ? cy + y : y;
        current.push({ x: nx, y: ny });
        cx = nx;
        cy = ny;
        break;
      }
      case "H":
      case "h": {
        const x = nextNum();
        const nx = cmd === "h" ? cx + x : x;
        current.push({ x: nx, y: cy });
        cx = nx;
        break;
      }
      case "V":
      case "v": {
        const y = nextNum();
        const ny = cmd === "v" ? cy + y : y;
        current.push({ x: cx, y: ny });
        cy = ny;
        break;
      }
      case "Q":
      case "q": {
        const x1 = nextNum();
        const y1 = nextNum();
        const x = nextNum();
        const y = nextNum();
        const cpx = cmd === "q" ? cx + x1 : x1;
        const cpy = cmd === "q" ? cy + y1 : y1;
        const ex = cmd === "q" ? cx + x : x;
        const ey = cmd === "q" ? cy + y : y;
        const approxLen =
          Math.hypot(cpx - cx, cpy - cy) + Math.hypot(ex - cpx, ey - cpy);
        const subdivs = Math.max(10, Math.ceil(approxLen / 2.2));
        for (let k = 1; k <= subdivs; k += 1) {
          const t = k / subdivs;
          const u = 1 - t;
          current.push({
            x: u * u * cx + 2 * u * t * cpx + t * t * ex,
            y: u * u * cy + 2 * u * t * cpy + t * t * ey,
          });
        }
        cx = ex;
        cy = ey;
        break;
      }
      case "Z":
      case "z": {
        if (current.length > 0 && (cx !== sx || cy !== sy)) {
          current.push({ x: sx, y: sy });
        }
        cx = sx;
        cy = sy;
        cmd = "";
        break;
      }
      default:
        i += 1;
        break;
    }
  }

  if (current.length > 0) subpaths.push(current);
  return subpaths;
}

function polylineLength(pts: readonly Point2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i += 1) {
    len += distBetween(pts[i - 1]!, pts[i]!);
  }
  return len;
}

function samplePolylineAtSpacing(
  pts: readonly Point2D[],
  spacing: number,
): { points: Point2D[]; length: number } {
  if (pts.length === 0) return { points: [], length: 0 };
  const totalLen = polylineLength(pts);
  const steps = Math.max(2, Math.round(totalLen / spacing));
  if (pts.length === 1 || totalLen === 0) {
    return { points: [{ x: pts[0]!.x, y: pts[0]!.y }], length: 0 };
  }

  const sampled: Point2D[] = [];
  let segIdx = 0;
  let segStartDist = 0;
  let segLen = distBetween(pts[0]!, pts[1]!);

  for (let s = 0; s <= steps; s += 1) {
    const targetDist = (s / steps) * totalLen;
    while (segIdx < pts.length - 2 && segStartDist + segLen < targetDist) {
      segStartDist += segLen;
      segIdx += 1;
      segLen = distBetween(pts[segIdx]!, pts[segIdx + 1]!);
    }
    const localT = segLen > 0 ? Math.min(1, Math.max(0, (targetDist - segStartDist) / segLen)) : 0;
    const a = pts[segIdx]!;
    const b = pts[segIdx + 1] ?? a;
    sampled.push({
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT,
    });
  }

  return { points: sampled, length: totalLen };
}

export function buildTraceModel(
  strokePaths: readonly string[],
  sampleSpacing: number,
): TraceModel {
  const strokes: SampledStroke[] = [];
  const allDots: SampleDot[] = [];
  const segments: GuideSegment[] = [];
  let totalLength = 0;

  strokePaths.forEach((pathData, strokeIndex) => {
    const polylines = parseSvgPathToPolylines(pathData);
    const merged: Point2D[] = [];
    for (const poly of polylines) {
      for (const p of poly) {
        if (
          merged.length === 0 ||
          distBetween(merged[merged.length - 1]!, p) > 0.001
        ) {
          merged.push(p);
        }
      }
    }

    const { points, length } = samplePolylineAtSpacing(merged, sampleSpacing);
    const strokeDots: SampleDot[] = [];
    let arc = 0;
    points.forEach((pt, localIndex) => {
      if (localIndex > 0) {
        arc += distBetween(points[localIndex - 1]!, pt);
      }
      const dot: SampleDot = {
        x: pt.x,
        y: pt.y,
        strokeIndex,
        localIndex,
        globalIndex: allDots.length,
        arcLength: totalLength + arc,
      };
      strokeDots.push(dot);
      allDots.push(dot);
    });

    for (let i = 1; i < merged.length; i += 1) {
      const a = merged[i - 1]!;
      const b = merged[i]!;
      segments.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, strokeIndex });
    }

    strokes.push({ points, dots: strokeDots, length, pathData });
    totalLength += length;
  });

  return { strokes, dots: allDots, segments, totalLength };
}

export function buildConnectModel(
  from: readonly [number, number],
  to: readonly [number, number],
  sampleSpacing = 3,
): TraceModel {
  const pathData = `M${from[0]} ${from[1]} L${to[0]} ${to[1]}`;
  return buildTraceModel([pathData], sampleSpacing);
}

export function projectPointToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): ProjectionResult {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq)) : 0;
  const x = ax + dx * t;
  const y = ay + dy * t;
  const distSq = (px - x) * (px - x) + (py - y) * (py - y);
  return { x, y, t, dist: Math.sqrt(distSq), distSq };
}

export function createSnapInkState(): SnapInkState {
  return {
    activeStrokeIndex: null,
    activeSegment: null,
    segments: [],
    lastX: null,
    lastY: null,
  };
}

export function resetSnapInk(state: SnapInkState): void {
  state.activeStrokeIndex = null;
  state.activeSegment = null;
  state.segments = [];
  state.lastX = null;
  state.lastY = null;
}

export function liftSnapInk(state: SnapInkState): void {
  state.activeSegment = null;
  state.lastX = null;
  state.lastY = null;
}

/**
 * Shared snap-to-track ink engine (verbatim hysteresis & stroke-preference rules):
 * - Projects onto nearest guide segment; prefers activeStrokeIndex if within best + 3 units.
 * - Enter radius < exit radius (Lines: 6.6 / 9; Write Letters: 5.5 / 8).
 * - Appends snapped track-centre point only if moved > 0.9 units.
 * - Outside exit radius: lifts active segment cleanly so ink never renders outside corridor.
 */
export function traceTrailTo(
  state: SnapInkState,
  model: TraceModel,
  px: number,
  py: number,
  enterRadius: number,
  exitRadius: number,
): boolean {
  if (model.segments.length === 0) return false;

  let bestProj: ProjectionResult | null = null;
  let bestStroke = 0;
  let preferredProj: ProjectionResult | null = null;

  for (const seg of model.segments) {
    const proj = projectPointToSegment(px, py, seg.ax, seg.ay, seg.bx, seg.by);
    if (!bestProj || proj.dist < bestProj.dist) {
      bestProj = proj;
      bestStroke = seg.strokeIndex;
    }
    if (
      state.activeStrokeIndex !== null &&
      seg.strokeIndex === state.activeStrokeIndex &&
      (!preferredProj || proj.dist < preferredProj.dist)
    ) {
      preferredProj = proj;
    }
  }

  if (!bestProj) return false;

  const chosenProj =
    preferredProj && preferredProj.dist <= bestProj.dist + 3
      ? preferredProj
      : bestProj;
  const chosenStroke =
    preferredProj && preferredProj.dist <= bestProj.dist + 3
      ? state.activeStrokeIndex!
      : bestStroke;

  const isInside = state.activeSegment !== null;
  const threshold = isInside ? exitRadius : enterRadius;
  if (chosenProj.dist > threshold) {
    if (isInside) {
      liftSnapInk(state);
    }
    return false;
  }

  if (state.activeSegment === null || chosenStroke !== state.activeStrokeIndex) {
    const fresh: Point2D[] = [{ x: chosenProj.x, y: chosenProj.y }];
    state.segments.push(fresh);
    state.activeSegment = fresh;
    state.activeStrokeIndex = chosenStroke;
    state.lastX = chosenProj.x;
    state.lastY = chosenProj.y;
    return true;
  }

  const moved =
    state.lastX === null || state.lastY === null
      ? Infinity
      : Math.hypot(chosenProj.x - state.lastX, chosenProj.y - state.lastY);
  if (moved > 0.9) {
    state.activeSegment.push({ x: chosenProj.x, y: chosenProj.y });
    state.lastX = chosenProj.x;
    state.lastY = chosenProj.y;
    return true;
  }
  return false;
}

export function snapSegmentsToPolylines(segments: readonly (readonly Point2D[])[]): string[] {
  return segments
    .filter((seg) => seg.length > 0)
    .map((seg) => {
      if (seg.length === 1) {
        const p = seg[0]!;
        return `${p.x.toFixed(1)},${p.y.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }
      return seg.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    });
}

/** Sub-steps fast drags every 2 board units so no dot is skipped. */
export function interpolateMoveSteps(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Point2D[] {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist / 2));
  const out: Point2D[] = [];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    out.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t });
  }
  return out;
}

/** Lights dots permanently within corridor radius (R^2 check). Returns newly lit dot count. */
export function lightDotsAt(
  litFlags: boolean[],
  dots: readonly SampleDot[],
  px: number,
  py: number,
  radius: number,
): number {
  const r2 = radius * radius;
  let newlyLit = 0;
  for (const dot of dots) {
    if (litFlags[dot.globalIndex]) continue;
    const dx = px - dot.x;
    const dy = py - dot.y;
    if (dx * dx + dy * dy <= r2) {
      litFlags[dot.globalIndex] = true;
      newlyLit += 1;
    }
  }
  return newlyLit;
}

/**
 * Painted prefix progress for a single stroke: lit run from stroke start
 * allowing gaps <= 2 unlit samples before breaking.
 */
export function computeStrokePrefixRatio(
  litFlags: readonly boolean[],
  strokeDots: readonly SampleDot[],
): number {
  if (strokeDots.length === 0) return 0;
  let prefix = 0;
  let gap = 0;
  for (let i = 0; i < strokeDots.length; i += 1) {
    if (litFlags[strokeDots[i]!.globalIndex]) {
      prefix = i + 1;
      gap = 0;
    } else {
      gap += 1;
      if (gap > 2) break;
    }
  }
  return Math.min(1, prefix / strokeDots.length);
}

/**
 * Pattern completion evaluator:
 * - Plain patterns (faithful Lines & Patterns): prog >= 0.92 AND every 6th chunk >= 75% lit.
 * - Strict (Write Letters, or per-level strictCompletion): prog >= 0.96 AND every stroke >= 85% lit.
 */
export function evaluatePatternCompletion(
  litFlags: readonly boolean[],
  model: TraceModel,
  strict: boolean,
): { progress: number; complete: boolean; strokeRatios: number[] } {
  const totalDots = model.dots.length;
  if (totalDots === 0) return { progress: 0, complete: false, strokeRatios: [] };

  let totalLit = 0;
  for (let i = 0; i < totalDots; i += 1) {
    if (litFlags[i]) totalLit += 1;
  }
  const progress = totalLit / totalDots;

  const strokeRatios = model.strokes.map((stroke) => {
    if (stroke.dots.length === 0) return 1;
    let lit = 0;
    for (const d of stroke.dots) {
      if (litFlags[d.globalIndex]) lit += 1;
    }
    return lit / stroke.dots.length;
  });

  if (strict) {
    const complete =
      progress >= 0.96 && strokeRatios.every((ratio) => ratio >= 0.85);
    return { progress, complete, strokeRatios };
  }

  // Plain 6-chunk coverage check (lnPatternFollowed)
  const chunks = 6;
  let allChunksFollowed = true;
  for (let c = 0; c < chunks; c += 1) {
    const start = Math.floor((c * totalDots) / chunks);
    const end = Math.max(start + 1, Math.floor(((c + 1) * totalDots) / chunks));
    let chunkLit = 0;
    for (let i = start; i < end; i += 1) {
      if (litFlags[i]) chunkLit += 1;
    }
    if (chunkLit / (end - start) < 0.75) {
      allChunksFollowed = false;
      break;
    }
  }

  return { progress, complete: progress >= 0.92 && allChunksFollowed, strokeRatios };
}

export function createConnectState(
  from: readonly [number, number],
  to: readonly [number, number],
): ConnectState {
  return {
    origin: { x: from[0], y: from[1] },
    target: { x: to[0], y: to[1] },
    flipped: false,
    progress: 0,
    done: false,
  };
}

/**
 * Updates connect-the-dots state from pointer position.
 * - Picks nearer end as origin only when progress === 0.
 * - Paint advances only if t > progress AND perpendicular distance dLine <= 10.
 * - Finishes when (t >= 0.92 AND dLine <= 12) OR distance to target <= 11.
 */
export function updateConnectState(
  state: ConnectState,
  from: readonly [number, number],
  to: readonly [number, number],
  px: number,
  py: number,
  isFirstTouch: boolean,
): { progressed: boolean; justCompleted: boolean } {
  if (state.done) return { progressed: false, justCompleted: false };

  if (isFirstTouch && state.progress === 0) {
    const dFrom = Math.hypot(px - from[0], py - from[1]);
    const dTo = Math.hypot(px - to[0], py - to[1]);
    if (dTo < dFrom) {
      state.origin = { x: to[0], y: to[1] };
      state.target = { x: from[0], y: from[1] };
      state.flipped = true;
    } else {
      state.origin = { x: from[0], y: from[1] };
      state.target = { x: to[0], y: to[1] };
      state.flipped = false;
    }
  }

  const proj = projectPointToSegment(
    px,
    py,
    state.origin.x,
    state.origin.y,
    state.target.x,
    state.target.y,
  );
  const distToTarget = Math.hypot(px - state.target.x, py - state.target.y);
  const prev = state.progress;

  if (proj.t > state.progress && proj.dist <= 10) {
    state.progress = proj.t;
  }

  if ((proj.t >= 0.92 && proj.dist <= 12) || distToTarget <= 11) {
    state.progress = 1;
    state.done = true;
    return { progressed: true, justCompleted: true };
  }

  return { progressed: state.progress > prev, justCompleted: false };
}

export interface DemoFrame {
  readonly x: number;
  readonly y: number;
  readonly strokeIndex: number;
  readonly hidden: boolean;
  readonly trail: readonly Point2D[];
  readonly finished: boolean;
}

export interface DemoTimelineSegment {
  readonly strokeIndex: number;
  readonly startDist: number;
  readonly endDist: number;
  readonly points: readonly Point2D[];
  readonly cumDists: readonly number[];
  readonly isGap: boolean;
}

/**
 * Builds a constant-speed golden-dot demo timeline across strokes.
 * strokeGapUnits = 14 for Write Letters (~270ms lift at 52 units/s).
 */
export function buildDemoTimeline(
  model: TraceModel,
  strokeGapUnits = 0,
): { segments: DemoTimelineSegment[]; totalDist: number } {
  const segments: DemoTimelineSegment[] = [];
  let cursor = 0;

  model.strokes.forEach((stroke, sIdx) => {
    if (stroke.points.length === 0) return;
    if (sIdx > 0 && strokeGapUnits > 0) {
      segments.push({
        strokeIndex: sIdx,
        startDist: cursor,
        endDist: cursor + strokeGapUnits,
        points: [],
        cumDists: [],
        isGap: true,
      });
      cursor += strokeGapUnits;
    }

    const cumDists: number[] = [0];
    let local = 0;
    for (let i = 1; i < stroke.points.length; i += 1) {
      local += distBetween(stroke.points[i - 1]!, stroke.points[i]!);
      cumDists.push(local);
    }
    segments.push({
      strokeIndex: sIdx,
      startDist: cursor,
      endDist: cursor + local,
      points: stroke.points,
      cumDists,
      isGap: false,
    });
    cursor += local;
  });

  return { segments, totalDist: cursor };
}

export function sampleDemoTimeline(
  timeline: { segments: DemoTimelineSegment[]; totalDist: number },
  distance: number,
): DemoFrame {
  if (timeline.segments.length === 0) {
    return { x: 0, y: 0, strokeIndex: 0, hidden: true, trail: [], finished: true };
  }

  const clamped = Math.max(0, Math.min(timeline.totalDist, distance));
  const finished = distance >= timeline.totalDist;

  for (const seg of timeline.segments) {
    if (clamped >= seg.startDist && clamped <= seg.endDist) {
      if (seg.isGap || seg.points.length === 0) {
        return {
          x: 0,
          y: 0,
          strokeIndex: seg.strokeIndex,
          hidden: true,
          trail: [],
          finished,
        };
      }
      const localDist = clamped - seg.startDist;
      const trail: Point2D[] = [];
      let cx = seg.points[0]!.x;
      let cy = seg.points[0]!.y;
      for (let i = 0; i < seg.points.length; i += 1) {
        const d = seg.cumDists[i]!;
        if (d <= localDist) {
          trail.push(seg.points[i]!);
          cx = seg.points[i]!.x;
          cy = seg.points[i]!.y;
        } else {
          const prevD = seg.cumDists[i - 1] ?? 0;
          const span = d - prevD;
          const t = span > 0 ? (localDist - prevD) / span : 0;
          const prevPt = seg.points[i - 1] ?? seg.points[i]!;
          const curPt = seg.points[i]!;
          cx = prevPt.x + (curPt.x - prevPt.x) * t;
          cy = prevPt.y + (curPt.y - prevPt.y) * t;
          trail.push({ x: cx, y: cy });
          break;
        }
      }
      return { x: cx, y: cy, strokeIndex: seg.strokeIndex, hidden: false, trail, finished };
    }
  }

  const last = timeline.segments[timeline.segments.length - 1]!;
  const lastPt = last.points[last.points.length - 1] ?? { x: 0, y: 0 };
  return {
    x: lastPt.x,
    y: lastPt.y,
    strokeIndex: last.strokeIndex,
    hidden: false,
    trail: last.points,
    finished: true,
  };
}
