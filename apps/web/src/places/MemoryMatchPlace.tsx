import type {
  ContentPack,
  MemoryCardItem,
  MemoryThemeId,
  MemoryThemePack,
} from "@alw/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_PLACE_VOLUME,
  type AudioSequencer,
} from "../audio/AudioSequencer.ts";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";
import { centerOf, spawnConfettiBurst, spawnSparkles } from "./effects.ts";
import { MemoryCardArt } from "./MemoryCardArt.tsx";

interface MemoryMatchPlaceProps {
  readonly pack: ContentPack["memoryMatch"];
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly onGoHome: () => void;
  /** Timing overrides for deterministic unit tests (defaults match Muse spec verbatim). */
  readonly peekStartDelayMs?: number;
  readonly peekDurationMs?: number;
  readonly peekUnlockDelayMs?: number;
  readonly matchDelayMs?: number;
  readonly mismatchWiggleDelayMs?: number;
  readonly mismatchFlipBackDelayMs?: number;
  readonly mismatchUnlockDelayMs?: number;
  readonly finalCheerDelayMs?: number;
}

interface DeckCard {
  readonly uid: string;
  readonly pairId: string;
  readonly item: MemoryCardItem;
}

const MEM_PAIRS = 6;
const CHEER_LINES = ["Yay!", "Great job!", "Hooray!"] as const;

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

function buildRoundDeck(theme: MemoryThemePack, roundNum: number): DeckCard[] {
  const chosen = shuffleArray([...theme.pairs]).slice(0, MEM_PAIRS);
  const doubled: DeckCard[] = [];
  for (const item of chosen) {
    doubled.push({ uid: `${theme.id}-${roundNum}-${item.id}-a`, pairId: item.id, item });
    doubled.push({ uid: `${theme.id}-${roundNum}-${item.id}-b`, pairId: item.id, item });
  }
  return shuffleArray(doubled);
}

/**
 * Faithful port of the Muse Memory Match scene (docs/port-specs/memory-match.md):
 * - Green felt table with radial gold glow + speckle dot grids
 * - 3 theme icon picks + 6 glowing stars
 * - 4x3 3D flip cards (.55s cubic-bezier(.34,1.3,.5,1)) with smiling star card back
 * - Exact peek / match / mismatch / completion state machine timings
 * - Sparkle bursts (9 bits per card) + confetti burst (14 rects) + floating gold Next button
 * - Voice sequencing: animals use name -> 80ms -> real animal recording; others use name -> cheer
 */
