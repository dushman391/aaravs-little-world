import {
  EVENT_SCHEMA_VERSION,
  validateLearningEvent,
  type LearningEvent,
  type LearningEventType,
  type PlaceId,
} from "@alw/shared";

const STORAGE_KEY = "alw_learning_events_v1";
const MAX_BUFFERED_EVENTS = 500;

export interface RecordEventInput {
  readonly type: LearningEventType;
  readonly placeId?: PlaceId;
  readonly skillId?: string;
  readonly durationMs?: number;
  readonly ts?: number;
}

export class LocalEventBuffer {
  private readonly storageKey: string;
  private readonly maxEvents: number;
  private events: LearningEvent[] = [];

  constructor(storageKey = STORAGE_KEY, maxEvents = MAX_BUFFERED_EVENTS) {
    this.storageKey = storageKey;
    this.maxEvents = maxEvents;
    this.hydrate();
  }

  public record(input: RecordEventInput): LearningEvent {
    const event: LearningEvent = {
      schemaVersion: EVENT_SCHEMA_VERSION,
      type: input.type,
      ...(input.placeId !== undefined ? { placeId: input.placeId } : {}),
      ...(input.skillId !== undefined ? { skillId: input.skillId } : {}),
      ts: input.ts ?? Date.now(),
      ...(input.durationMs !== undefined
        ? { durationMs: Math.max(0, Math.round(input.durationMs)) }
        : {}),
    };

    const validation = validateLearningEvent(event);
    if (!validation.valid) {
      throw new Error(
        `Invalid LearningEvent v1: ${validation.errors.join("; ")}`,
      );
    }

    this.events.push(event);
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(this.events.length - this.maxEvents);
    }
    this.persist();
    return event;
  }

  public getAll(): readonly LearningEvent[] {
    return [...this.events];
  }

  public clear(): void {
    this.events = [];
    this.persist();
  }

  private hydrate(): void {
    if (typeof window === "undefined") {
      return;
    }
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      this.events = parsed.filter(
        (item): item is LearningEvent => validateLearningEvent(item).valid,
      );
    } catch {
      this.events = [];
    }
  }

  private persist(): void {
    if (typeof window === "undefined") {
      return;
    }
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.events));
    } catch {
      // Ignore private-mode or quota errors cleanly
    }
  }
}

export const learningEvents = new LocalEventBuffer();

if (typeof window !== "undefined") {
  (
    window as unknown as {
      __ALW_EVENTS__?: () => readonly LearningEvent[];
    }
  ).__ALW_EVENTS__ = () => learningEvents.getAll();
}
