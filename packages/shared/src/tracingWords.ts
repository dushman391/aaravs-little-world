export type LinesStepId =
  | "across"
  | "down"
  | "slantdown"
  | "slantup"
  | "zigzag"
  | "castle"
  | "waves";

export type LinesStepKind = "connect" | "pattern";

export interface LinesPatternStep {
  readonly id: LinesStepId;
  readonly kind: LinesStepKind;
  readonly color: string;
  readonly label: string;
  readonly promptText: string;
  readonly praiseText: string;
  /** Connect endpoints in 150x100 board coordinates. */
  readonly from?: readonly [number, number];
  readonly to?: readonly [number, number];
  /** SVG path string in 150x100 board coordinates for pattern steps. */
  readonly path?: string;
  /** Optional per-level completion override (false = faithful 92%+6 chunks, true = strict 96%/85%). */
  readonly strictCompletion?: boolean;
}

export interface LinesPatternsPack {
  readonly steps: readonly LinesPatternStep[];
  readonly allDonePraiseText: string;
  readonly traceCheers: readonly string[];
  readonly clipUrls?: Readonly<Record<string, string>>;
  readonly cheerClipUrls?: Readonly<Record<string, string>>;
}

export interface WriteLetterItem {
  readonly letter: string;
  readonly color: string;
  readonly animalKey: string;
  readonly animalName: string;
  readonly hasRealSound: boolean;
  /** Verbatim SVG stroke paths in 100x100 board coordinates. */
  readonly strokes: readonly string[];
}

export interface WriteLettersPack {
  readonly letters: readonly WriteLetterItem[];
  readonly clipUrls?: Readonly<Record<string, string>>;
  readonly animalClipUrls?: Readonly<Record<string, string>>;
  readonly cheerClipUrls?: Readonly<Record<string, string>>;
}

export interface ReadWordPhoneme {
  /** Logical phoneme id (`snd-<sound>`), or null for silent team letter click. */
  readonly sound: string | null;
  /** Soft carry repeat (vol 0.35) for blended vowel/consonant teams. */
  readonly soft?: boolean;
}

export interface ReadWordItem {
  readonly word: string;
  readonly artKey: string;
  readonly tint?: string;
  readonly phonemes: readonly ReadWordPhoneme[];
}

export interface ReadWordsPack {
  readonly words: readonly ReadWordItem[];
  readonly clipUrls?: Readonly<Record<string, string>>;
  readonly wordClipUrls?: Readonly<Record<string, string>>;
  readonly phonemeClipUrls?: Readonly<Record<string, string>>;
  readonly cheerClipUrls?: Readonly<Record<string, string>>;
}

/**
 * Verbatim 7 simple steps from docs/port-specs/tracing-simple.md.
 * Complicated patterns and all 25 picture scenes are intentionally excluded.
 */
export const SIMPLE_LINES_STEPS: readonly LinesPatternStep[] = [
  {
    id: "across",
    kind: "connect",
    color: "#E4573D",
    label: "Across",
    promptText: "Connect the red dots",
    praiseText: "Nice tracing!",
    from: [28, 50],
    to: [122, 50],
  },
  {
    id: "down",
    kind: "connect",
    color: "#57B84B",
    label: "Down",
    promptText: "Connect the green dots",
    praiseText: "Nice tracing!",
    from: [75, 20],
    to: [75, 80],
  },
  {
    id: "slantdown",
    kind: "connect",
    color: "#F28C28",
    label: "Slant down",
    promptText: "Connect the orange dots",
    praiseText: "Nice tracing!",
    from: [34, 22],
    to: [116, 78],
  },
  {
    id: "slantup",
    kind: "connect",
    color: "#7C6BD6",
    label: "Slant up",
    promptText: "Connect the purple dots",
    praiseText: "Nice tracing!",
    from: [34, 78],
    to: [116, 22],
  },
  {
    id: "zigzag",
    kind: "pattern",
    color: "#E4573D",
    label: "Zigzag",
    promptText: "Trace the zigzag",
    praiseText: "Great tracing!",
    path: "M16 68 L36 32 L55 68 L75 32 L94 68 L114 32 L134 68",
    strictCompletion: false,
  },
  {
    id: "castle",
    kind: "pattern",
    color: "#3E7CB1",
    label: "Castle steps",
    promptText: "Trace the castle steps",
    praiseText: "You traced it!",
    path: "M14 70 H30 V32 H52 V70 H74 V32 H96 V70 H118 V32 H136 V70",
    strictCompletion: false,
  },
  {
    id: "waves",
    kind: "pattern",
    color: "#2A9D8F",
    label: "Waves",
    promptText: "Trace the waves",
    praiseText: "Nice tracing!",
    path: "M14 62 Q26 28 38 62 Q50 28 62 62 Q74 28 86 62 Q98 28 110 62 Q122 28 134 62",
    strictCompletion: false,
  },
] as const;

