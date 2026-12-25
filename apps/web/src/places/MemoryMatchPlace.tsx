import type {
  ContentPack,
  MemoryCardItem,
  MemoryThemeId,
  MemoryThemePack,
} from "@alw/shared";
import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_PLACE_VOLUME,
  type AudioSequencer,
} from "../audio/AudioSequencer.ts";
import { PlaceChrome } from "../components/PlaceChrome.tsx";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";
import { MemoryCardArt } from "./MemoryCardArt.tsx";

interface MemoryMatchPlaceProps {
  readonly pack: ContentPack["memoryMatch"];
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly onGoHome: () => void;
  /** Override peek duration in tests */
  readonly peekDurationMs?: number;
  /** Override mismatch flip-back delay in tests */
  readonly mismatchDelayMs?: number;
}

interface DeckCard {
  readonly uid: string;
  readonly pairId: string;
  readonly item: MemoryCardItem;
}

function buildShuffledDeck(theme: MemoryThemePack, seedOffset = 0): DeckCard[] {
  const cards: DeckCard[] = [];
  for (const item of theme.pairs) {
    cards.push({ uid: `${theme.id}-${item.id}-a`, pairId: item.id, item });
    cards.push({ uid: `${theme.id}-${item.id}-b`, pairId: item.id, item });
  }
  // Deterministic friendly interleave shifted by seedOffset so cards aren't adjacent
  const shuffled = [...cards];
  let seed = 1337 + seedOffset * 97;
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const j = seed % (i + 1);
    const tmp = shuffled[i]!;
    shuffled[i] = shuffled[j]!;
    shuffled[j] = tmp;
  }
  return shuffled;
}

