import type { SoundEffectId } from "@alw/shared";
import {
  AudioSequencer,
  type AudioPlaybackDriver,
  type PlaybackHandle,
} from "./AudioSequencer.ts";

interface SoundToneStep {
  readonly freq: number;
  readonly startSec: number;
  readonly durationSec: number;
  readonly type: OscillatorType;
}

const SOUND_PATTERNS: Record<SoundEffectId, readonly SoundToneStep[]> = {
  twinkle: [
    { freq: 659.25, startSec: 0, durationSec: 0.14, type: "sine" },
    { freq: 880, startSec: 0.12, durationSec: 0.22, type: "sine" },
  ],
  lullaby: [
    { freq: 523.25, startSec: 0, durationSec: 0.22, type: "sine" },
    { freq: 659.25, startSec: 0.2, durationSec: 0.22, type: "sine" },
    { freq: 587.33, startSec: 0.4, durationSec: 0.32, type: "sine" },
  ],
  splash: [
    { freq: 340, startSec: 0, durationSec: 0.1, type: "triangle" },
    { freq: 520, startSec: 0.08, durationSec: 0.14, type: "sine" },
    { freq: 440, startSec: 0.18, durationSec: 0.14, type: "sine" },
  ],
  wave: [
    { freq: 320, startSec: 0, durationSec: 0.18, type: "sine" },
    { freq: 420, startSec: 0.14, durationSec: 0.2, type: "sine" },
    { freq: 540, startSec: 0.28, durationSec: 0.24, type: "sine" },
  ],
  flip: [{ freq: 480, startSec: 0, durationSec: 0.09, type: "triangle" }],
  sparkle: [
    { freq: 587.33, startSec: 0, durationSec: 0.11, type: "sine" },
    { freq: 783.99, startSec: 0.09, durationSec: 0.12, type: "sine" },
    { freq: 1046.5, startSec: 0.18, durationSec: 0.22, type: "sine" },
  ],
  "animal-chime": [
    { freq: 440, startSec: 0, durationSec: 0.12, type: "triangle" },
    { freq: 554.37, startSec: 0.11, durationSec: 0.18, type: "sine" },
  ],
  "sea-bubble": [
    { freq: 392, startSec: 0, durationSec: 0.1, type: "sine" },
    { freq: 587.33, startSec: 0.09, durationSec: 0.16, type: "sine" },
  ],
  "yummy-pop": [
    { freq: 523.25, startSec: 0, durationSec: 0.09, type: "triangle" },
    { freq: 783.99, startSec: 0.08, durationSec: 0.15, type: "sine" },
  ],
};

function createAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function createBrowserAudioDriver(): AudioPlaybackDriver {
  let sharedCtx: AudioContext | null = null;

  const ensureContext = (): AudioContext | null => {
    if (!sharedCtx) {
      sharedCtx = createAudioContext();
    }
    if (sharedCtx && sharedCtx.state === "suspended") {
      void sharedCtx.resume().catch(() => undefined);
    }
    return sharedCtx;
  };

  return {
    playVoice({ text, clipUrl, volume }): PlaybackHandle {
      // Real recorded voice clip (from private R2 signed URLs in production packs)
      if (clipUrl && typeof Audio !== "undefined") {
        let settled = false;
        let resolveDone!: () => void;
        const done = new Promise<void>((resolve) => {
          resolveDone = resolve;
        });

        const audio = new Audio(clipUrl);
        audio.volume = volume;
        audio.loop = false;

        const finish = () => {
          if (settled) return;
          settled = true;
          audio.onended = null;
          audio.onerror = null;
          resolveDone();
        };

        audio.onended = finish;
        audio.onerror = finish;
        void audio.play().catch(finish);

        return {
          done,
          stop: () => {
            try {
              audio.pause();
              audio.currentTime = 0;
            } catch {
              // Ignore seek errors before metadata finishes loading
            }
            finish();
          },
        };
      }

      // Repo-safe dev fallback: Web Speech API with deterministic fallback timer
      // so headless browsers (or devices without speech voices) never hang.
      let settled = false;
      let resolveDone!: () => void;
      const done = new Promise<void>((resolve) => {
        resolveDone = resolve;
      });

      const estimatedMs = Math.min(1100, Math.max(240, text.length * 42));
      let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

      const finish = () => {
        if (settled) return;
        settled = true;
        if (fallbackTimer !== null) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        resolveDone();
      };

      const synth =
        typeof window !== "undefined" && "speechSynthesis" in window
          ? window.speechSynthesis
          : null;

      if (synth && typeof SpeechSynthesisUtterance !== "undefined") {
        try {
          synth.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.volume = volume;
          utterance.rate = 0.92;
          utterance.pitch = 1.05;
          utterance.onend = finish;
          utterance.onerror = finish;
          synth.speak(utterance);
        } catch {
          // Fall through to deterministic timer
        }
      }

      fallbackTimer = setTimeout(finish, estimatedMs);

      return {
        done,
        stop: () => {
          try {
            synth?.cancel();
          } catch {
            // Ignore cancellation errors on unsupported environments
          }
          finish();
        },
      };
    },

    playSound({ soundId, volume }): PlaybackHandle {
      const steps = SOUND_PATTERNS[soundId];
      const totalDurationMs = Math.ceil(
        Math.max(...steps.map((s) => s.startSec + s.durationSec), 0.15) * 1000,
      );

      let settled = false;
      let resolveDone!: () => void;
      const done = new Promise<void>((resolve) => {
        resolveDone = resolve;
      });

      const oscillators: OscillatorNode[] = [];
      const gains: GainNode[] = [];
      let endTimer: ReturnType<typeof setTimeout> | null = null;

      const finish = () => {
        if (settled) return;
        settled = true;
        if (endTimer !== null) {
          clearTimeout(endTimer);
          endTimer = null;
        }
        resolveDone();
      };

      const ctx = ensureContext();
      if (ctx) {
        const now = ctx.currentTime;
        for (const step of steps) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = step.type;
          osc.frequency.setValueAtTime(step.freq, now + step.startSec);
          const peak = Math.max(0.01, volume * 0.22);
          gain.gain.setValueAtTime(0.0001, now + step.startSec);
          gain.gain.exponentialRampToValueAtTime(peak, now + step.startSec + 0.02);
          gain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + step.startSec + step.durationSec,
          );
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + step.startSec);
          osc.stop(now + step.startSec + step.durationSec + 0.02);
          oscillators.push(osc);
          gains.push(gain);
        }
      }

      endTimer = setTimeout(finish, totalDurationMs);

      return {
        done,
        stop: () => {
          for (const gain of gains) {
            try {
              gain.gain.cancelScheduledValues(0);
              gain.gain.value = 0;
              gain.disconnect();
            } catch {
              // Ignore teardown errors
            }
          }
          for (const osc of oscillators) {
            try {
              osc.stop();
              osc.disconnect();
            } catch {
              // Ignore already-stopped oscillator errors
            }
          }
          finish();
        },
      };
    },
  };
}

export const audioSequencer = new AudioSequencer(createBrowserAudioDriver());

if (typeof window !== "undefined") {
  (
    window as unknown as {
      __ALW_AUDIO__?: {
        getPhase: () => string;
        isPlaying: () => boolean;
        getStopCount: () => number;
        getTrace: () => ReturnType<AudioSequencer["getTrace"]>;
      };
    }
  ).__ALW_AUDIO__ = {
    getPhase: () => audioSequencer.getPhase(),
    isPlaying: () => audioSequencer.isPlaying(),
    getStopCount: () => audioSequencer.getStopCount(),
    getTrace: () => audioSequencer.getTrace(),
  };
}
