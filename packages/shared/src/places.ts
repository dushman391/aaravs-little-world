export type PlaceId =
  | "nursery-rhymes"
  | "go-fishing"
  | "school-day"
  | "memory-match"
  | "spinning-globe"
  | "sleepy-stars"
  | "write-letters"
  | "sink-or-float"
  | "picture-puzzle"
  | "read-words"
  | "lines-patterns";

export type PlaceCategory = "routine" | "academia";

export interface PlaceDefinition {
  readonly id: PlaceId;
  readonly label: string;
  readonly category: PlaceCategory;
  readonly accentColor: string;
  readonly surfaceColor: string;
}

/**
 * Canonical Top 10 proven places from AGENTS.md (usage data, Dec 2026).
 * Order matches the primary world dock layout.
 */
export const TOP_10_PLACES: readonly PlaceDefinition[] = [
  {
    id: "nursery-rhymes",
    label: "Nursery Rhymes",
    category: "academia",
    accentColor: "#E86F52",
    surfaceColor: "#FFF0EB",
  },
  {
    id: "go-fishing",
    label: "Go Fishing",
    category: "academia",
    accentColor: "#2A9D8F",
    surfaceColor: "#E8F7F5",
  },
  {
    id: "school-day",
    label: "School Day",
    category: "routine",
    accentColor: "#E9A825",
    surfaceColor: "#FFF8E5",
  },
  {
    id: "memory-match",
    label: "Memory Match",
    category: "academia",
    accentColor: "#7C6AE6",
    surfaceColor: "#F2EFFF",
  },
  {
    id: "spinning-globe",
    label: "Spinning Globe",
    category: "academia",
    accentColor: "#2E86DE",
    surfaceColor: "#EAF4FF",
  },
  {
    id: "sleepy-stars",
    label: "Sleepy Stars",
    category: "routine",
    accentColor: "#4A569D",
    surfaceColor: "#EEF0FA",
  },
  {
    id: "write-letters",
    label: "Write Letters",
    category: "academia",
    accentColor: "#D96B9B",
    surfaceColor: "#FFF0F6",
  },
  {
    id: "sink-or-float",
    label: "Sink or Float",
    category: "academia",
    accentColor: "#1D9BF0",
    surfaceColor: "#E8F6FF",
  },
  {
    id: "picture-puzzle",
    label: "Picture Puzzle",
    category: "academia",
    accentColor: "#52B788",
    surfaceColor: "#ECF9F2",
  },
  {
    id: "read-words",
    label: "Read Words",
    category: "academia",
    accentColor: "#F2843B",
    surfaceColor: "#FFF3EA",
  },
] as const;

export const LINES_PATTERNS_PLACE: PlaceDefinition = {
  id: "lines-patterns",
  label: "Lines & Patterns",
  category: "academia",
  accentColor: "#57B84B",
  surfaceColor: "#ECF9E9",
} as const;

/** All homepage world places (10 proven places + Lines & Patterns simple tracing). */
export const ALL_PLACES: readonly PlaceDefinition[] = [
  ...TOP_10_PLACES,
  LINES_PATTERNS_PLACE,
] as const;

export const PLAYABLE_PLACE_IDS: readonly PlaceId[] = [
  "nursery-rhymes",
  "sleepy-stars",
  "go-fishing",
  "memory-match",
  "lines-patterns",
  "write-letters",
  "read-words",
] as const;

export function isPlayablePlace(placeId: string): placeId is PlaceId {
  return (PLAYABLE_PLACE_IDS as readonly string[]).includes(placeId);
}

export const APP_NAME = "Aru Valley" as const;
