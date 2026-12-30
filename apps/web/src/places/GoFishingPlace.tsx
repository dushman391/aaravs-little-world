import type { ContentPack } from "@alw/shared";
import { useEffect, useRef, type PointerEvent } from "react";
import {
  DEFAULT_PLACE_VOLUME,
  type AudioSequencer,
} from "../audio/AudioSequencer.ts";
import type { LocalEventBuffer } from "../events/eventBuffer.ts";
import { spawnConfettiBurst, spawnSparkles } from "./effects.ts";

interface GoFishingPlaceProps {
  readonly pack: ContentPack["goFishing"];
  readonly audio: AudioSequencer;
  readonly events: LocalEventBuffer;
  readonly onGoHome: () => void;
}

type HookMode = "idle" | "drag" | "dip" | "rise" | "carry" | "bucket";

interface FishEntity {
  id: string;
  el: HTMLDivElement;
  flip: HTMLDivElement;
  w: number;
  depth: number;
  scale: number;
  x: number;
  y: number;
  vx: number;
  phase: number;
  caught: boolean;
  flyScale: number;
}

interface PondState {
  running: boolean;
  raf: number;
  lastT: number;
  fish: FishEntity[];
  count: number;
  hook: {
    x: number;
    y: number;
    tx: number;
    ty: number;
    mode: HookMode;
    fish: FishEntity | null;
    pauseUntil: number;
    wasInWater: boolean;
  };
  dragging: boolean;
  pressAt: number;
  pressY: number;
  caughtOnce: boolean;
  bubbleAt: number;
  respawnTimers: Set<ReturnType<typeof setTimeout>>;
  fishUid: number;
}

const FISH_COLORS: readonly (readonly [string, string])[] = [
  ["#F28C3C", "#D96C1E"],
  ["#2A9D8F", "#1D7A6E"],
  ["#F28BA8", "#D95F8E"],
  ["#57B84B", "#3E9440"],
  ["#E4573D", "#C93B2E"],
  ["#8E6BC8", "#6F4FA8"],
  ["#F6B93B", "#E09A26"],
  ["#3E7CB1", "#2A5C8A"],
  ["#E86AA8", "#C44A86"],
  ["#35AC9D", "#248578"],
];

const FISH_COUNT = 9;
const MAX_BUCKET = 10;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function buildFishSvgMarkup(
  c1: string,
  c2: string,
  pattern: number,
  clipId: string,
): string {
  let deco = "";
  if (pattern === 0) {
    deco = `<path d="M62 14q8 26 0 52M82 16q7 24 0 48M100 22q5 18 0 36" stroke="${c2}" stroke-width="7" fill="none" opacity=".55" stroke-linecap="round"/>`;
  } else if (pattern === 1) {
    deco = `<g fill="${c2}" opacity=".5"><circle cx="64" cy="30" r="6"/><circle cx="84" cy="46" r="7"/><circle cx="56" cy="50" r="5"/><circle cx="98" cy="32" r="5"/></g>`;
  } else {
    deco = `<path d="M34 52q34 16 74 2-8 12-34 13-28 0-40-15z" fill="#FFFFFF" opacity=".45"/>`;
  }
  return (
    `<svg viewBox="0 0 120 80" aria-hidden="true">` +
    `<defs><clipPath id="${clipId}"><path d="M24 40Q48 12 84 16Q112 20 116 40Q112 60 84 64Q48 68 24 40Z"/></clipPath></defs>` +
    `<g class="fish-tail"><path d="M30 40L7 17Q15 40 7 63Z" fill="${c2}"/></g>` +
    `<path d="M52 17q12-13 28-9-6 8-16 11z" fill="${c2}"/>` +
    `<path d="M24 40Q48 12 84 16Q112 20 116 40Q112 60 84 64Q48 68 24 40Z" fill="${c1}"/>` +
    `<g clip-path="url(#${clipId})">${deco}` +
    `<ellipse cx="70" cy="10" rx="52" ry="18" fill="#FFFFFF" opacity=".28"/></g>` +
    `<path d="M56 48q14 4 12 16-12 2-18-8z" fill="${c2}" opacity=".9"/>` +
    `<path d="M88 22q8 18 0 36" stroke="${c2}" stroke-width="4" fill="none" opacity=".65" stroke-linecap="round"/>` +
    `<circle cx="102" cy="34" r="6.5" fill="#FFF"/><circle cx="103.5" cy="34" r="3.6" fill="#23272e"/><circle cx="105" cy="32.4" r="1.3" fill="#FFF"/>` +
    `<path d="M108 46q5 3 8 0" stroke="#7a4a2b" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<circle cx="96" cy="46" r="4.6" fill="#F9A8BC" opacity=".75"/>` +
    `</svg>`
  );
}

/**
 * Faithful port of the Muse Go Fishing scene (docs/port-specs/go-fishing.md):
 * - Layered storybook pond SVG, parallax depth fish (9 maintained), rAF swim + hook attraction
 * - Hook state machine: idle | drag | dip | rise | carry | bucket
 * - Ripples, mouth bubbles, bucket tail stack, badge pop, sparkles, 10! banner + confetti
 * - Arcing decorative release fish on bucket/wave tap
 * - Voice-only counting on landing (no synthetic splash SFX)
 */
