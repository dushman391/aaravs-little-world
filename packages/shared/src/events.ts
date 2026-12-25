import { TOP_10_PLACES, type PlaceId } from "./places.ts";

export const EVENT_SCHEMA_VERSION = 1 as const;

export const LEARNING_EVENT_TYPES = [
  "session_start",
  "session_end",
  "place_open",
  "place_close",
  "attempt",
  "success",
  "hint",
] as const;

export type LearningEventType = (typeof LEARNING_EVENT_TYPES)[number];

export interface LearningEvent {
  readonly schemaVersion: typeof EVENT_SCHEMA_VERSION;
  readonly type: LearningEventType;
  readonly placeId?: PlaceId;
  readonly skillId?: string;
  readonly ts: number;
  readonly durationMs?: number;
}

export interface EventValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
}

const VALID_EVENT_TYPES = new Set<string>(LEARNING_EVENT_TYPES);
const VALID_PLACE_IDS = new Set<string>(TOP_10_PLACES.map((p) => p.id));
const PLACE_REQUIRED_TYPES = new Set<LearningEventType>([
  "place_open",
  "place_close",
  "attempt",
  "success",
  "hint",
]);

export function validateLearningEvent(input: unknown): EventValidationResult {
  const errors: string[] = [];

  if (!input || typeof input !== "object") {
    return { valid: false, errors: ["event must be an object"] };
  }

  const candidate = input as Record<string, unknown>;

  if (candidate.schemaVersion !== EVENT_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${EVENT_SCHEMA_VERSION}`);
  }

  if (typeof candidate.type !== "string" || !VALID_EVENT_TYPES.has(candidate.type)) {
    errors.push(`type must be one of: ${LEARNING_EVENT_TYPES.join(", ")}`);
  }

  if (typeof candidate.ts !== "number" || !Number.isFinite(candidate.ts) || candidate.ts <= 0) {
    errors.push("ts must be a positive finite epoch millisecond timestamp");
  }

  if (candidate.placeId !== undefined) {
    if (typeof candidate.placeId !== "string" || !VALID_PLACE_IDS.has(candidate.placeId)) {
      errors.push("placeId must be a valid canonical PlaceId");
    }
  } else if (
    typeof candidate.type === "string" &&
    PLACE_REQUIRED_TYPES.has(candidate.type as LearningEventType)
  ) {
    errors.push(`placeId is required for event type "${candidate.type}"`);
  }

  if (candidate.skillId !== undefined) {
    if (
      typeof candidate.skillId !== "string" ||
      candidate.skillId.trim().length === 0 ||
      candidate.skillId.length > 80
    ) {
      errors.push("skillId must be a non-empty string (<= 80 chars)");
    }
  }

  if (candidate.durationMs !== undefined) {
    if (
      typeof candidate.durationMs !== "number" ||
      !Number.isFinite(candidate.durationMs) ||
      candidate.durationMs < 0
    ) {
      errors.push("durationMs must be a non-negative finite number");
    }
  }

  // Guardrail: reject unknown extra fields that could accidentally carry child PII
  const allowedKeys = new Set([
    "schemaVersion",
    "type",
    "placeId",
    "skillId",
    "ts",
    "durationMs",
  ]);
  for (const key of Object.keys(candidate)) {
    if (!allowedKeys.has(key)) {
      errors.push(`unexpected field "${key}" is not allowed in LearningEvent v1`);
    }
  }

  return { valid: errors.length === 0, errors };
}