export function MemoryMatchPlace({
  pack,
  audio,
  events,
  onGoHome,
  peekDurationMs = 1500,
  mismatchDelayMs = 680,
}: MemoryMatchPlaceProps) {
  const [themeId, setThemeId] = useState<MemoryThemeId>(
    pack.themes[0]?.id ?? "animals",
  );
  const [roundNumber, setRoundNumber] = useState(1);

  const activeTheme =
    pack.themes.find((t) => t.id === themeId) ?? pack.themes[0]!;

  const [deck, setDeck] = useState<DeckCard[]>(() =>
    buildShuffledDeck(activeTheme, 1),
  );
  const [peeking, setPeeking] = useState(true);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [wigglingUids, setWigglingUids] = useState<string[]>([]);

  const openedAtRef = useRef<number>(Date.now());
  const mismatchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peekTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalPairs = activeTheme.pairs.length;
  const allMatched = matchedPairIds.length === totalPairs;

  useEffect(() => {
    const startTs = Date.now();
    openedAtRef.current = startTs;
    events.record({
      type: "place_open",
      placeId: "memory-match",
      skillId: "memory.visual-matching",
      ts: startTs,
    });

    return () => {
      if (mismatchTimerRef.current !== null) {
        clearTimeout(mismatchTimerRef.current);
      }
      if (peekTimerRef.current !== null) {
        clearTimeout(peekTimerRef.current);
      }
      audio.stopAll();
      events.record({
        type: "place_close",
        placeId: "memory-match",
        skillId: "memory.visual-matching",
        durationMs: Math.max(0, Date.now() - openedAtRef.current),
      });
    };
  }, [audio, events]);

  // Round-start peek window: show all 12 cards briefly, then flip face-down
  useEffect(() => {
    setPeeking(true);
    if (peekTimerRef.current !== null) {
      clearTimeout(peekTimerRef.current);
    }
    peekTimerRef.current = setTimeout(() => {
      setPeeking(false);
    }, peekDurationMs);

    return () => {
      if (peekTimerRef.current !== null) {
        clearTimeout(peekTimerRef.current);
      }
    };
  }, [themeId, roundNumber, peekDurationMs]);

  const startRound = (nextThemeId: MemoryThemeId, nextRound: number) => {
    if (mismatchTimerRef.current !== null) {
      clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    audio.stopAll();
    const theme = pack.themes.find((t) => t.id === nextThemeId) ?? activeTheme;
    setThemeId(theme.id);
    setRoundNumber(nextRound);
    setDeck(buildShuffledDeck(theme, nextRound));
    setFlippedUids([]);
    setMatchedPairIds([]);
    setWigglingUids([]);
  };

  const handleCardTap = (card: DeckCard) => {
    if (peeking || wigglingUids.length > 0) {
      return;
    }
    if (
      matchedPairIds.includes(card.pairId) ||
      flippedUids.includes(card.uid) ||
      flippedUids.length >= 2
    ) {
      return;
    }

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 1) {
      void audio.playSequence({
        voiceText: card.item.cue.voiceText,
        soundId: card.item.cue.soundId,
        volume: DEFAULT_PLACE_VOLUME,
      });
      return;
    }

    // Second card revealed — check pair
    const firstCard = deck.find((c) => c.uid === nextFlipped[0]);
    events.record({
      type: "attempt",
      placeId: "memory-match",
      skillId: "memory.visual-matching",
    });

    if (firstCard && firstCard.pairId === card.pairId) {
      const nextMatched = [...matchedPairIds, card.pairId];
      setMatchedPairIds(nextMatched);
      setFlippedUids([]);

      events.record({
        type: "success",
        placeId: "memory-match",
        skillId: "memory.visual-matching",
      });

      const isComplete = nextMatched.length === totalPairs;
      const cue = isComplete ? pack.completeCue : pack.matchCue;
      void audio.playSequence({
        voiceText: `${card.item.cue.voiceText}. ${cue.voiceText}`,
        soundId: cue.soundId,
        volume: DEFAULT_PLACE_VOLUME,
      });
      return;
    }

    // Gentle non-match: wiggle + flip back cleanly (no scores, timers, or losing)
    void audio.playSequence({
      voiceText: card.item.cue.voiceText,
      soundId: "flip",
      volume: DEFAULT_PLACE_VOLUME,
    });
    setWigglingUids(nextFlipped);

    mismatchTimerRef.current = setTimeout(() => {
      setWigglingUids([]);
      setFlippedUids([]);
      mismatchTimerRef.current = null;
    }, mismatchDelayMs);
  };

  const handleLeave = () => {
    audio.stopAll();
    onGoHome();
  };

  return (
    <main
      className="place-screen memory-screen"
      data-place-screen="memory-match"
      data-theme={activeTheme.id}
      data-peeking={String(peeking)}
      data-matched-pairs={matchedPairIds.length}
      data-completed={String(allMatched)}
      aria-label="Memory Match"
    >
      <PlaceChrome
        title="Memory Match"
        onGoHome={handleLeave}
        rightControls={
          <div className="memory-themes" role="group" aria-label="Themes">
            {pack.themes.map((theme) => {
              const selected = theme.id === activeTheme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  className={`place-pill${selected ? " place-pill--active" : ""}`}
                  style={
                    selected
                      ? { backgroundColor: theme.accentColor, color: "#FFFFFF" }
                      : undefined
                  }
                  aria-pressed={selected}
                  data-testid={`memory-theme-${theme.id}`}
                  onClick={() => startRound(theme.id, roundNumber + 1)}
                >
                  {theme.label}
                </button>
              );
            })}
          </div>
        }
      />

      <section className="memory-stage" aria-label="Memory cards">
        <div className="memory-grid" data-testid="memory-grid">
          {deck.map((card) => {
            const isMatched = matchedPairIds.includes(card.pairId);
            const isWiggling = wigglingUids.includes(card.uid);
            const isRevealed =
              peeking || isMatched || flippedUids.includes(card.uid);
            const cardState = isMatched
              ? "matched"
              : isWiggling
                ? "wiggling"
                : peeking
                  ? "peek"
                  : isRevealed
                    ? "flipped"
                    : "hidden";

            return (
              <button
                key={card.uid}
                type="button"
                className={`memory-card memory-card--${cardState}`}
                aria-label={
                  isRevealed
                    ? `${card.item.label}${isMatched ? " matched" : ""}`
                    : "Hidden card"
                }
                aria-pressed={isRevealed}
                data-testid={`memory-card-${card.uid}`}
                data-pair-id={card.pairId}
                data-card-state={cardState}
                onClick={() => handleCardTap(card)}
              >
                {isRevealed ? (
                  <span className="memory-card__face memory-card__face--front">
                    <MemoryCardArt
                      artKey={card.item.artKey}
                      accentColor={card.item.accentColor}
                    />
                    <span className="memory-card__label">{card.item.label}</span>
                    {isMatched ? (
                      <span
                        className="memory-card__star"
                        data-testid={`memory-star-${card.uid}`}
                        aria-hidden="true"
                      >
                        ★
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span className="memory-card__face memory-card__face--back">
                    <span className="memory-card__pattern" aria-hidden="true">
                      ✦
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {allMatched ? (
          <div className="memory-complete-banner" data-testid="memory-complete-banner">
            <button
              type="button"
              className="place-action-button"
              data-testid="memory-play-again"
              onClick={() => startRound(activeTheme.id, roundNumber + 1)}
            >
              Play Again
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}
