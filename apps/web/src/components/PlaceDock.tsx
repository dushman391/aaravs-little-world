import { isPlayablePlace, type PlaceDefinition, type PlaceId } from "@alw/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { PlaceIcon, PlaceIconDefs } from "./PlaceIcon.tsx";

interface MedallionPalette {
  readonly bg: string;
  readonly shade: string;
  readonly landscape: readonly [number, number];
  readonly portrait: readonly [number, number];
}

const MEDALLION_META: Record<PlaceId, MedallionPalette> = {
  "nursery-rhymes": { bg: "#EC5D46", shade: "#B93D29", landscape: [0.14, 0.24], portrait: [0.25, 0.11] },
  "go-fishing":     { bg: "#1CA898", shade: "#11756A", landscape: [0.14, 0.79], portrait: [0.75, 0.13] },
  "school-day":     { bg: "#FFE066", shade: "#D4A322", landscape: [0.37, 0.19], portrait: [0.25, 0.27] },
  "memory-match":   { bg: "#228FE0", shade: "#1662A3", landscape: [0.50, 0.48], portrait: [0.75, 0.29] },
  "spinning-globe": { bg: "#FFE066", shade: "#D4A322", landscape: [0.63, 0.19], portrait: [0.25, 0.43] },
  "sleepy-stars":   { bg: "#2B3654", shade: "#1A2238", landscape: [0.86, 0.24], portrait: [0.75, 0.45] },
  "lines-patterns": { bg: "#57B84B", shade: "#36852C", landscape: [0.22, 0.50], portrait: [0.25, 0.59] },
  "write-letters":  { bg: "#FFE066", shade: "#D4A322", landscape: [0.38, 0.80], portrait: [0.75, 0.61] },
  "sink-or-float":  { bg: "#228FE0", shade: "#1662A3", landscape: [0.62, 0.80], portrait: [0.25, 0.75] },
  "picture-puzzle": { bg: "#1CA898", shade: "#11756A", landscape: [0.86, 0.79], portrait: [0.75, 0.77] },
  "read-words":     { bg: "#EC5D46", shade: "#B93D29", landscape: [0.78, 0.50], portrait: [0.50, 0.90] },
};

const LAUNCH_DELAY_MS = 190;
const DRAG_THRESHOLD_PX = 9;
const MAX_THROW_SPEED = 16;

interface BodyState {
  readonly id: PlaceId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  scale: number;
  vscale: number;
  dragging: boolean;
  spawnDelay: number;
  spawned: boolean;
}