export function GoFishingPlace({
  pack,
  audio,
  events,
  onGoHome,
}: GoFishingPlaceProps) {
  const sceneRef = useRef<HTMLElement | null>(null);
  const fishLayerRef = useRef<HTMLDivElement | null>(null);
  const hookElRef = useRef<HTMLDivElement | null>(null);
  const rodLineRef = useRef<SVGLineElement | null>(null);
  const rodLineHiRef = useRef<SVGLineElement | null>(null);
  const rodReelRef = useRef<SVGCircleElement | null>(null);
  const rodReelHubRef = useRef<SVGCircleElement | null>(null);
  const hookLineRef = useRef<SVGLineElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const bucketBtnRef = useRef<HTMLButtonElement | null>(null);
  const bucketTailsRef = useRef<SVGGElement | null>(null);
  const countElRef = useRef<HTMLSpanElement | null>(null);
  const releaseBtnRef = useRef<HTMLButtonElement | null>(null);
  const openedAtRef = useRef<number>(Date.now());

  const pondRef = useRef<PondState>({
    running: false,
    raf: 0,
    lastT: 0,
    fish: [],
    count: 0,
    hook: {
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      mode: "idle",
      fish: null,
      pauseUntil: 0,
      wasInWater: false,
    },
    dragging: false,
    pressAt: 0,
    pressY: 0,
    caughtOnce: false,
    bubbleAt: 0,
    respawnTimers: new Set(),
    fishUid: 0,
  });

  useEffect(() => {
    const startTs = Date.now();
    openedAtRef.current = startTs;
    events.record({
      type: "place_open",
      placeId: "go-fishing",
      skillId: "numeracy.count-1-10",
      ts: startTs,
    });

    const pond = pondRef.current;
    const sceneEl = sceneRef.current;
    const layerEl = fishLayerRef.current;
    if (!sceneEl || !layerEl) {
      return;
    }

    const pondSize = () => ({
      w: sceneEl.clientWidth || 800,
      h: sceneEl.clientHeight || 500,
    });
    const waterTop = () => pondSize().h * 0.24;
    const hookHomeY = () => pondSize().h * 0.195;
    const rodTip = () => {
      const s = pondSize();
      return { x: s.w * 0.3, y: s.h * 0.075 };
    };

    const drawFish = (f: FishEntity) => {
      f.el.style.transform = `translate(${f.x - f.w / 2}px,${f.y - f.w * 0.33}px) scale(${f.flyScale})`;
      f.flip.style.transform = `scaleX(${f.vx < 0 ? -1 : 1})`;
    };

    const drawHook = () => {
      const s = pondSize();
      const tip = rodTip();
      const hook = pond.hook;

      if (hookElRef.current) {
        hookElRef.current.style.transform = `translate(${hook.x}px,${hook.y}px)`;
      }
      hookElRef.current?.setAttribute("data-hook-mode", hook.mode);
      hookElRef.current?.setAttribute("data-hook-x", String(Math.round(hook.x)));
      hookElRef.current?.setAttribute("data-hook-y", String(Math.round(hook.y)));

      const baseX = -s.w * 0.02;
      const baseY = s.h * 0.3;
      if (rodLineRef.current) {
        rodLineRef.current.setAttribute("x1", String(baseX));
        rodLineRef.current.setAttribute("y1", String(baseY));
        rodLineRef.current.setAttribute("x2", String(tip.x));
        rodLineRef.current.setAttribute("y2", String(tip.y));
      }
      if (rodLineHiRef.current) {
        rodLineHiRef.current.setAttribute("x1", String(baseX));
        rodLineHiRef.current.setAttribute("y1", String(baseY - 3));
        rodLineHiRef.current.setAttribute("x2", String(tip.x));
        rodLineHiRef.current.setAttribute("y2", String(tip.y - 3));
      }
      const rx = baseX + (tip.x - baseX) * 0.34;
      const ry = baseY + (tip.y - baseY) * 0.34 + 12;
      if (rodReelRef.current) {
        rodReelRef.current.setAttribute("cx", String(rx));
        rodReelRef.current.setAttribute("cy", String(ry));
      }
      if (rodReelHubRef.current) {
        rodReelHubRef.current.setAttribute("cx", String(rx));
        rodReelHubRef.current.setAttribute("cy", String(ry));
      }
      if (hookLineRef.current) {
        hookLineRef.current.setAttribute("x1", String(tip.x));
        hookLineRef.current.setAttribute("y1", String(tip.y));
        hookLineRef.current.setAttribute("x2", String(hook.x));
        hookLineRef.current.setAttribute("y2", String(hook.y + 2));
      }
      if (hintRef.current && !pond.caughtOnce) {
        hintRef.current.style.left = `${s.w * 0.64}px`;
        hintRef.current.style.top = `${s.h * 0.54}px`;
      }
    };

    const bucketCenter = () => {
      const btn = bucketBtnRef.current;
      if (!btn) {
        const s = pondSize();
        return { x: 73, y: s.h - 80 };
      }
      const r = btn.getBoundingClientRect();
      const sr = sceneEl.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        const s = pondSize();
        return { x: 73, y: s.h - 80 };
      }
      return {
        x: r.left - sr.left + r.width / 2,
        y: r.top - sr.top + r.height * 0.36,
      };
    };

    const updateBucket = () => {
      sceneEl.setAttribute("data-bucket-count", String(pond.count));
      sceneEl.setAttribute("data-completed", String(pond.count >= MAX_BUCKET));
      if (countElRef.current) {
        countElRef.current.textContent = String(pond.count);
      }
      bucketBtnRef.current?.setAttribute(
        "aria-label",
        `Bucket of ${pond.count} fish — tap to let them go`,
      );
      releaseBtnRef.current?.classList.toggle("ready", pond.count >= MAX_BUCKET);

      const tails = bucketTailsRef.current;
      if (tails) {
        let html = "";
        const n = Math.min(5, pond.count);
        for (let i = 0; i < n; i += 1) {
          const x = 34 + i * 13;
          const rot = -24 + i * 12;
          const colorPair = FISH_COLORS[i % FISH_COLORS.length]!;
          html += `<path d="M${x} 44l-9-20q9 6 18 0z" fill="${colorPair[1]}" transform="rotate(${rot} ${x} 44)"/>`;
        }
        tails.innerHTML = html;
      }
    };

    const pondRipple = (x: number, y: number, big: boolean) => {
      const r = document.createElement("div");
      r.className = "ripple";
      const size = big ? 26 : 16;
      r.style.width = `${size}px`;
      r.style.height = `${size * 0.42}px`;
      r.style.left = `${x - size / 2}px`;
      r.style.top = `${y - size * 0.21}px`;
      r.style.zIndex = "6";
      sceneEl.appendChild(r);
      if (typeof r.animate === "function") {
        r.animate(
          [
            { transform: "scale(.5)", opacity: 0.95 },
            { transform: `scale(${big ? 4.4 : 3})`, opacity: 0 },
          ],
          {
            duration: big ? 1100 : 800,
            easing: "cubic-bezier(.2,.7,.3,1)",
          },
        ).onfinish = () => r.remove();
      } else {
        window.setTimeout(() => r.remove(), big ? 1120 : 820);
      }
    };

    const pondBubble = (f: FishEntity) => {
      const b = document.createElement("div");
      b.className = "fish-bubble-bit";
      const size = 5 + Math.random() * 8;
      b.style.width = `${size}px`;
      b.style.height = `${size}px`;
      b.style.left = `${f.x + f.w * 0.34 * (f.vx < 0 ? -1 : 1)}px`;
      b.style.top = `${f.y - 8}px`;
      sceneEl.appendChild(b);
      const rise = Math.max(30, f.y - waterTop() - 6);
      if (typeof b.animate === "function") {
        b.animate(
          [
            { transform: "translate(0,0)", opacity: 0.9 },
            { transform: `translate(${Math.random() * 16 - 8}px,-${rise}px)`, opacity: 0 },
          ],
          {
            duration: 1500 + Math.random() * 900,
            easing: "ease-out",
          },
        ).onfinish = () => b.remove();
      } else {
        window.setTimeout(() => b.remove(), 1600);
      }
    };

    const spawnFish = (anywhere: boolean): FishEntity => {
      const s = pondSize();
      const depth = Math.random();
      const scale = 0.62 + depth * 0.55;
      const w = Math.round((92 + Math.random() * 30) * scale);
      const el = document.createElement("div");
      const uid = ++pond.fishUid;
      const id = `fish-${uid}`;
      el.className = "pond-fish";
      el.dataset.testid = `pond-fish-${id}`;
      el.dataset.depth = depth > 0.55 ? "near" : depth < 0.3 ? "far" : "mid";
      el.style.width = `${w}px`;
      el.style.opacity = (0.72 + depth * 0.28).toFixed(2);
      el.style.zIndex = depth > 0.55 ? "5" : "3";
      if (depth < 0.3) {
        el.style.filter = "blur(0.7px) saturate(.9)";
      }
      const colors = FISH_COLORS[Math.floor(Math.random() * FISH_COLORS.length)]!;
      const flip = document.createElement("div");
      flip.className = "fish-flip";
      flip.innerHTML = buildFishSvgMarkup(
        colors[0],
        colors[1],
        Math.floor(Math.random() * 3),
        `fishClip${uid}`,
      );
      el.appendChild(flip);
      layerEl.appendChild(el);

      const dir = Math.random() < 0.5 ? -1 : 1;
      const f: FishEntity = {
        id,
        el,
        flip,
        w,
        depth,
        scale,
        x: anywhere ? Math.random() * s.w : dir > 0 ? -w - 10 : s.w + 10,
        y: s.h * (0.36 + depth * 0.46) + Math.random() * s.h * 0.05,
        vx: dir * (16 + Math.random() * 22) * (0.7 + depth * 0.5),
        phase: Math.random() * Math.PI * 2,
        caught: false,
        flyScale: 1,
      };
      pond.fish.push(f);
      drawFish(f);
      return f;
    };

    const catchFish = (f: FishEntity) => {
      const hook = pond.hook;
      f.caught = true;
      f.el.classList.add("caught");
      f.el.style.zIndex = "8";
      f.el.style.opacity = "1";
      f.el.style.filter = "";
      hook.fish = f;
      hook.mode = "carry";
      pond.caughtOnce = true;
      hintRef.current?.classList.add("hide");
      pondRipple(hook.x, Math.max(hook.y, waterTop() + 4), true);
    };

    const landInBucket = (f: FishEntity) => {
      const idx = pond.fish.indexOf(f);
      if (idx >= 0) pond.fish.splice(idx, 1);
      f.el.remove();
      pond.hook.fish = null;
      pond.hook.mode = "idle";
      pond.count = Math.min(MAX_BUCKET, pond.count + 1);
      updateBucket();

      const countEl = countElRef.current;
      if (countEl) {
        countEl.classList.remove("pop");
        void countEl.offsetWidth;
        countEl.classList.add("pop");
      }

      const bc = bucketCenter();
      spawnSparkles(sceneEl, bc.x, bc.y - 24, ["✨", "💧", "⭐"], 8, "fish-spark");

      events.record({
        type: "attempt",
        placeId: "go-fishing",
        skillId: "numeracy.count-1-10",
      });
      events.record({
        type: "success",
        placeId: "go-fishing",
        skillId: "numeracy.count-1-10",
      });

      const countWord = pack.countWords[pond.count - 1] ?? String(pond.count);
      const countClipUrl = pack.countClipUrls?.[pond.count];
      if (pond.count >= MAX_BUCKET) {
        const bannerEl = bannerRef.current;
        if (bannerEl) {
          bannerEl.classList.remove("show");
          void bannerEl.offsetWidth;
          bannerEl.classList.add("show");
        }
        const s = pondSize();
        spawnConfettiBurst(s.w / 2, s.h * 0.3, sceneEl, "fish-spark");
        // Voice only in Go Fishing (no synthetic splash SFX per spec)
        void audio.playQueue([
          {
            key: "num-10",
            voiceText: countWord,
            ...(countClipUrl !== undefined ? { voiceClipUrl: countClipUrl } : {}),
            volume: DEFAULT_PLACE_VOLUME,
          },
          {
            key: "read-welldone",
            voiceText: pack.bucketFullCue.voiceText,
            ...(pack.bucketFullCue.voiceClipUrl !== undefined
              ? { voiceClipUrl: pack.bucketFullCue.voiceClipUrl }
              : {}),
            volume: DEFAULT_PLACE_VOLUME,
          },
        ]);
      } else {
        void audio.say({
          voiceText: countWord,
          ...(countClipUrl !== undefined ? { voiceClipUrl: countClipUrl } : {}),
          volume: DEFAULT_PLACE_VOLUME,
        });
      }

      const timer = setTimeout(() => {
        pond.respawnTimers.delete(timer);
        if (pond.running && pond.fish.length < FISH_COUNT) {
          spawnFish(false);
        }
      }, 700);
      pond.respawnTimers.add(timer);
    };

    const tick = (t: number) => {
      if (!pond.running) return;
      const dt = Math.min(0.05, (t - pond.lastT) / 1000 || 0.016);
      pond.lastT = t;
      const s = pondSize();
      const hook = pond.hook;
      const wt = waterTop();

      // Fish swim, wrap around, and drift gently toward a lowered hook
      for (const f of pond.fish) {
        if (f.caught) continue;
        if ((hook.mode === "drag" || hook.mode === "dip") && hook.y > wt) {
          const dx = hook.x - f.x;
          const dy = hook.y - f.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 190 && dist > 26) {
            f.vx += clamp(dx, -1, 1) * 46 * dt * (1 - dist / 190);
            f.y += clamp(dy, -1, 1) * 26 * dt * (1 - dist / 190);
          }
        }
        const speed = clamp(Math.abs(f.vx), 14, 58);
        f.vx = (f.vx < 0 ? -1 : 1) * speed;
        f.x += f.vx * dt;
        f.y += Math.sin(t / 900 + f.phase) * 7 * dt;
        f.y = clamp(f.y, s.h * 0.32, s.h * 0.9);
        if (f.x < -f.w - 16) f.x = s.w + f.w * 0.4;
        if (f.x > s.w + f.w + 16) f.x = -f.w * 0.4;
        drawFish(f);
      }

      if (t > pond.bubbleAt) {
        pond.bubbleAt = t + 700 + Math.random() * 900;
        const free = pond.fish.filter((f) => !f.caught);
        if (free.length > 0) {
          pondBubble(free[Math.floor(Math.random() * free.length)]!);
        }
      }

      // Hook motion state machine
      const homeY = hookHomeY();
      if (hook.mode === "idle") {
        hook.y += (homeY - hook.y) * Math.min(1, dt * 4);
        hook.x += Math.sin(t / 1400) * 4 * dt;
      } else if (hook.mode === "drag" || hook.mode === "dip") {
        hook.x += (hook.tx - hook.x) * Math.min(1, dt * 7);
        const dy = hook.ty - hook.y;
        hook.y += clamp(dy, -260 * dt, 300 * dt);
        if (hook.mode === "dip" && Math.abs(dy) < 8) {
          if (!hook.pauseUntil) hook.pauseUntil = t + 320;
          if (t >= hook.pauseUntil) {
            hook.pauseUntil = 0;
            hook.mode = "rise";
          }
        }
        if (hook.y > wt + 8) {
          let best: FishEntity | null = null;
          let bestDist = 1e9;
          for (const f of pond.fish) {
            if (f.caught) continue;
            const ddx = f.x - hook.x;
            const ddy = f.y - (hook.y + 34);
            const d = Math.sqrt(ddx * ddx + ddy * ddy);
            if (d < bestDist) {
              bestDist = d;
              best = f;
            }
          }
          if (best && bestDist < 86) {
            catchFish(best);
          }
        }
      } else if (hook.mode === "rise") {
        hook.y -= 330 * dt;
        if (hook.y <= homeY) {
          hook.y = homeY;
          hook.mode = "idle";
        }
      } else if (hook.mode === "carry") {
        hook.y -= 300 * dt;
        if (hook.fish) {
          hook.fish.x = hook.x;
          hook.fish.y = hook.y + 52;
          hook.fish.vx = Math.abs(hook.fish.vx);
          drawFish(hook.fish);
        }
        if (hook.y <= homeY) {
          hook.y = homeY;
          hook.mode = "bucket";
        }
      } else if (hook.mode === "bucket") {
        const bc = bucketCenter();
        const f = hook.fish;
        if (f) {
          f.x += (bc.x - f.x) * Math.min(1, dt * 5.2);
          f.y += (bc.y - 14 - f.y) * Math.min(1, dt * 5.2);
          f.flyScale = Math.max(0.42, f.flyScale - dt * 1.5);
          drawFish(f);
          if (Math.abs(f.x - bc.x) < 16 && Math.abs(f.y - (bc.y - 14)) < 16) {
            landInBucket(f);
          }
        } else {
          hook.mode = "idle";
        }
      }

      const inWater = hook.y > wt;
      if (inWater && !hook.wasInWater) pondRipple(hook.x, wt + 6, false);
      if (!inWater && hook.wasInWater && hook.mode !== "carry") {
        pondRipple(hook.x, wt + 6, false);
      }
      hook.wasInWater = inWater;
      drawHook();
      pond.raf = requestAnimationFrame(tick);
    };

    // Build initial pond state
    layerEl.innerHTML = "";
    pond.fish = [];
    pond.count = 0;
    pond.caughtOnce = false;
    pond.dragging = false;
    pond.bubbleAt = 0;
    pond.fishUid = 0;
    const s = pondSize();
    pond.hook = {
      x: s.w * 0.56,
      y: hookHomeY(),
      tx: s.w * 0.56,
      ty: hookHomeY(),
      mode: "idle",
      fish: null,
      pauseUntil: 0,
      wasInWater: false,
    };
    hintRef.current?.classList.remove("hide");
    for (let i = 0; i < FISH_COUNT; i += 1) {
      spawnFish(true);
    }
    updateBucket();
    drawHook();

    pond.running = true;
    pond.lastT = performance.now();
    pond.raf = requestAnimationFrame(tick);

    const onResize = () => {
      const sz = pondSize();
      pond.hook.x = clamp(pond.hook.x, sz.w * 0.1, sz.w * 0.96);
      for (const f of pond.fish) {
        f.x = clamp(f.x, -f.w, sz.w + f.w);
        f.y = clamp(f.y, sz.h * 0.32, sz.h * 0.9);
        drawFish(f);
      }
      drawHook();
    };
    window.addEventListener("resize", onResize);

    // Expose tiny test helper for inspecting release/fish positions cleanly without altering behavior
    const debugHandle = {
      getCount: () => pond.count,
      getFishPositions: () =>
        pond.fish
          .filter((f) => !f.caught)
          .map((f) => ({ id: f.id, x: f.x, y: f.y, w: f.w, depth: f.depth })),
      getHook: () => ({
        x: pond.hook.x,
        y: pond.hook.y,
        tx: pond.hook.tx,
        ty: pond.hook.ty,
        mode: pond.hook.mode,
      }),
    };
    (window as unknown as { __ALW_FISHING__?: typeof debugHandle }).__ALW_FISHING__ =
      debugHandle;

    return () => {
      pond.running = false;
      pond.dragging = false;
      if (pond.raf) cancelAnimationFrame(pond.raf);
      for (const t of pond.respawnTimers) clearTimeout(t);
      pond.respawnTimers.clear();
      if (pond.hook.fish) {
        pond.hook.fish.caught = false;
        pond.hook.fish.el.classList.remove("caught");
        pond.hook.fish.flyScale = 1;
        pond.hook.fish.y = pondSize().h * 0.5;
        pond.hook.fish = null;
      }
      pond.hook.mode = "idle";
      pond.hook.y = hookHomeY();
      window.removeEventListener("resize", onResize);
      delete (window as unknown as { __ALW_FISHING__?: unknown }).__ALW_FISHING__;
      audio.stopAll();
      events.record({
        type: "place_close",
        placeId: "go-fishing",
        skillId: "numeracy.count-1-10",
        durationMs: Math.max(0, Date.now() - openedAtRef.current),
      });
    };
  }, [audio, events, pack]);

  const handleReleaseFish = () => {
    const pond = pondRef.current;
    const sceneEl = sceneRef.current;
    const bucketBtn = bucketBtnRef.current;
    if (!sceneEl) return;

    if (pond.count === 0) {
      if (bucketBtn && typeof bucketBtn.animate === "function") {
        bucketBtn.animate(
          [
            { transform: "rotate(0)" },
            { transform: "rotate(-4deg)" },
            { transform: "rotate(4deg)" },
            { transform: "rotate(0)" },
          ],
          { duration: 420, easing: "ease-in-out" },
        );
      }
      return;
    }

    const s = { w: sceneEl.clientWidth || 800, h: sceneEl.clientHeight || 500 };
    const r = bucketBtn?.getBoundingClientRect();
    const sr = sceneEl.getBoundingClientRect();
    const bc =
      r && (r.width > 0 || r.height > 0)
        ? { x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height * 0.36 }
        : { x: 73, y: s.h - 80 };

    const n = Math.min(6, pond.count);
    for (let i = 0; i < n; i += 1) {
      const colors = FISH_COLORS[i % FISH_COLORS.length]!;
      const el = document.createElement("div");
      el.className = "pond-fish";
      el.style.width = "74px";
      el.style.zIndex = "9";
      const flip = document.createElement("div");
      flip.className = "fish-flip";
      flip.innerHTML = buildFishSvgMarkup(
        colors[0],
        colors[1],
        i % 3,
        `fishRelClip${++pond.fishUid}`,
      );
      el.appendChild(flip);
      el.style.transform = `translate(${bc.x - 37}px,${bc.y - 24}px) scale(.5)`;
      sceneEl.appendChild(el);

      const tx = s.w * (0.34 + Math.random() * 0.52);
      const ty = s.h * (0.44 + Math.random() * 0.3);
      const mx = (bc.x + tx) / 2;
      const my = Math.min(bc.y, ty) - s.h * 0.22;

      if (typeof el.animate === "function") {
        const anim = el.animate(
          [
            {
              transform: `translate(${bc.x - 37}px,${bc.y - 24}px) scale(.5) rotate(-14deg)`,
              opacity: 1,
            },
            {
              transform: `translate(${mx - 37}px,${my - 24}px) scale(.9) rotate(8deg)`,
              opacity: 1,
              offset: 0.55,
            },
            {
              transform: `translate(${tx - 37}px,${ty - 24}px) scale(.85) rotate(0deg)`,
              opacity: 0.95,
            },
          ],
          {
            duration: 950 + i * 90,
            delay: i * 110,
            easing: "cubic-bezier(.3,.7,.4,1)",
            fill: "forwards",
          },
        );
        anim.onfinish = () => {
          const rip = document.createElement("div");
          rip.className = "ripple";
          rip.style.width = "26px";
          rip.style.height = `${26 * 0.42}px`;
          rip.style.left = `${tx - 13}px`;
          rip.style.top = `${ty - 26 * 0.21}px`;
          rip.style.zIndex = "6";
          sceneEl.appendChild(rip);
          if (typeof rip.animate === "function") {
            rip.animate(
              [
                { transform: "scale(.5)", opacity: 0.95 },
                { transform: "scale(4.4)", opacity: 0 },
              ],
              { duration: 1100, easing: "cubic-bezier(.2,.7,.3,1)" },
            ).onfinish = () => rip.remove();
          } else {
            rip.remove();
          }
          el.remove();
        };
      } else {
        el.remove();
      }
    }

    pond.count = 0;
    sceneEl.setAttribute("data-bucket-count", "0");
    sceneEl.setAttribute("data-completed", "false");
    if (countElRef.current) countElRef.current.textContent = "0";
    if (bucketTailsRef.current) bucketTailsRef.current.innerHTML = "";
    releaseBtnRef.current?.classList.remove("ready");
    bucketBtnRef.current?.setAttribute(
      "aria-label",
      "Bucket of 0 fish — tap to let them go",
    );

    void audio.say({
      voiceText: pack.releaseCue.voiceText,
      ...(pack.releaseCue.voiceClipUrl !== undefined
        ? { voiceClipUrl: pack.releaseCue.voiceClipUrl }
        : {}),
      volume: DEFAULT_PLACE_VOLUME,
    });
  };

  const handlePointerDown = (e: PointerEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("button")) return;
    const pond = pondRef.current;
    if (pond.count >= MAX_BUCKET) return;
    const hook = pond.hook;
    if (hook.mode === "carry" || hook.mode === "bucket") return;
    const sceneEl = sceneRef.current;
    if (!sceneEl) return;

    const r = sceneEl.getBoundingClientRect();
    const w = sceneEl.clientWidth || 800;
    const h = sceneEl.clientHeight || 500;
    const wt = h * 0.24;
    const px = (Number.isFinite(e.clientX) ? e.clientX : 0) - r.left;
    const py = (Number.isFinite(e.clientY) ? e.clientY : 0) - r.top;

    pond.dragging = true;
    pond.pressAt = Date.now();
    pond.pressY = py;
    hook.tx = clamp(px, w * 0.14, w * 0.94);
    hook.ty = clamp(Math.max(py, wt + 26), wt + 26, h * 0.9);
    hook.mode = "drag";
    hookElRef.current?.setAttribute("data-hook-mode", hook.mode);
    hintRef.current?.classList.add("hide");
    try {
      sceneEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
    e.preventDefault();
  };

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    const pond = pondRef.current;
    if (!pond.dragging || pond.hook.mode !== "drag") return;
    const sceneEl = sceneRef.current;
    if (!sceneEl) return;

    const r = sceneEl.getBoundingClientRect();
    const w = sceneEl.clientWidth || 800;
    const h = sceneEl.clientHeight || 500;
    const wt = h * 0.24;
    const px = (Number.isFinite(e.clientX) ? e.clientX : 0) - r.left;
    const py = (Number.isFinite(e.clientY) ? e.clientY : 0) - r.top;
    pond.hook.tx = clamp(px, w * 0.14, w * 0.94);
    pond.hook.ty = clamp(Math.max(py, wt + 20), wt + 20, h * 0.9);
  };

  const handlePointerUp = () => {
    const pond = pondRef.current;
    if (!pond.dragging) return;
    pond.dragging = false;
    const hook = pond.hook;
    if (hook.mode !== "drag") return;
    // Quick tap dips itself, pauses 320ms, then rises — no hold required
    if (Date.now() - pond.pressAt < 380 && hook.y < hook.ty - 12) {
      hook.mode = "dip";
    } else {
      hook.mode = "rise";
    }
    hookElRef.current?.setAttribute("data-hook-mode", hook.mode);
  };

  const handleLeave = () => {
    audio.stopAll();
    onGoHome();
  };

  return (
    <main
      ref={sceneRef}
      className="scene fishing-scene"
      id="fishingScene"
      data-place-screen="go-fishing"
      data-bucket-count="0"
      data-completed="false"
      aria-label="Go Fishing"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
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

      {/* Verbatim pond background SVG from docs/port-specs/go-fishing.md */}
      <svg className="fishing-bg" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="pondSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7cc7ec" />
            <stop offset="1" stopColor="#dff4fb" />
          </linearGradient>
          <linearGradient id="pondWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8fd4ee" />
            <stop offset=".18" stopColor="#4fa8d8" />
            <stop offset=".6" stopColor="#2e7cb6" />
            <stop offset="1" stopColor="#1f5e8c" />
          </linearGradient>
          <linearGradient id="pondSand" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e8cf96" />
            <stop offset="1" stopColor="#c9a45e" />
          </linearGradient>
        </defs>
        <rect width="1000" height="178" fill="url(#pondSky)" />
        <circle cx="878" cy="66" r="40" fill="#FFD93D" />
        <circle cx="878" cy="66" r="62" fill="#FFD93D" opacity=".22" />
        <g fill="#FFF" opacity=".94">
          <ellipse cx="180" cy="62" rx="92" ry="25" />
          <ellipse cx="240" cy="46" rx="58" ry="21" />
          <ellipse cx="600" cy="44" rx="74" ry="20" />
          <ellipse cx="652" cy="32" rx="44" ry="16" />
        </g>
        <path d="M0 178Q180 104 400 140T820 128T1000 150V190H0z" fill="#8cc084" />
        <path d="M0 186Q260 128 560 158T1000 162V196H0z" fill="#6da862" />
        <g>
          <rect x="66" y="96" width="13" height="62" rx="6" fill="#7a4a2b" />
          <circle cx="72" cy="82" r="42" fill="#3f7d5a" />
          <circle cx="40" cy="104" r="27" fill="#4c9268" />
          <circle cx="106" cy="104" r="27" fill="#4c9268" />
          <rect x="912" y="104" width="12" height="56" rx="6" fill="#7a4a2b" />
          <circle cx="918" cy="90" r="37" fill="#3f7d5a" />
          <circle cx="888" cy="110" r="23" fill="#4c9268" />
          <circle cx="948" cy="110" r="23" fill="#4c9268" />
          <rect x="452" y="116" width="10" height="44" rx="5" fill="#7a4a2b" />
          <circle cx="457" cy="104" r="29" fill="#4c9268" />
        </g>
        <rect y="168" width="1000" height="532" fill="url(#pondWater)" />
        <g fill="#FFF" opacity=".13">
          <path d="M120 168L300 700h90L260 168z" />
          <path d="M520 168L620 700h80L640 168z" />
          <path d="M820 168L860 700h70L900 168z" />
        </g>
        <g fill="none" stroke="#FFF" strokeWidth="4" opacity=".4" strokeLinecap="round">
          <path d="M90 220q40-12 80 0" />
          <path d="M640 206q46-13 92 0" />
          <path d="M330 252q36-10 72 0" />
          <path d="M790 286q40-11 80 0" />
        </g>
        <path d="M0 648Q260 606 540 636T1000 628V700H0z" fill="url(#pondSand)" opacity=".92" />
        <g fill="#b8a888">
          <ellipse cx="180" cy="672" rx="30" ry="11" />
          <ellipse cx="470" cy="684" rx="38" ry="12" />
          <ellipse cx="760" cy="668" rx="28" ry="10" />
          <ellipse cx="920" cy="684" rx="34" ry="11" />
        </g>
        <g stroke="#2e8b6e" strokeWidth="9" fill="none" strokeLinecap="round" opacity=".85">
          <path d="M96 660q-12-58 6-104" />
          <path d="M122 664q8-52-6-92" />
          <path d="M884 658q-10-54 8-98" />
          <path d="M912 662q10-48-4-86" />
          <path d="M560 676q-8-40 4-72" />
        </g>
        <g>
          <ellipse cx="238" cy="196" rx="46" ry="13" fill="#3f9d63" />
          <path d="M238 196l40-8a46 13 0 0 1-14 12z" fill="#2e7cb6" opacity=".55" />
          <circle cx="226" cy="186" r="10" fill="#F9A8BC" />
          <circle cx="226" cy="186" r="4.5" fill="#FFD93D" />
          <ellipse cx="812" cy="214" rx="38" ry="11" fill="#3f9d63" />
          <ellipse cx="700" cy="190" rx="30" ry="9" fill="#4cb374" />
        </g>
        <g stroke="#4c9268" strokeWidth="7" strokeLinecap="round">
          <path d="M22 196q-6-64 4-108" />
          <path d="M44 198q4-58-4-96" />
          <path d="M968 198q6-62-4-104" />
          <path d="M944 200q-4-54 4-90" />
        </g>
        <g fill="#8A6552">
          <ellipse cx="26" cy="86" rx="8" ry="20" />
          <ellipse cx="972" cy="92" rx="8" ry="20" />
        </g>
        <g>
          <path d="M0 700V612l238-26 10 30L56 648v52z" fill="#9a6a44" />
          <path d="M0 636l244-28M6 664l210-24" stroke="#7a4a2b" strokeWidth="7" />
          <path d="M52 620v80M128 612v66M202 604v44" stroke="#7a4a2b" strokeWidth="6" opacity=".65" />
          <rect x="216" y="586" width="18" height="66" rx="7" fill="#7a4a2b" />
        </g>
      </svg>

      <div ref={fishLayerRef} id="pondFishLayer" data-testid="fish-layer" />

      <svg className="fishing-line" id="fishingLineSvg" aria-hidden="true">
        <line
          ref={rodLineRef}
          id="rodLine"
          x1="0"
          y1="0"
          x2="0"
          y2="0"
          stroke="#7a4a2b"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <line
          ref={rodLineHiRef}
          id="rodLineHi"
          x1="0"
          y1="0"
          x2="0"
          y2="0"
          stroke="#a9744a"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle ref={rodReelRef} id="rodReel" r="17" fill="#37423C" />
        <circle ref={rodReelHubRef} id="rodReelHub" r="7" fill="#FFD93D" />
        <line
          ref={hookLineRef}
          id="hookLine"
          x1="0"
          y1="0"
          x2="0"
          y2="0"
          stroke="rgba(255,255,255,.92)"
          strokeWidth="3"
          strokeDasharray="1 7"
          strokeLinecap="round"
        />
      </svg>

      <div
        ref={hookElRef}
        className="fishing-hook"
        id="fishingHook"
        data-testid="fishing-hook"
        aria-hidden="true"
      >
        <svg viewBox="0 0 54 64">
          <circle cx="27" cy="12" r="11" fill="#E4573D" />
          <path d="M16 12a11 11 0 0 1 22 0z" fill="#FFF" />
          <path
            d="M27 23v16q0 14-13 14-11 0-11-11 0-8 8-9"
            fill="none"
            stroke="#5b6b7a"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path d="M11 37l-6-3 3 8z" fill="#5b6b7a" />
          <circle cx="27" cy="23" r="3.4" fill="#37423C" />
        </svg>
      </div>

      <div
        ref={hintRef}
        className="fishing-hint"
        id="fishingHint"
        data-testid="fishing-hint"
        aria-hidden="true"
      />

      <div
        ref={bannerRef}
        className="fishing-banner"
        id="fishingBanner"
        data-testid="fishing-banner"
        aria-hidden="true"
      >
        10!
      </div>

      <button
        ref={bucketBtnRef}
        type="button"
        className="fish-bucket"
        id="fishBucket"
        data-testid="fishing-bucket"
        aria-label="Bucket of 0 fish — tap to let them go"
        onClick={handleReleaseFish}
      >
        <span ref={countElRef} className="fish-count" id="fishCount" data-testid="fishing-count">
          0
        </span>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <g ref={bucketTailsRef} id="bucketFishTails" />
          <path
            d="M18 42h84l-9 66a10 10 0 0 1-10 8H37a10 10 0 0 1-10-8z"
            fill="#E4573D"
          />
          <path d="M18 42h84l-3 22H21z" fill="#C93B2E" />
          <ellipse cx="60" cy="42" rx="42" ry="9" fill="#7fc8e8" />
          <ellipse
            cx="60"
            cy="40"
            rx="42"
            ry="9"
            fill="none"
            stroke="#A82E35"
            strokeWidth="5"
          />
          <path
            d="M22 44q38-34 76 0"
            fill="none"
            stroke="#5b6b7a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M34 76q26 12 52 0"
            stroke="#FFF"
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
            opacity=".85"
          />
          <circle cx="60" cy="92" r="9" fill="#FFD93D" />
        </svg>
      </button>

      <button
        ref={releaseBtnRef}
        type="button"
        className="fish-release"
        id="fishRelease"
        data-testid="fishing-wave-button"
        aria-label="Let fish go"
        onClick={handleReleaseFish}
      >
        <span aria-hidden="true">🌊</span>
      </button>
    </main>
  );
}