export const WRITE_TILE_COLORS: readonly string[] = [
  "#E4573D",
  "#2A9D8F",
  "#F28C28",
  "#7C6BD6",
  "#3E7CB1",
  "#57B84B",
  "#D96B9B",
  "#E8930C",
] as const;

/** Animals without real sound recordings — name only, never faked. */
export const NO_REAL_SOUND_ANIMALS = new Set<string>([
  "jellyfish",
  "turtle",
  "urchin",
  "xrayfish",
  "vole",
  "yak",
  "narwhal",
]);

const RAW_WRITE_LETTERS: readonly {
  readonly letter: string;
  readonly animalKey: string;
  readonly animalName: string;
  readonly strokes: readonly string[];
}[] = [
  { letter: "A", animalKey: "alligator", animalName: "Alligator", strokes: ["M28 86 L50 14 L72 86", "M37 60 H63"] },
  { letter: "B", animalKey: "bear", animalName: "Bear", strokes: ["M32 14 V86", "M32 14 H54 Q74 14 74 32 Q74 50 54 50 H32", "M32 50 H56 Q76 50 76 68 Q76 86 56 86 H32"] },
  { letter: "C", animalKey: "cat", animalName: "Cat", strokes: ["M74 30 Q62 14 48 14 Q24 14 24 50 Q24 86 48 86 Q62 86 74 70"] },
  { letter: "D", animalKey: "dog", animalName: "Dog", strokes: ["M32 14 V86", "M32 14 H50 Q78 14 78 50 Q78 86 50 86 H32"] },
  { letter: "E", animalKey: "elephant", animalName: "Elephant", strokes: ["M70 14 H32 V86 H70", "M32 50 H62"] },
  { letter: "F", animalKey: "frog", animalName: "Frog", strokes: ["M70 14 H32 V86", "M32 50 H60"] },
  { letter: "G", animalKey: "giraffe", animalName: "Giraffe", strokes: ["M76 30 Q64 14 50 14 Q24 14 24 50 Q24 86 50 86 Q76 86 76 56 H56"] },
  { letter: "H", animalKey: "horse", animalName: "Horse", strokes: ["M30 14 V86", "M70 14 V86", "M30 50 H70"] },
  { letter: "I", animalKey: "iguana", animalName: "Iguana", strokes: ["M34 14 H66", "M50 14 V86", "M34 86 H66"] },
  { letter: "J", animalKey: "jellyfish", animalName: "Jellyfish", strokes: ["M44 14 H74", "M62 14 V66 Q62 86 44 86 Q28 86 28 70"] },
  { letter: "K", animalKey: "koala", animalName: "Koala", strokes: ["M32 14 V86", "M68 14 L36 48", "M42 42 L70 86"] },
  { letter: "L", animalKey: "lion", animalName: "Lion", strokes: ["M34 14 V86 H70"] },
  { letter: "M", animalKey: "monkey", animalName: "Monkey", strokes: ["M24 86 V14 L50 52 L76 14 V86"] },
  { letter: "N", animalKey: "narwhal", animalName: "Narwhal", strokes: ["M28 86 V14 L72 86 V14"] },
  { letter: "O", animalKey: "owl", animalName: "Owl", strokes: ["M50 14 Q78 14 78 50 Q78 86 50 86 Q22 86 22 50 Q22 14 50 14 Z"] },
  { letter: "P", animalKey: "panda", animalName: "Panda", strokes: ["M32 86 V14 H54 Q76 14 76 34 Q76 54 54 54 H32"] },
  { letter: "Q", animalKey: "quail", animalName: "Quail", strokes: ["M50 14 Q78 14 78 50 Q78 86 50 86 Q22 86 22 50 Q22 14 50 14 Z", "M58 68 L78 90"] },
  { letter: "R", animalKey: "raccoon", animalName: "Raccoon", strokes: ["M32 86 V14 H54 Q76 14 76 34 Q76 54 54 54 H32", "M52 54 L74 86"] },
  { letter: "S", animalKey: "sheep", animalName: "Sheep", strokes: ["M72 28 Q62 14 48 14 Q28 14 28 32 Q28 48 50 50 Q74 52 74 68 Q74 86 50 86 Q34 86 26 72"] },
  { letter: "T", animalKey: "turtle", animalName: "Turtle", strokes: ["M24 14 H76", "M50 14 V86"] },
  { letter: "U", animalKey: "urchin", animalName: "Urchin", strokes: ["M28 14 V62 Q28 86 50 86 Q72 86 72 62 V14"] },
  { letter: "V", animalKey: "vole", animalName: "Vole", strokes: ["M26 14 L50 86 L74 14"] },
  { letter: "W", animalKey: "whale", animalName: "Whale", strokes: ["M18 14 L32 86 L50 36 L68 86 L82 14"] },
  { letter: "X", animalKey: "xrayfish", animalName: "X-ray Fish", strokes: ["M28 14 L72 86", "M72 14 L28 86"] },
  { letter: "Y", animalKey: "yak", animalName: "Yak", strokes: ["M26 14 L50 46 L74 14", "M50 46 V86"] },
  { letter: "Z", animalKey: "zebra", animalName: "Zebra", strokes: ["M28 14 H72 L28 86 H72"] },
] as const;

