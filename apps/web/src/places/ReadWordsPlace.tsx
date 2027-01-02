import type { ReadWordItem, ReadWordsPack } from "@alw/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AudioSequencer } from "../audio/AudioSequencer.ts";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";
import { spawnConfettiBurst, spawnSparkles } from "./effects.ts";
import {
  evaluateSliderLetters,
  findSettledLetterIndex,
  getDotPos,
  rdMagnet,
} from "./tracing/readWordsMath.ts";
import {
  RecordedVoiceEngine,
  type RecordedAudioTraceEntry,
} from "./tracing/recordedAudio.ts";
import { TracingArt } from "./tracing/TracingArt.tsx";
import { VoiceStatusPill } from "./tracing/VoiceStatusPill.tsx";
import "./tracing/tracing.css";

interface ReadWordsPlaceProps {
  readonly pack: ReadWordsPack;
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly voiceStatus?: "loading" | "ready" | "error";
  readonly voiceError?: string | null;
  readonly onRetryVoice?: () => void;
  readonly onGoHome: () => void;
}

interface ResumeSnapshot {
  wordIdx: number;
  raw: number;
  activeLetters: boolean[];
  doneWords: Set<string>;
}

/** Module-level resume snapshot so leaving mid-word (raw>0.02) restores exact position. */
let savedReadResume: ResumeSnapshot | null = null;

interface ReadDiagApi {
  getWordIndex: () => number;
  getWord: () => string;
  getRaw: () => number;
  getProg: () => number;
  getActiveLetters: () => readonly boolean[];
  isDone: () => boolean;
  isSplash: () => boolean;
  getAudioTrace: () => readonly RecordedAudioTraceEntry[];
  clearAudioTrace: () => void;
  getMissingVoiceCount: () => number;
  getStopCount: () => number;
}

export function resetReadWordsResumeState(): void {
  savedReadResume = null;
}