interface Ripple {
  readonly key: number;
  readonly x: number;
  readonly y: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function computeRadius(w: number, h: number): number {
  if (h > w) {
    return Math.max(38, Math.min(56, Math.min(w / 5.4, h / 13.4)));
  }
  return Math.max(36, Math.min(68, Math.min(w / 10.6, h / 7.1)));
}

interface PlaceDockProps {
  readonly places: readonly PlaceDefinition[];
  readonly selectedPlaceId: PlaceId | null;
  readonly onSelectPlace: (placeId: PlaceId) => void;
}

export function PlaceDock({
  places,
  selectedPlaceId,
  onSelectPlace,
}: PlaceDockProps) {
  const dockRef = useRef<HTMLElement | null>(null);
  const btnRefs = useRef<Map<PlaceId, HTMLButtonElement>>(new Map());
  const bodiesRef = useRef<BodyState[]>([]);
  const dimsRef = useRef({ width: 1024, height: 700, radius: 64 });
  const dragStateRef = useRef<{
    id: PlaceId;
    pointerId: number;
    moved: number;
    lastX: number;
    lastY: number;
    lastT: number;
  } | null>(null);
  const suppressedClickRef = useRef<PlaceId | null>(null);
  const launchTimerRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const rippleKeyRef = useRef(0);

  const [launchingPlaceId, setLaunchingPlaceId] = useState<PlaceId | null>(null);
  const [poppedPlaceId, setPoppedPlaceId] = useState<PlaceId | null>(null);
  const [draggingPlaceId, setDraggingPlaceId] = useState<PlaceId | null>(null);
  const [ripples, setRipples] = useState<readonly Ripple[]>([]);

  const applyTransform = useCallback((b: BodyState) => {
    const el = btnRefs.current.get(b.id);
    if (!el) return;
    el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.rot.toFixed(2)}deg) scale(${b.scale.toFixed(3)})`;
  }, []);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current !== null) window.clearTimeout(launchTimerRef.current);
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;

    const measure = () => {
      const rect = dock.getBoundingClientRect();
      const width = rect.width || window.innerWidth || 1024;
      const height = rect.height || window.innerHeight || 700;
      const radius = computeRadius(width, height);
      dimsRef.current = { width, height, radius };
      dock.style.setProperty("--medallion-d", `${(radius * 2).toFixed(1)}px`);
      return { width, height, radius };
    };

    const { width, height, radius } = measure();
    const isPortrait = height > width;
    const reduced = prefersReducedMotion();
    const cx = width * 0.5;
    const cy = height * 0.52;

    const bodies: BodyState[] = places.map((place, index) => {
      const meta = MEDALLION_META[place.id];
      const [hx, hy] = isPortrait ? meta.portrait : meta.landscape;
      const tx = Math.max(radius + 10, Math.min(width - radius - 10, hx * width));
      const ty = Math.max(radius + 14, Math.min(height - radius - 12, hy * height));

      if (reduced) {
        return {
          id: place.id,
          x: tx,
          y: ty,
          vx: 0,
          vy: 0,
          rot: 0,
          vrot: 0,
          scale: 1,
          vscale: 0,
          dragging: false,
          spawnDelay: 0,
          spawned: true,
        };
      }

      const ang = Math.atan2(ty - cy, tx - cx);
      return {
        id: place.id,
        x: cx + (tx - cx) * 0.76,
        y: cy + (ty - cy) * 0.76,
        vx: Math.cos(ang) * (2.8 + (index % 3) * 0.55),
        vy: Math.sin(ang) * (2.8 + (index % 3) * 0.55),
        rot: index % 2 === 0 ? -9 : 9,
        vrot: index % 2 === 0 ? 0.9 : -0.9,
        scale: 0.14,
        vscale: 0.22,
        dragging: false,
        spawnDelay: index * 42,
        spawned: false,
      };
    });

    bodiesRef.current = bodies;
    for (const b of bodies) {
      applyTransform(b);
    }

    const onResize = () => {
      const prev = dimsRef.current;
      const next = measure();
      const prevPortrait = prev.height > prev.width;
      const nextPortrait = next.height > next.width;

      for (const b of bodiesRef.current) {
        if (prevPortrait !== nextPortrait) {
          const meta = MEDALLION_META[b.id];
          const [hx, hy] = nextPortrait ? meta.portrait : meta.landscape;
          b.x = hx * next.width;
          b.y = hy * next.height;
          b.vx = 0;
          b.vy = 0;
        } else if (prev.width > 0 && prev.height > 0) {
          b.x = (b.x / prev.width) * next.width;
          b.y = (b.y / prev.height) * next.height;
        }
        b.x = Math.max(next.radius + 8, Math.min(next.width - next.radius - 8, b.x));
        b.y = Math.max(next.radius + 10, Math.min(next.height - next.radius - 10, b.y));
        applyTransform(b);
      }
    };

    window.addEventListener("resize", onResize);

    if (reduced) {
      return () => window.removeEventListener("resize", onResize);
    }

    const spawnStart = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const { width: w, height: h, radius: r } = dimsRef.current;
      const minLeft = r + 8;
      const maxRight = w - r - 8;
      const minTop = r + 10;
      const maxBot = h - r - 10;
      const list = bodiesRef.current;

      for (const b of list) {
        if (!b.spawned) {
          if (now - spawnStart >= b.spawnDelay) {
            b.spawned = true;
          } else {
            const el = btnRefs.current.get(b.id);
            if (el) el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) scale(0.01)`;
            continue;
          }
        }

        const targetScale = b.dragging ? 1.09 : 1;
        b.vscale += (targetScale - b.scale) * 0.22;
        b.vscale *= 0.72;
        b.scale += b.vscale;
        if (!b.dragging && Math.abs(b.scale - 1) < 0.002 && Math.abs(b.vscale) < 0.002) {
          b.scale = 1;
          b.vscale = 0;
        }

        if (!b.dragging) {
          b.vx *= 0.945;
          b.vy *= 0.945;
          if (Math.hypot(b.vx, b.vy) < 0.06) {
            b.vx = 0;
            b.vy = 0;
          } else {
            b.x += b.vx;
            b.y += b.vy;
          }

          b.vrot += (0 - b.rot) * 0.01;
          b.vrot *= 0.88;
          b.rot += b.vrot;
          if (Math.abs(b.rot) < 0.08 && Math.abs(b.vrot) < 0.05) {
            b.rot = 0;
            b.vrot = 0;
          }

          if (b.x < minLeft) { b.x = minLeft; b.vx = Math.abs(b.vx) * 0.72; b.vrot += b.vy * 0.05; }
          if (b.x > maxRight) { b.x = maxRight; b.vx = -Math.abs(b.vx) * 0.72; b.vrot -= b.vy * 0.05; }
          if (b.y < minTop) { b.y = minTop; b.vy = Math.abs(b.vy) * 0.72; b.vrot -= b.vx * 0.05; }
          if (b.y > maxBot) { b.y = maxBot; b.vy = -Math.abs(b.vy) * 0.72; b.vrot += b.vx * 0.05; }
        }
      }

      // Elastic circle-circle collision resolution
      const minDist = r * 2 + 10;
      for (let pass = 0; pass < 2; pass += 1) {
        for (let i = 0; i < list.length; i += 1) {
          for (let j = i + 1; j < list.length; j += 1) {
            const a = list[i]!;
            const b = list[j]!;
            if (!a.spawned || !b.spawned) continue;
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let dist = Math.hypot(dx, dy);
            if (dist < 0.01) {
              dx = 1;
              dy = 0;
              dist = 1;
            }
            if (dist < minDist) {
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = minDist - dist;

              if (a.dragging && !b.dragging) {
                b.x += nx * overlap;
                b.y += ny * overlap;
                b.vx += nx * 1.4 + a.vx * 0.48;
                b.vy += ny * 1.4 + a.vy * 0.48;
                b.vrot += (nx * a.vy - ny * a.vx) * 0.08;
              } else if (b.dragging && !a.dragging) {
                a.x -= nx * overlap;
                a.y -= ny * overlap;
                a.vx -= nx * 1.4 - b.vx * 0.48;
                a.vy -= ny * 1.4 - b.vy * 0.48;
                a.vrot -= (nx * b.vy - ny * b.vx) * 0.08;
              } else if (!a.dragging && !b.dragging) {
                a.x -= nx * overlap * 0.5;
                a.y -= ny * overlap * 0.5;
                b.x += nx * overlap * 0.5;
                b.y += ny * overlap * 0.5;

                const dvx = b.vx - a.vx;
                const dvy = b.vy - a.vy;
                const relVel = dvx * nx + dvy * ny;
                if (relVel < 0) {
                  const impulse = -(1 + 0.78) * relVel * 0.5;
                  a.vx -= impulse * nx;
                  a.vy -= impulse * ny;
                  b.vx += impulse * nx;
                  b.vy += impulse * ny;
                  if (Math.abs(relVel) > 1.8) {
                    a.vscale -= 0.03;
                    b.vscale -= 0.03;
                  }
                }
              }
            }
          }
        }
      }

      for (const b of list) {
        if (!b.spawned) continue;
        applyTransform(b);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [applyTransform, places]);

  const handleCanvasPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.target !== dockRef.current || prefersReducedMotion()) return;
    const dock = dockRef.current;
    if (!dock) return;
    const rect = dock.getBoundingClientRect();
    const rx = event.clientX - rect.left;
    const ry = event.clientY - rect.top;
    const { radius } = dimsRef.current;

    const key = ++rippleKeyRef.current;
    setRipples((prev) => [...prev.slice(-4), { key, x: rx, y: ry }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.key !== key));
    }, 500);

    for (const b of bodiesRef.current) {
      const dx = b.x - rx;
      const dy = b.y - ry;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < radius * 4.5) {
        const push = (1 - dist / (radius * 4.5)) * 5.2;
        b.vx += (dx / dist) * push;
        b.vy += (dy / dist) * push;
      }
    }
  };

  const handleMedallionPointerDown = (
    placeId: PlaceId,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    event.stopPropagation();
    const dock = dockRef.current;
    const body = bodiesRef.current.find((b) => b.id === placeId);
    if (!dock || !body) return;

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events in tests may not support capture
    }

    const rect = dock.getBoundingClientRect();
    const cx = event.clientX - rect.left;
    const cy = event.clientY - rect.top;

    body.dragging = true;
    body.vx = 0;
    body.vy = 0;
    setDraggingPlaceId(placeId);
    dragStateRef.current = {
      id: placeId,
      pointerId: event.pointerId,
      moved: 0,
      lastX: cx,
      lastY: cy,
      lastT: performance.now(),
    };
  };

  const handleMedallionPointerMove = (
    placeId: PlaceId,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    const drag = dragStateRef.current;
    if (!drag || drag.id !== placeId || drag.pointerId !== event.pointerId) return;
    const dock = dockRef.current;
    const body = bodiesRef.current.find((b) => b.id === placeId);
    if (!dock || !body) return;

    const rect = dock.getBoundingClientRect();
    const cx = event.clientX - rect.left;
    const cy = event.clientY - rect.top;
    const now = performance.now();
    const dt = Math.max(8, now - drag.lastT);
    const dx = cx - drag.lastX;
    const dy = cy - drag.lastY;
    drag.moved += Math.hypot(dx, dy);

    const { width, height, radius } = dimsRef.current;
    body.x = Math.max(radius + 6, Math.min(width - radius - 6, cx));
    body.y = Math.max(radius + 8, Math.min(height - radius - 8, cy));
    body.vx = body.vx * 0.45 + (dx / dt) * 16 * 0.55;
    body.vy = body.vy * 0.45 + (dy / dt) * 16 * 0.55;
    body.vrot = Math.max(-3.5, Math.min(3.5, dx * 0.12));

    drag.lastX = cx;
    drag.lastY = cy;
    drag.lastT = now;

    if (prefersReducedMotion()) {
      applyTransform(body);
    }
  };

  const endDrag = (
    placeId: PlaceId,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    const drag = dragStateRef.current;
    if (!drag || drag.id !== placeId || drag.pointerId !== event.pointerId) return;
    dragStateRef.current = null;

    const body = bodiesRef.current.find((b) => b.id === placeId);
    if (body) {
      body.dragging = false;
      const speed = Math.hypot(body.vx, body.vy);
      if (drag.moved < DRAG_THRESHOLD_PX) {
        body.vx *= 0.2;
        body.vy *= 0.2;
      } else {
        suppressedClickRef.current = placeId;
        window.setTimeout(() => {
          if (suppressedClickRef.current === placeId) {
            suppressedClickRef.current = null;
          }
        }, 140);
        if (speed > MAX_THROW_SPEED) {
          body.vx = (body.vx / speed) * MAX_THROW_SPEED;
          body.vy = (body.vy / speed) * MAX_THROW_SPEED;
        }
      }
    }

    setDraggingPlaceId((cur) => (cur === placeId ? null : cur));
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if not captured
    }
  };

  const handlePlaceClick = (placeId: PlaceId) => {
    if (suppressedClickRef.current === placeId) {
      suppressedClickRef.current = null;
      return;
    }

    const playable = isPlayablePlace(placeId);

    if (!playable) {
      if (!prefersReducedMotion()) {
        setPoppedPlaceId(placeId);
        if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
        popTimerRef.current = window.setTimeout(() => {
          setPoppedPlaceId((cur) => (cur === placeId ? null : cur));
        }, 360);
      }
      onSelectPlace(placeId);
      return;
    }

    if (launchingPlaceId !== null) {
      return;
    }

    if (prefersReducedMotion()) {
      onSelectPlace(placeId);
      return;
    }

    setLaunchingPlaceId(placeId);
    launchTimerRef.current = window.setTimeout(() => {
      launchTimerRef.current = null;
      setLaunchingPlaceId(null);
      onSelectPlace(placeId);
    }, LAUNCH_DELAY_MS);
  };

  return (
    <nav
      ref={dockRef}
      className="place-dock"
      aria-label="World places"
      onPointerDown={handleCanvasPointerDown}
    >
      <PlaceIconDefs />

      {ripples.map((ripple) => (
        <span
          key={ripple.key}
          className="world-tap-ripple"
          style={{ left: `${ripple.x}px`, top: `${ripple.y}px` }}
          aria-hidden="true"
        />
      ))}

      {places.map((place, index) => {
        const playable = isPlayablePlace(place.id);
        const isSelected = place.id === selectedPlaceId;
        const isPopping =
          place.id === launchingPlaceId || place.id === poppedPlaceId;
        const isDragging = place.id === draggingPlaceId;
        const meta = MEDALLION_META[place.id];

        return (
          <button
            key={place.id}
            ref={(el) => {
              if (el) {
                btnRefs.current.set(place.id, el);
              } else {
                btnRefs.current.delete(place.id);
              }
            }}
            type="button"
            className={[
              "place-tile",
              `place-tile--${place.id}`,
              playable ? "place-tile--playable" : "place-tile--upcoming",
              isSelected ? "place-tile--selected" : "",
              isPopping ? "place-tile--popping" : "",
              isDragging ? "place-tile--dragging" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            style={{
              "--disc-bg": meta.bg,
              "--disc-shade": meta.shade,
              "--idle-delay": `${-(index * 0.65).toFixed(2)}s`,
              "--idle-dur": `${(4.4 + (index % 4) * 0.55).toFixed(2)}s`,
            } as React.CSSProperties}
            aria-label={place.label}
            aria-pressed={playable ? undefined : isSelected}
            data-place-id={place.id}
            data-playable={String(playable)}
            onPointerDown={(e) => handleMedallionPointerDown(place.id, e)}
            onPointerMove={(e) => handleMedallionPointerMove(place.id, e)}
            onPointerUp={(e) => endDrag(place.id, e)}
            onPointerCancel={(e) => endDrag(place.id, e)}
            onClick={() => handlePlaceClick(place.id)}
          >
            <span className="place-tile__body">
              <span className="place-tile__icon">
                <PlaceIcon placeId={place.id} accentColor={place.accentColor} />
              </span>
            </span>
            <span className="place-tile__sparkles" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          </button>
        );
      })}
    </nav>
  );
}