export const WRITE_LETTERS_ITEMS: readonly WriteLetterItem[] = RAW_WRITE_LETTERS.map(
  (item, idx) => ({
    ...item,
    color: WRITE_TILE_COLORS[idx % WRITE_TILE_COLORS.length]!,
    hasRealSound: !NO_REAL_SOUND_ANIMALS.has(item.animalKey),
  }),
);

function parsePhonemeSpec(spec: string): ReadWordPhoneme {
  if (spec === "null") {
    return { sound: null };
  }
  if (spec.endsWith("~")) {
    return { sound: spec.slice(0, -1), soft: true };
  }
  return { sound: spec };
}

function makeWord(
  word: string,
  artKey: string,
  phonemeSpecs?: readonly string[],
  tint?: string,
): ReadWordItem {
  const phonemes = phonemeSpecs
    ? phonemeSpecs.map(parsePhonemeSpec)
    : word.toLowerCase().split("").map((ch) => ({ sound: ch }));
  return tint ? { word, artKey, tint, phonemes } : { word, artKey, phonemes };
}

/** Verbatim 30-word phonics slider list and phoneme overrides from docs/port-specs/read-words.md. */
export const READ_WORDS_ITEMS: readonly ReadWordItem[] = [
  makeWord("COOKIE", "cookie", ["k", "oo", "oo~", "k", "ee", "ee~"]),
  makeWord("RED", "swred", undefined, "#D93A22"),
  makeWord("BLUE", "swblue", ["b", "l", "oo", "oo~"], "#2E6FB0"),
  makeWord("GREEN", "swgreen", ["g", "r", "ee", "ee~", "n"], "#2F9E44"),
  makeWord("PINK", "swpink", undefined, "#E0508C"),
  makeWord("YELLOW", "swyellow", ["y", "e", "l", "null", "ow", "ow~"], "#E8930C"),
  makeWord("APPLE", "apple", ["a", "p", "p~", "l", "null"]),
  makeWord("MILK", "milk"),
  makeWord("CAKE", "bscake", ["k", "ay", "k", "null"]),
  makeWord("EGG", "eggs"),
  makeWord("CAT", "cat"),
  makeWord("DOG", "dog"),
  makeWord("BUS", "bsbus"),
  makeWord("CAR", "car"),
  makeWord("SUN", "sun"),
  makeWord("BAT", "bat"),
  makeWord("PIG", "pig"),
  makeWord("HEN", "chicken"),
  makeWord("FOX", "fox", ["f", "o", "x"]),
  makeWord("BEE", "bee", ["b", "ee", "ee~"]),
  makeWord("COW", "cow", ["k", "ow", "ow~"]),
  makeWord("JAM", "jam"),
  makeWord("CUP", "cup"),
  makeWord("HAT", "hat"),
  makeWord("BED", "bed"),
  makeWord("FISH", "fish", ["f", "i", "sh", "null"]),
  makeWord("BIRD", "bird", ["b", "er", "null", "d"]),
  makeWord("MOON", "moon", ["m", "oo", "oo~", "n"]),
  makeWord("STAR", "star", ["s", "t", "ar", "null"]),
  makeWord("BALL", "ball", ["b", "a", "l", "null"]),
] as const;

