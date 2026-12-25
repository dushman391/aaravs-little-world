const CONFETTI_COLORS = [
  "#FF595E",
  "#FFCA3A",
  "#06D6A0",
  "#1982C4",
  "#FF924C",
  "#6A4C93",
] as const;

/**
 * Ported sparkle helper from Muse port specs:
 * n bits, font 13-26px, radial dist 34-78px, rise -14, scale 1 -> .4 fade,
 * 640ms cubic-bezier(.2,.8,.3,1) via WAAPI.
 */
export function spawnSparkles(
  container: HTMLElement | null,
  x: number,
  y: number,
  glyphs: readonly string[],
  count: number,
  className = "fish-spark",
): void {
  if (!container || glyphs.length === 0) return;

  for (let i = 0; i < count; i += 1) {
    const bit = document.createElement("span");
    bit.className = className;
    bit.textContent = glyphs[i % glyphs.length] ?? "✨";
    const size = 13 + Math.random() * 13;
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    bit.style.fontSize = `${size}px`;
    bit.style.lineHeight = "1";
    bit.style.transform = "translate(-50%, -50%)";
    container.appendChild(bit);

    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
    const dist = 34 + Math.random() * 44;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 14;

    if (typeof bit.animate === "function") {
      const anim = bit.animate(
        [
          {
            transform: "translate(-50%, -50%) scale(1)",
            opacity: 1,
          },
          {
            transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.4)`,
            opacity: 0,
          },
        ],
        {
          duration: 640,
          easing: "cubic-bezier(.2,.8,.3,1)",
          fill: "forwards",
        },
      );
      anim.onfinish = () => bit.remove();
    } else {
      window.setTimeout(() => bit.remove(), 660);
    }
  }
}

/**
 * Ported confetti helper from Muse port specs:
 * 14 rects, palette #FF595E #FFCA3A #06D6A0 #1982C4 #FF924C #6A4C93,
 * dist 52-108 +28 fall, scale -> 0, 620ms cubic-bezier(.2,.8,.3,1) via WAAPI.
 */
export function spawnConfettiBurst(
  x: number,
  y: number,
  container: HTMLElement | null,
  className = "fish-spark",
): void {
  if (!container) return;

  const count = 14;
  for (let i = 0; i < count; i += 1) {
    const rect = document.createElement("span");
    rect.className = className;
    rect.style.left = `${x}px`;
    rect.style.top = `${y}px`;
    rect.style.width = `${8 + Math.random() * 5}px`;
    rect.style.height = `${12 + Math.random() * 6}px`;
    rect.style.borderRadius = "3px";
    rect.style.backgroundColor =
      CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? "#FFCA3A";
    container.appendChild(rect);

    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const dist = 52 + Math.random() * 56;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist + 28;
    const rot = (Math.random() - 0.5) * 320;

    if (typeof rect.animate === "function") {
      const anim = rect.animate(
        [
          {
            transform: "translate(-50%, -50%) scale(1) rotate(0deg)",
            opacity: 1,
          },
          {
            transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0) rotate(${rot}deg)`,
            opacity: 0,
          },
        ],
        {
          duration: 620,
          easing: "cubic-bezier(.2,.8,.3,1)",
          fill: "forwards",
        },
      );
      anim.onfinish = () => rect.remove();
    } else {
      window.setTimeout(() => rect.remove(), 640);
    }
  }
}

export function centerOf(
  el: Element,
  relativeTo: Element,
): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  const sr = relativeTo.getBoundingClientRect();
  return {
    x: r.left - sr.left + r.width / 2,
    y: r.top - sr.top + r.height / 2,
  };
}