export function ReadWordsPlace({
  pack,
  audio,
  events,
  voiceStatus = "ready",
  voiceError = null,
  onRetryVoice,
  onGoHome,
}: ReadWordsPlaceProps) {
  const words = pack.words;
  const initialResume = savedReadResume && savedReadResume.raw > 0.02 ? savedReadResume : null;
  const startIdx = initialResume ? Math.min(words.length - 1, initialResume.wordIdx) : 0;
  const startWord = words[startIdx] ?? words[0]!;

  const [wordIdx, setWordIdx] = useState(startIdx);
  const [doneSet, setDoneSet] = useState<ReadonlySet<string>>(
    () => (initialResume ? new Set(initialResume.doneWords) : new Set()),
  );
  const [raw, setRaw] = useState(initialResume ? initialResume.raw : 0);
  const [activeLetters, setActiveLetters] = useState<boolean[]>(() =>
    initialResume
      ? [...initialResume.activeLetters]
      : new Array<boolean>(startWord.word.length).fill(false),
  );
  const [poppedIndex, setPoppedIndex] = useState<number | null>(null);
  const [clickPulsing, setClickPulsing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [wordDone, setWordDone] = useState(false);
  const [splashVisible, setSplashVisible] = useState(false);
  const [missingCount, setMissingCount] = useState(0);

  const item = words[wordIdx] ?? words[0]!;
  const n = item.word.length;
  const prog = rdMagnet(raw, n);
  const settledIdx = findSettledLetterIndex(raw, n);

  const sliderRef = useRef<HTMLDivElement | null>(null);
  const sparkLayerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ pointerId: number; startClientX: number; startRaw: number } | null>(null);
  const rawRef = useRef(raw);
  const activeRef = useRef<boolean[]>(activeLetters);
  const wordIdxRef = useRef(wordIdx);
  const doneSetRef = useRef<Set<string>>(new Set(doneSet));
  const wordDoneRef = useRef(false);
  const splashRef = useRef(false);
  const resumedOnceRef = useRef(Boolean(initialResume));
  const firstEntryRef = useRef(!initialResume);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const mountedRef = useRef(true);
  const openTsRef = useRef(Date.now());
  const stopCountRef = useRef(0);

  rawRef.current = raw;
  wordIdxRef.current = wordIdx;
  splashRef.current = splashVisible;

  const voice = useMemo(
    () =>
      new RecordedVoiceEngine({
        isMuted: () => audio.isMuted(),
        onGlobalStop: () => {
          stopCountRef.current += 1;
          audio.stopAll();
        },
        onMissingClip: () => {
          if (mountedRef.current) setMissingCount((c) => c + 1);
        },
      }),
    [audio],
  );

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current.length = 0;
  }, []);

  const stopAllPlaceActivity = useCallback(() => {
    clearTimers();
    voice.stopAll();
  }, [clearTimers, voice]);

  const armIdlePrompt = useCallback(() => {
    clearTimers();
    timersRef.current.push(
      setTimeout(() => {
        if (!mountedRef.current || wordDoneRef.current || dragRef.current) return;
        const url = pack.clipUrls?.["read-prompt"];
        voice.playLine([{ key: "read-prompt", ...(url ? { url } : {}) }]);
      }, 15000),
    );
  }, [clearTimers, pack.clipUrls, voice]);

  const getWordClipUrl = useCallback(
    (w: ReadWordItem): string | undefined =>
      pack.wordClipUrls?.[w.word] ?? pack.clipUrls?.[`read-say-${w.word.toLowerCase()}`],
    [pack.clipUrls, pack.wordClipUrls],
  );

  const getPhonemeClipUrl = useCallback(
    (sound: string): string | undefined =>
      pack.phonemeClipUrls?.[sound] ?? pack.clipUrls?.[`snd-${sound}`],
    [pack.clipUrls, pack.phonemeClipUrls],
  );

  // Preload active word clips
  useEffect(() => {
    const urls: (string | undefined)[] = [getWordClipUrl(item)];
    for (const ph of item.phonemes) {
      if (ph.sound) urls.push(getPhonemeClipUrl(ph.sound));
    }
    voice.preload(urls);
  }, [getPhonemeClipUrl, getWordClipUrl, item, voice]);

  // Place mount/unmount & mid-word resume persistence
  useEffect(() => {
    mountedRef.current = true;
    openTsRef.current = Date.now();
    events.record({ type: "place_open", placeId: "read-words" });
    return () => {
      mountedRef.current = false;
      if (rawRef.current > 0.02 && !wordDoneRef.current && !splashRef.current) {
        savedReadResume = {
          wordIdx: wordIdxRef.current,
          raw: rawRef.current,
          activeLetters: [...activeRef.current],
          doneWords: new Set(doneSetRef.current),
        };
      } else {
        savedReadResume = null;
      }
      stopAllPlaceActivity();
      events.record({
        type: "place_close",
        placeId: "read-words",
        durationMs: Math.max(0, Date.now() - openTsRef.current),
      });
    };
  }, [events, stopAllPlaceActivity]);

  // Initialize word when wordIdx changes (skip reset on initial mid-word resume)
  useEffect(() => {
    if (resumedOnceRef.current) {
      resumedOnceRef.current = false;
      armIdlePrompt();
      return;
    }

    clearTimers();
    const freshActive = new Array<boolean>(item.word.length).fill(false);
    activeRef.current = freshActive;
    rawRef.current = 0;
    wordDoneRef.current = false;
    setRaw(0);
    setActiveLetters(freshActive);
    setWordDone(false);
    setPoppedIndex(null);
    setSplashVisible(false);

    if (firstEntryRef.current) {
      firstEntryRef.current = false;
      const hiUrl = pack.clipUrls?.["read-hi"];
      voice.playLine([{ key: "read-hi", ...(hiUrl ? { url: hiUrl } : {}) }], {
        fallbackMs: 12000,
        onDone: armIdlePrompt,
      });
    } else {
      const wordUrl = getWordClipUrl(item);
      voice.playLine(
        [{ key: `read-say-${item.word.toLowerCase()}`, ...(wordUrl ? { url: wordUrl } : {}) }],
        { fallbackMs: 12000, onDone: armIdlePrompt },
      );
    }
  }, [armIdlePrompt, clearTimers, getWordClipUrl, item, pack.clipUrls, voice]);

  useEffect(() => {
    return audio.subscribe(() => {
      if (audio.isMuted()) {
        stopAllPlaceActivity();
      }
    });
  }, [audio, stopAllPlaceActivity]);

  const completeWord = useCallback(
    (targetItem: ReadWordItem) => {
      if (wordDoneRef.current) return;
      wordDoneRef.current = true;
      setWordDone(true);
      rawRef.current = 1;
      setRaw(1);
      const allOn = new Array<boolean>(targetItem.word.length).fill(true);
      activeRef.current = allOn;
      setActiveLetters(allOn);
      clearTimers();

      const nextDone = new Set(doneSetRef.current);
      nextDone.add(targetItem.word);
      doneSetRef.current = nextDone;
      setDoneSet(nextDone);

      const isFinalWord = wordIdxRef.current === words.length - 1;
      events.record({
        type: "success",
        placeId: "read-words",
        skillId: `read:${targetItem.word.toLowerCase()}`,
      });

      const layer = sparkLayerRef.current;
      if (layer) {
        const r = layer.getBoundingClientRect();
        spawnConfettiBurst(r.width / 2, r.height * 0.45, layer, "tracing-spark");
        spawnSparkles(layer, r.width / 2, r.height * 0.35, ["✨", "⭐"], 12, "tracing-spark");
      }

      // Wait min(420ms, remaining) so pending fast-sweep letters finish before whole word speaks
      const waitMs = Math.min(420, voice.getRemainingSweepMs());
      const startCelebration = () => {
        if (!mountedRef.current) return;
        voice.playPluck(5);
        const wordUrl = getWordClipUrl(targetItem);
        const wellUrl = pack.cheerClipUrls?.welldone ?? pack.clipUrls?.["read-welldone"];
        const seq: { key: string; url?: string }[] = [
          {
            key: `read-say-${targetItem.word.toLowerCase()}`,
            ...(wordUrl ? { url: wordUrl } : {}),
          },
          { key: "read-welldone", ...(wellUrl ? { url: wellUrl } : {}) },
        ];

        voice.playLine(seq, {
          fallbackMs: 11000,
          onDone: () => {
            if (!mountedRef.current) return;
            timersRef.current.push(
              setTimeout(() => {
                if (!mountedRef.current) return;
                if (isFinalWord) {
                  setSplashVisible(true);
                  voice.playPluck(5);
                  timersRef.current.push(setTimeout(() => voice.playPluck(7), 200));
                  const goodUrl = pack.cheerClipUrls?.goodjob ?? pack.clipUrls?.["read-goodjob"];
                  voice.playLine(
                    [{ key: "read-goodjob", ...(goodUrl ? { url: goodUrl } : {}) }],
                    {
                      fallbackMs: 9000,
                      onDone: () => {
                        if (!mountedRef.current) return;
                        timersRef.current.push(
                          setTimeout(() => {
                            if (!mountedRef.current) return;
                            doneSetRef.current = new Set();
                            setDoneSet(new Set());
                            setSplashVisible(false);
                            setWordIdx(0);
                          }, 180),
                        );
                      },
                    },
                  );
                } else {
                  setWordIdx((cur) => (cur + 1) % words.length);
                }
              }, 180),
            );
          },
        });
      };

      if (waitMs > 10) {
        timersRef.current.push(setTimeout(startCelebration, waitMs));
      } else {
        startCelebration();
      }
    },
    [clearTimers, events, getWordClipUrl, pack.cheerClipUrls, pack.clipUrls, voice, words.length],
  );

  const applyRawValue = useCallback(
    (nextRaw: number) => {
      if (wordDoneRef.current || !Number.isFinite(nextRaw)) return;
      const clamped = Math.max(0, Math.min(1, nextRaw));
      rawRef.current = clamped;
      setRaw(clamped);

      const nextProg = rdMagnet(clamped, item.word.length);
      const trans = evaluateSliderLetters(nextProg, item.word.length, activeRef.current);

      if (trans.activatedIndices.length > 0 || trans.deactivatedIndices.length > 0) {
        activeRef.current = trans.nextActive;
        setActiveLetters(trans.nextActive);
      }

      for (const idx of trans.deactivatedIndices) {
        voice.cancelLetterTurn(idx);
      }

      for (const idx of trans.activatedIndices) {
        const ph = item.phonemes[idx];
        setPoppedIndex(idx);
        setClickPulsing(true);
        timersRef.current.push(setTimeout(() => setClickPulsing(false), 320));
        if (!ph || ph.sound === null) {
          voice.playSilentTurn(idx, `${item.word}[${idx}]:null`);
        } else {
          const phUrl = getPhonemeClipUrl(ph.sound);
          voice.playPhoneme({
            letterIndex: idx,
            key: `snd-${ph.sound}`,
            ...(phUrl ? { url: phUrl } : {}),
            ...(ph.soft ? { softCarry: true } : {}),
          });
        }
      }

      if (clamped >= 0.97) {
        completeWord(item);
      }
    },
    [completeWord, getPhonemeClipUrl, item, voice],
  );

  const handleSliderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (wordDoneRef.current || splashRef.current) return;
    clearTimers();
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startRaw: rawRef.current,
    };
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events may not support capture
    }
    events.record({
      type: "attempt",
      placeId: "read-words",
      skillId: `read:${item.word.toLowerCase()}`,
    });
  };

  const handleSliderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const slider = sliderRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !slider) return;
    const rect = slider.getBoundingClientRect();
    if (rect.width <= 0) return;

    const native = e.nativeEvent as PointerEvent;
    const coalesced =
      typeof native.getCoalescedEvents === "function"
        ? native.getCoalescedEvents()
        : [];
    const list = coalesced.length > 0 ? coalesced : [native];
    for (const ev of list) {
      const cx = typeof ev.clientX === "number" ? ev.clientX : e.clientX;
      if (!Number.isFinite(cx) || !Number.isFinite(drag.startClientX)) continue;
      const dx = cx - drag.startClientX;
      applyRawValue(drag.startRaw + dx / rect.width);
    }
  };

  const handleSliderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    // Release mid-word: keep handle & darkened letters exactly where they are!
    if (!wordDoneRef.current) {
      armIdlePrompt();
    }
  };

  const handleSpeakerTap = () => {
    if (wordDoneRef.current || splashRef.current) return;
    voice.playDetentClick();
    const url = getWordClipUrl(item);
    voice.playLine([
      { key: `read-say-${item.word.toLowerCase()}`, ...(url ? { url } : {}) },
    ]);
  };

  const handlePrev = () => {
    voice.playPluck(2);
    setWordIdx((cur) => (cur + words.length - 1) % words.length);
  };

  const handleNext = () => {
    voice.playPluck(5);
    setWordIdx((cur) => (cur + 1) % words.length);
  };

  const handleSplashTap = () => {
    doneSetRef.current = new Set();
    setDoneSet(new Set());
    setSplashVisible(false);
    setWordIdx(0);
  };

  const handleHome = () => {
    onGoHome();
  };

  useEffect(() => {
    const win = window as unknown as { __ALW_READ__?: ReadDiagApi };
    win.__ALW_READ__ = {
      getWordIndex: () => wordIdxRef.current,
      getWord: () => words[wordIdxRef.current]?.word ?? "",
      getRaw: () => rawRef.current,
      getProg: () => rdMagnet(rawRef.current, words[wordIdxRef.current]?.word.length ?? 1),
      getActiveLetters: () => [...activeRef.current],
      isDone: () => wordDoneRef.current,
      isSplash: () => splashRef.current,
      getAudioTrace: () => voice.getTrace(),
      clearAudioTrace: () => voice.clearTrace(),
      getMissingVoiceCount: () => voice.getMissingKeys().length,
      getStopCount: () => stopCountRef.current,
    };
    return () => {
      delete win.__ALW_READ__;
    };
  }, [voice, words]);

  const lenClass = n >= 6 ? "xlong" : n > 3 ? "long" : "";
  const voiceNotice =
    voiceStatus === "error"
      ? (voiceError ?? "Voice couldn't load.")
      : missingCount > 0
        ? "Some phonics clips aren't ready yet."
        : null;

  return (
    <main
      className="read-scene"
      style={item.tint ? ({ "--rd-tint": item.tint } as React.CSSProperties) : undefined}
      data-word={item.word}
      data-done={String(wordDone)}
      data-raw={raw.toFixed(3)}
      data-prog={prog.toFixed(3)}
      aria-label="Read Words"
    >
      <button
        type="button"
        className="read-home-btn"
        data-testid="place-home-button"
        aria-label="Home"
        onClick={handleHome}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" fill="currentColor" />
        </svg>
      </button>

      <div className="read-progress" aria-label="Word progress">
        {words.map((w, idx) => (
          <span
            key={w.word}
            data-testid={`read-progress-dot-${idx}`}
            className={[
              "read-progress-dot",
              doneSet.has(w.word) ? "done" : "",
              idx === wordIdx ? "now" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        ))}
      </div>

      <section className="read-stage">
        <div className="read-wordwrap">
          <div className="read-top-row">
            <div className={`read-pic${wordDone ? " happy" : ""}`}>
              <TracingArt artKey={item.artKey} />
            </div>
            <button
              type="button"
              className="read-speaker-btn"
              data-testid="read-speaker-button"
              aria-label={`Hear word ${item.word}`}
              onClick={handleSpeakerTap}
            >
              <svg width="46" height="46" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zm2.5 0a7 7 0 0 1-3.5 6.1v-2.2A5 5 0 0 0 17 12a5 5 0 0 0-1.5-3.9V5.9A7 7 0 0 1 19 12z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>

          <div className={`read-letters ${lenClass}`.trim()} data-testid="read-letters">
            {item.word.split("").map((ch, idx) => (
              <span
                key={`${item.word}-${idx}`}
                data-testid={`read-letter-${idx}`}
                data-active={String(Boolean(activeLetters[idx]))}
                className={[
                  "read-letter",
                  activeLetters[idx] ? "on" : "",
                  poppedIndex === idx && activeLetters[idx] ? "pop" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {ch}
              </span>
            ))}
          </div>

          <div
            ref={sliderRef}
            className="read-slider"
            data-testid="read-slider"
            onPointerDown={handleSliderPointerDown}
            onPointerMove={handleSliderPointerMove}
            onPointerUp={handleSliderPointerUp}
            onPointerCancel={handleSliderPointerUp}
          >
            <div className="read-track">
              <div
                className="read-track-fill"
                style={{ width: `${(prog * 100).toFixed(2)}%` }}
              />
            </div>

            {item.word.split("").map((_, idx) => {
              const dotPos = getDotPos(idx, n);
              return (
                <span
                  key={idx}
                  data-testid={`read-dot-${idx}`}
                  style={{ left: `${(dotPos * 100).toFixed(2)}%` }}
                  className={[
                    "read-dot",
                    activeLetters[idx] ? "on" : "",
                    settledIdx === idx ? "now" : "",
                    poppedIndex === idx && activeLetters[idx] ? "pulse" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
              );
            })}

            <div
              data-testid="read-handle"
              style={{ left: `${(prog * 100).toFixed(2)}%` }}
              className={[
                "read-handle",
                settledIdx >= 0 && !wordDone ? "settled" : "",
                clickPulsing ? "clickpulse" : "",
                !dragging && !wordDone ? "wiggle" : "",
                wordDone ? "done" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {wordDone ? (
                <svg width="52" height="52" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h12m0 0l-5-5m5 5l-5 5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg width="52" height="52" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5v14l11-7z" fill="currentColor" />
                </svg>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="read-controls">
        <button
          type="button"
          className="read-ctrl-btn"
          data-testid="read-prev-button"
          aria-label="Previous word"
          onClick={handlePrev}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          className="read-ctrl-btn"
          data-testid="read-next-button"
          aria-label="Next word"
          onClick={handleNext}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {splashVisible && (
        <div
          className="read-splash"
          data-testid="read-goodjob-splash"
          role="button"
          tabIndex={0}
          onClick={handleSplashTap}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") handleSplashTap();
          }}
        >
          <div className="read-splash-pic">
            <TracingArt artKey="star" />
          </div>
          <div className="read-splash-text">Good Job!</div>
        </div>
      )}

      <div ref={sparkLayerRef} className="tracing-confetti-layer" aria-hidden="true" />

      <VoiceStatusPill
        message={voiceNotice}
        onRetry={() => {
          voice.clearMissingKeys();
          setMissingCount(0);
          onRetryVoice?.();
          handleSpeakerTap();
        }}
        testId="read-voice-retry"
      />
    </main>
  );
}