export const READ_WORDS_PHONEME_IDS: readonly string[] = [
  "a", "ar", "ay", "b", "c", "d", "e", "ee", "er", "f",
  "g", "h", "i", "j", "k", "l", "m", "n", "o", "oo",
  "ow", "p", "r", "s", "sh", "t", "u", "w", "x", "y",
] as const;

/**
 * Planned versioned R2 object keys for the new tracing / Write Letters / Read Words
 * voice extension pack. Intentionally NOT added to VOICE_PACK_ALLOWED_OBJECT_KEYS
 * until generated & uploaded in an interactive Qwen3-TTS session (keeps live R2 and
 * PR #29 audio regression checks 100% green).
 */
export const VOICE_PACK_EXT_PREFIX = "assets/voice/manoj-v2/ext/" as const;

function buildExtClipKeys(): Record<string, string> {
  const keys: Record<string, string> = {};
  const add = (id: string) => {
    keys[id] = `${VOICE_PACK_EXT_PREFIX}${id}.mp3`;
  };
  // Lines & Patterns (simple)
  add("lines-hi");
  add("lines-alldone");
  add("lines-trace-cheer1");
  add("lines-trace-cheer2");
  add("lines-trace-cheer3");
  for (const step of SIMPLE_LINES_STEPS) {
    add(`lines-prompt-${step.id}`);
    add(`lines-done-${step.id}`);
  }
  // Write Letters (A-Z)
  add("trace-hi");
  add("trace-alldone");
  for (const item of WRITE_LETTERS_ITEMS) {
    const ch = item.letter.toLowerCase();
    add(`trace-prompt-${ch}`);
    add(`trace-animal-${ch}`);
    add(`trace-done-${ch}`);
  }
  // Read Words (30 words + 30 phonemes)
  add("read-hi");
  add("read-prompt");
  add("read-welldone");
  add("read-goodjob");
  for (const word of READ_WORDS_ITEMS) {
    add(`read-say-${word.word.toLowerCase()}`);
  }
  for (const phoneme of READ_WORDS_PHONEME_IDS) {
    add(`snd-${phoneme}`);
  }
  return keys;
}

export const VOICE_PACK_EXT_CLIP_KEYS: Readonly<Record<string, string>> =
  buildExtClipKeys();

/** Existing `manoj-v1` card/color clip mappings reusable immediately before ext upload. */
export const READ_WORD_REUSABLE_P1_KEYS: Readonly<Record<string, string>> = {
  COOKIE: "card-cookie",
  BLUE: "color-blue",
  GREEN: "color-green",
  PINK: "color-pink",
  YELLOW: "color-yellow",
  APPLE: "card-apple",
  MILK: "card-milk",
  CAKE: "card-bscake",
  EGG: "card-egg",
  CAT: "card-cat",
  DOG: "card-dog",
  PIG: "card-pig",
  FOX: "card-fox",
  BEE: "card-bee",
  COW: "card-cow",
  JAM: "card-jam",
  FISH: "card-fish",
};
