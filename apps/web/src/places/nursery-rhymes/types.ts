import type { RhymeId, RhymeNameClipId } from "@alw/shared";

export interface RhymeHotspotDef {
  readonly name: string;
  readonly label: string;
  /** Initial % coordinates (overridden per frame by bkSyncHotspots from 1600x900). */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface RhymeSceneContext {
  readonly stage: HTMLElement;
  readonly reduced: boolean;
  /** Duck song to 35% and play name clip over it (no pause). */
  readonly playName: (part: RhymeNameClipId) => void;
  /** Pause song -> play name clip -> play real animal recording alone -> resume. */
  readonly sequencedNameAnimal: (part: RhymeNameClipId, animal: string) => void;
  /** Pause song -> play answer clip -> resume. */
  readonly sequencedName: (part: RhymeNameClipId) => void;
  /** Visual-only tap hook for diagnostics/events (plays zero sound). */
  readonly onVisualTap?: (rhymeId: RhymeId, hotspotName: string) => void;
}

export interface RhymeSceneApi {
  readonly scene: null;
  readonly hotspots: readonly RhymeHotspotDef[];
  readonly tap: (name: string) => void;
  readonly update: (t: number, dt: number, p: number, playing: boolean) => void;
}

export type RhymeSceneBuilder = (ctx: RhymeSceneContext) => RhymeSceneApi;