export function MemoryMatchPlace({
  pack,
  audio,
  events,
  onGoHome,
  peekStartDelayMs = 380,
  peekDurationMs = 1500,
  peekUnlockDelayMs = 420,
  matchDelayMs = 460,
  mismatchWiggleDelayMs = 780,
  mismatchFlipBackDelayMs = 620,
  mismatchUnlockDelayMs = 380,
  finalCheerDelayMs = 3400,
}: MemoryMatchPlaceProps) {
  const [themeId, setThemeId] = useState<MemoryThemeId>(
    pack.themes[0]?.id ?? "animals",
  );
  const [roundNumber, setRoundNumber] = useState(1);
  const activeTheme =
    pack.themes.find((t) => t.id === themeId) ?? pack.themes[0]!;

  const [deck, setDeck] = useState<DeckCard[]>(() =>
    buildRoundDeck(activeTheme, 1),
  );
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedUids, setMatchedUids] = useState<string[]>([]);
  const [wigglingUids, setWigglingUids] = useState<string[]>([]);
  const [matchedCount, setMatchedCount] = useState(0);
  const [locked, setLocked] = useState(true);
  const [peeking, setPeeking] = useState(false);
  const [roundDone, setRoundDone] = useState(false);

  const sceneRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const deckRef = useRef<DeckCard[]>(deck);
  const openedAtRef = useRef<number>(Date.now());
  const tokenRef = useRef(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const openCardsRef = useRef<DeckCard[]>([]);
  const matchedUidsRef = useRef<Set<string>>(new Set());
  const matchedCountRef = useRef(0);
  const lockedRef = useRef(true);
  const roundDoneRef = useRef(false);

  deckRef.current = deck;

  const clearTimers = useCallback(() => {
    tokenRef.current += 1;
    for (const id of timersRef.current) {
      clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const scheduleLater = useCallback((fn: () => void, ms: number) => {
    const token = tokenRef.current;
    const id = setTimeout(() => {
      if (token === tokenRef.current) {
        fn();
      }
    }, ms);
    timersRef.current.push(id);
  }, []);

  const runPeekSequence = useCallback(() => {
    lockedRef.current = true;
    setLocked(true);
    setPeeking(true);
    scheduleLater(() => {
      // +380ms flip ALL up
      setFlippedUids(deckRef.current.map((c) => c.uid));
      scheduleLater(() => {
        // +1500ms flip ALL down
        setFlippedUids([]);
        scheduleLater(() => {
          // +420ms unlock
          lockedRef.current = false;
          setLocked(false);
          setPeeking(false);
        }, peekUnlockDelayMs);
      }, peekDurationMs);
    }, peekStartDelayMs);
  }, [peekDurationMs, peekStartDelayMs, peekUnlockDelayMs, scheduleLater]);

  useEffect(() => {
    const startTs = Date.now();
    openedAtRef.current = startTs;
    events.record({
      type: "place_open",
      placeId: "memory-match",
      skillId: "memory.visual-matching",
      ts: startTs,
    });
    runPeekSequence();

    return () => {
      clearTimers();
      openCardsRef.current = [];
      lockedRef.current = false;
      audio.stopAll();
      events.record({
        type: "place_close",
        placeId: "memory-match",
        skillId: "memory.visual-matching",
        durationMs: Math.max(0, Date.now() - openedAtRef.current),
      });
    };
  }, [audio, clearTimers, events, runPeekSequence]);

  const startNewRound = useCallback(
    (nextThemeId: MemoryThemeId) => {
      clearTimers();
      audio.stopAll();
      const theme = pack.themes.find((t) => t.id === nextThemeId) ?? activeTheme;
      const nextRound = roundNumber + 1;
      const nextDeck = buildRoundDeck(theme, nextRound);
      deckRef.current = nextDeck;
      setThemeId(theme.id);
      setRoundNumber(nextRound);
      setDeck(nextDeck);
      openCardsRef.current = [];
      matchedUidsRef.current = new Set();
      matchedCountRef.current = 0;
      roundDoneRef.current = false;
      setMatchedCount(0);
      setRoundDone(false);
      setMatchedUids([]);
      setWigglingUids([]);
      setFlippedUids([]);
      runPeekSequence();
    },
    [activeTheme, audio, clearTimers, pack.themes, roundNumber, runPeekSequence],
  );

  const handleThemePick = (id: MemoryThemeId) => {
    if (id === themeId && !roundDoneRef.current) {
      return;
    }
    startNewRound(id);
  };

  const handleCardTap = (card: DeckCard) => {
    if (lockedRef.current || roundDoneRef.current) return;
    if (
      openCardsRef.current.some((c) => c.uid === card.uid) ||
      matchedUidsRef.current.has(card.uid)
    ) {
      return;
    }

    setFlippedUids((prev) => (prev.includes(card.uid) ? prev : [...prev, card.uid]));
    // Immediate voice name on flip (no synthetic flip chime per spec)
    void audio.say({
      voiceText: card.item.cue.voiceText,
      ...(card.item.cue.voiceClipUrl !== undefined
        ? { voiceClipUrl: card.item.cue.voiceClipUrl }
        : {}),
      volume: DEFAULT_PLACE_VOLUME,
    });

    openCardsRef.current = [...openCardsRef.current, card];
    if (openCardsRef.current.length < 2) {
      return;
    }

    lockedRef.current = true;
    setLocked(true);
    const [a, b] = openCardsRef.current;
    openCardsRef.current = [];
    if (!a || !b) {
      lockedRef.current = false;
      setLocked(false);
      return;
    }

    events.record({
      type: "attempt",
      placeId: "memory-match",
      skillId: "memory.visual-matching",
    });

    if (a.pairId === b.pairId) {
      scheduleLater(() => {
        matchedUidsRef.current.add(a.uid);
        matchedUidsRef.current.add(b.uid);
        setMatchedUids((prev) => [...prev, a.uid, b.uid]);
        const nextMatched = matchedCountRef.current + 1;
        matchedCountRef.current = nextMatched;
        setMatchedCount(nextMatched);

        const sceneEl = sceneRef.current;
        const elA = cardRefs.current.get(a.uid);
        const elB = cardRefs.current.get(b.uid);
        if (sceneEl && elA) {
          const c = centerOf(elA, sceneEl);
          spawnSparkles(sceneEl, c.x, c.y, ["✨", "⭐", "💛"], 9, "mem-spark");
        }
        if (sceneEl && elB) {
          const c = centerOf(elB, sceneEl);
          spawnSparkles(sceneEl, c.x, c.y, ["✨", "⭐", "💛"], 9, "mem-spark");
        }

        events.record({
          type: "success",
          placeId: "memory-match",
          skillId: "memory.visual-matching",
        });

        const item = a.item;
        if (nextMatched >= MEM_PAIRS) {
          roundDoneRef.current = true;
          setRoundDone(true);
          if (sceneEl && gridRef.current) {
            const c = centerOf(gridRef.current, sceneEl);
            spawnConfettiBurst(c.x, c.y - 40, sceneEl, "mem-spark");
          }
          if (item.animal) {
            void audio.playAnimal({
              voiceText: item.cue.voiceText,
              ...(item.cue.voiceClipUrl !== undefined
                ? { voiceClipUrl: item.cue.voiceClipUrl }
                : {}),
              soundId: item.cue.soundId,
              volume: DEFAULT_PLACE_VOLUME,
            });
            scheduleLater(() => {
              void audio.say({
                voiceText: pack.completeCue.voiceText,
                ...(pack.completeCue.voiceClipUrl !== undefined
                  ? { voiceClipUrl: pack.completeCue.voiceClipUrl }
                  : {}),
                volume: DEFAULT_PLACE_VOLUME,
              });
            }, finalCheerDelayMs);
          } else {
            void audio.playQueue([
              {
                key: item.id,
                voiceText: item.cue.voiceText,
                ...(item.cue.voiceClipUrl !== undefined
                  ? { voiceClipUrl: item.cue.voiceClipUrl }
                  : {}),
                volume: DEFAULT_PLACE_VOLUME,
              },
              {
                key: "sf-cheer1",
                voiceText: pack.matchCue.voiceText,
                ...(pack.matchCue.voiceClipUrl !== undefined
                  ? { voiceClipUrl: pack.matchCue.voiceClipUrl }
                  : {}),
                volume: DEFAULT_PLACE_VOLUME,
              },
              {
                key: "read-welldone",
                voiceText: pack.completeCue.voiceText,
                ...(pack.completeCue.voiceClipUrl !== undefined
                  ? { voiceClipUrl: pack.completeCue.voiceClipUrl }
                  : {}),
                volume: DEFAULT_PLACE_VOLUME,
              },
            ]);
          }
        } else if (item.animal) {
          // Name finishes -> 80ms pause -> real animal sound alone
          void audio.playAnimal({
            voiceText: item.cue.voiceText,
            ...(item.cue.voiceClipUrl !== undefined
              ? { voiceClipUrl: item.cue.voiceClipUrl }
              : {}),
            soundId: item.cue.soundId,
            volume: DEFAULT_PLACE_VOLUME,
          });
        } else {
          const cheerIdx = Math.floor(Math.random() * CHEER_LINES.length);
          const cheerText = CHEER_LINES[cheerIdx] ?? pack.matchCue.voiceText;
          const cheerClipUrl =
            pack.cheerClipUrls?.[cheerText] ??
            (cheerText === pack.matchCue.voiceText
              ? pack.matchCue.voiceClipUrl
              : undefined);
          void audio.playQueue([
            {
              key: item.id,
              voiceText: item.cue.voiceText,
              ...(item.cue.voiceClipUrl !== undefined
                ? { voiceClipUrl: item.cue.voiceClipUrl }
                : {}),
              volume: DEFAULT_PLACE_VOLUME,
            },
            {
              key: `sf-cheer${cheerIdx + 1}`,
              voiceText: cheerText,
              ...(cheerClipUrl !== undefined
                ? { voiceClipUrl: cheerClipUrl }
                : {}),
              volume: DEFAULT_PLACE_VOLUME,
            },
          ]);
        }

        lockedRef.current = false;
        setLocked(false);
      }, matchDelayMs);
    } else {
      scheduleLater(() => {
        setWigglingUids([a.uid, b.uid]);
        scheduleLater(() => {
          setFlippedUids((prev) =>
            prev.filter((uid) => uid !== a.uid && uid !== b.uid),
          );
          setWigglingUids([]);
          scheduleLater(() => {
            lockedRef.current = false;
            setLocked(false);
          }, mismatchUnlockDelayMs);
        }, mismatchFlipBackDelayMs);
      }, mismatchWiggleDelayMs);
    }
  };

  const handleLeave = () => {
    clearTimers();
    audio.stopAll();
    onGoHome();
  };

  return (
    <main
      ref={sceneRef}
      className="scene memory-scene"
      id="memoryScene"
      data-place-screen="memory-match"
      data-theme={activeTheme.id}
      data-peeking={String(peeking)}
      data-locked={String(locked)}
      data-matched-pairs={matchedCount}
      data-completed={String(roundDone)}
      aria-label="Memory Match"
    >
      <button
        type="button"
        className="floating-home"
        aria-label="Home"
        data-testid="place-home-button"
        onClick={handleLeave}
      >
        <svg viewBox="0 0 32 32" className="floating-home__icon" aria-hidden="true">
          <path
            d="M5 15.5L16 6l11 9.5v10a2 2 0 0 1-2 2h-6v-7h-6v7H7a2 2 0 0 1-2-2v-10z"
            fill="currentColor"
          />
        </svg>
        <span>Home</span>
      </button>

      <div className="memory-wrap">
        <div className="memory-top">
          <div className="memory-picks" id="memoryPicks" role="group" aria-label="Themes">
            {pack.themes.map((theme) => {
              const active = theme.id === activeTheme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  className={`memory-pick${active ? " active" : ""}`}
                  aria-label={theme.label}
                  aria-pressed={active}
                  data-testid={`memory-theme-${theme.id}`}
                  onClick={() => handleThemePick(theme.id)}
                >
                  <MemoryCardArt
                    artKey={theme.iconKey ?? theme.pairs[0]?.artKey ?? "apple"}
                    accentColor={theme.accentColor}
                  />
                </button>
              );
            })}
          </div>
          <div className="memory-stars" id="memoryStars" aria-hidden="true">
            {Array.from({ length: MEM_PAIRS }, (_, idx) => (
              <span
                key={idx}
                className={idx < matchedCount ? "on" : undefined}
                data-testid={`memory-progress-star-${idx + 1}`}
              >
                ★
              </span>
            ))}
          </div>
        </div>

        <div ref={gridRef} className="memory-grid" id="memoryGrid" data-testid="memory-grid">
          {deck.map((card) => {
            const isMatched = matchedUids.includes(card.uid);
            const isWiggling = wigglingUids.includes(card.uid);
            const isFlipped = isMatched || flippedUids.includes(card.uid);
            const cardState = isMatched
              ? "matched"
              : isWiggling
                ? "wiggle"
                : peeking
                  ? "peek"
                  : isFlipped
                    ? "flipped"
                    : "hidden";

            return (
              <button
                key={card.uid}
                ref={(el) => {
                  if (el) cardRefs.current.set(card.uid, el);
                  else cardRefs.current.delete(card.uid);
                }}
                type="button"
                className={`mem-card${isFlipped ? " flipped" : ""}${isMatched ? " matched" : ""}${isWiggling ? " wiggle" : ""}`}
                aria-label={
                  isFlipped
                    ? `${card.item.label}${isMatched ? " matched" : ""}`
                    : "Memory card"
                }
                aria-pressed={isFlipped}
                data-testid={`memory-card-${card.uid}`}
                data-pair-id={card.pairId}
                data-card-state={cardState}
                onClick={() => handleCardTap(card)}
              >
                <span className="mem-inner">
                  <span className="mem-face mem-back" aria-hidden="true">
                    <svg viewBox="0 0 100 100" aria-hidden="true">
                      <path
                        d="M50 12l9.5 24.5L85 39l-19.5 16.5L71.5 81 50 67 28.5 81l6-25.5L15 39l25.5-2.5z"
                        fill="#FFD93D"
                      />
                      <circle cx="43" cy="47" r="3" fill="#8A5A00" />
                      <circle cx="57" cy="47" r="3" fill="#8A5A00" />
                      <path
                        d="M43 56q7 6 14 0"
                        stroke="#8A5A00"
                        strokeWidth="3.4"
                        fill="none"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <span className="mem-face mem-front" aria-hidden="true">
                    <MemoryCardArt
                      artKey={card.item.artKey}
                      accentColor={card.item.accentColor}
                    />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className={`memory-next${roundDone ? " ready" : ""}`}
        id="memoryNext"
        data-testid="memory-next-button"
        aria-label="Next round"
        onClick={() => startNewRound(activeTheme.id)}
      >
        ➜
      </button>
    </main>
  );
}
