/**
 * Pure magnetic dwell and letter-activation math for Read Words
 * (verbatim from docs/port-specs/read-words.md).
 */

export function rdMagnet(raw: number, n: number): number {
  const clamped = Math.max(0, Math.min(1, raw));
  if (n <= 0) return clamped;
  return clamped - (0.8 / (2 * Math.PI * n)) * Math.sin(2 * Math.PI * (n * clamped - 0.5));
}

export function getDotPos(index: number, n: number): number {
  return (index + 0.5) / n;
}

/** Returns settled letter index when |raw - (j+0.5)/n| < 0.24/n, else -1. */
export function findSettledLetterIndex(raw: number, n: number): number {
  if (n <= 0) return -1;
  const threshold = 0.24 / n;
  for (let j = 0; j < n; j += 1) {
    if (Math.abs(raw - getDotPos(j, n)) < threshold) {
      return j;
    }
  }
  return -1;
}

export interface SliderTransitionResult {
  readonly nextActive: boolean[];
  readonly activatedIndices: number[];
  readonly deactivatedIndices: number[];
}

/**
 * Evaluates letter activation / drag-back hysteresis from magnetic progress:
 * - Activate when prog >= dotPos - 0.015 (same frame as voice + dark + pop + detent)
 * - Deactivate (drag back) only when prog < dotPos - 0.06
 */
export function evaluateSliderLetters(
  prog: number,
  n: number,
  prevActive: readonly boolean[],
): SliderTransitionResult {
  const nextActive: boolean[] = [];
  const activatedIndices: number[] = [];
  const deactivatedIndices: number[] = [];

  for (let i = 0; i < n; i += 1) {
    const dotPos = getDotPos(i, n);
    const was = Boolean(prevActive[i]);
    if (!was && prog >= dotPos - 0.015) {
      nextActive.push(true);
      activatedIndices.push(i);
    } else if (was && prog < dotPos - 0.06) {
      nextActive.push(false);
      deactivatedIndices.push(i);
    } else {
      nextActive.push(was);
    }
  }

  return { nextActive, activatedIndices, deactivatedIndices };
}

/** Fast-sweep minimum slice: 52ms normally, tightens to 34ms when queue lag > 180ms. */
export function computePhonemeSliceSec(lagSec: number): number {
  return lagSec > 0.18 ? 0.034 : 0.052;
}
