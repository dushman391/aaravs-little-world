/**
 * Shared painterly watercolour/gouache SVG toolkit (`bk*`) ported faithfully
 * from docs/port-specs/nursery-rhymes-part{1..4}.md.
 *
 * Pure recreated-original vector primitives — zero images, zero CSS keyframes.
 */

export type RngFn = (a: number, b: number) => number;

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function ease(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

export function damp(cur: number, target: number, rate: number, dt: number): number {
  return lerp(cur, target, 1 - Math.exp(-rate * dt));
}

export function bkSeg(p: number, a: number, b: number): number {
  return ease(clamp((p - a) / (b - a), 0, 1));
}

export function bkRng(seed: number): RngFn {
  let s = seed || 7;
  return (a: number, b: number): number => {
    s = (s * 16807) % 2147483647;
    return a + ((s - 1) / 2147483646) * (b - a);
  };
}

export function pathPoint(
  pts: ReadonlyArray<readonly [number, number]>,
  kInput: number,
): { x: number; y: number } {
  const k = clamp(kInput, 0, 1) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(k));
  const f = k - i;
  const p0 = pts[Math.max(0, i - 1)]!;
  const p1 = pts[i]!;
  const p2 = pts[i + 1]!;
  const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
  const cr = (a: number, b: number, c: number, d: number) =>
    0.5 *
    (2 * b +
      (-a + c) * f +
      (2 * a - 5 * b + 4 * c - d) * f * f +
      (-a + 3 * b - 3 * c + d) * f * f * f);
  return {
    x: cr(p0[0], p1[0], p2[0], p3[0]),
    y: cr(p0[1], p1[1], p2[1], p3[1]),
  };
}

const DEFAULT_GRASS_COLS = ["#7fae2e", "#93c23a", "#6d9c26", "#a9cf4a", "#5d8a20"];

export function bkDefs(pfx: string, sky: readonly [string, string, string]): string {
  return (
    `<linearGradient id="${pfx}Sky" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${sky[0]}"/>` +
    `<stop offset=".55" stop-color="${sky[1]}"/>` +
    `<stop offset="1" stop-color="${sky[2]}"/>` +
    `</linearGradient>` +
    `<radialGradient id="${pfx}Glow" cx=".5" cy=".5" r=".5">` +
    `<stop offset="0" stop-color="#fff6cf" stop-opacity=".95"/>` +
    `<stop offset=".55" stop-color="#ffedb0" stop-opacity=".45"/>` +
    `<stop offset="1" stop-color="#ffedb0" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<filter id="${pfx}Rough" x="-5%" y="-5%" width="110%" height="110%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="11" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="13"/>` +
    `</filter>` +
    `<filter id="${pfx}Soft" x="-5%" y="-5%" width="110%" height="110%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="4" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="5"/>` +
    `</filter>` +
    `<filter id="${pfx}Grain">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="8"/>` +
    `<feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.18  0 0 0 0 0.08  0 0 0 0.55 0"/>` +
    `</filter>`
  );
}

export function bkScene(
  stage: HTMLElement,
  pfx: string,
  label: string,
  sky: readonly [string, string, string],
  inner: string,
  extraDefs = "",
): HTMLDivElement {
  stage.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "jj-book bk-book";
  wrap.setAttribute("aria-label", `${label}, painted like the book`);
  wrap.innerHTML =
    `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs>${bkDefs(pfx, sky)}${extraDefs}</defs>` +
    `<g class="bk-world">${inner}</g>` +
    `<rect x="0" y="0" width="1600" height="900" filter="url(#${pfx}Grain)" opacity=".16" pointer-events="none"/>` +
    `<rect x="0" y="0" width="1600" height="900" fill="none" stroke="rgba(120,80,40,.18)" stroke-width="26" pointer-events="none"/>` +
    `</svg>`;
  stage.appendChild(wrap);
  return wrap;
}

export function bkWash(
  rr: RngFn,
  n: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  cols: readonly string[],
  wMin: number,
  wMax: number,
  op: number,
): string {
  let out = "";
  for (let i = 0; i < n; i += 1) {
    const x = rr(x0, x1);
    const y = rr(y0, y1);
    const len = rr(60, 190);
    const cy = y + rr(-14, 14);
    const w = rr(wMin, wMax);
    const col = cols[Math.floor(rr(0, cols.length))]!;
    const o = op * rr(0.5, 1);
    out += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} Q${(x + len * 0.5).toFixed(0)} ${cy.toFixed(0)} ${(x + len).toFixed(0)} ${(y + rr(-10, 10)).toFixed(0)}" stroke="${col}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" fill="none" opacity="${o.toFixed(2)}"/>`;
  }
  return out;
}

export function bkGrass(
  rr: RngFn,
  n: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  cols: readonly string[] = DEFAULT_GRASS_COLS,
): string {
  let out = "";
  for (let i = 0; i < n; i += 1) {
    const x = rr(x0, x1);
    const y = rr(y0, y1);
    const len = rr(16, 46);
    const lean = rr(-12, 12);
    const w = rr(3, 6);
    const col = cols[Math.floor(rr(0, cols.length))]!;
    const o = rr(0.35, 0.85);
    out += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(lean * 0.5).toFixed(1)} ${(-len * 0.55).toFixed(1)} ${lean.toFixed(1)} ${(-len).toFixed(1)}" stroke="${col}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" fill="none" opacity="${o.toFixed(2)}"/>`;
  }
  return out;
}

export function bkPine(
  x: number,
  y: number,
  s: number,
  colA: string,
  colB: string,
): string {
  const tiers: ReadonlyArray<readonly [number, number, number]> = [
    [-95, 58, 120],
    [-165, 46, 105],
    [-228, 33, 92],
    [-282, 20, 72],
  ];
  let out = `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 0 L0 -120 L8 0 Z" fill="#5d4632"/>`;
  tiers.forEach(([cy, halfW, h], i) => {
    const col = i % 2 === 0 ? colA : colB;
    out +=
      `<path d="M${-halfW} ${cy} Q${-halfW * 0.55} ${cy - h * 0.45} 0 ${cy - h} Q${halfW * 0.55} ${cy - h * 0.45} ${halfW} ${cy} Q0 ${cy + 14} ${-halfW} ${cy}Z" fill="${col}"/>` +
      `<path d="M${-halfW * 0.45} ${cy - h * 0.28} Q0 ${cy - h * 0.78} ${halfW * 0.3} ${cy - h * 0.42}" stroke="rgba(255,255,255,.28)" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  });
  return `${out}</g>`;
}

export function bkFlower(x: number, y: number, s: number, petal: string): string {
  let petals = "";
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const px = Math.cos(a) * 21;
    const py = -64 + Math.sin(a) * 21;
    petals += `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="19" ry="15" transform="rotate(${((a * 180) / Math.PI).toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})" fill="${petal}"/>`;
  }
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<path d="M0 0 Q-5 -28 0 -58" stroke="#4e7a1e" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="14" cy="-24" rx="14" ry="7" transform="rotate(-24 14 -24)" fill="#5d9426"/>` +
    petals +
    `<circle cx="0" cy="-64" r="11" fill="#f7b731"/>` +
    `<circle cx="-3" cy="-67" r="4" fill="#ffe08a"/>` +
    `</g>`
  );
}

export function bkLeaf(
  x: number,
  y: number,
  s: number,
  rot: number,
  colA: string,
  colB: string,
): string {
  return (
    `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">` +
    `<path d="M0 0 C-72 -84 -78 -204 0 -300 C78 -204 72 -84 0 0Z" fill="${colA}"/>` +
    `<path d="M0 -8 Q-4 -148 0 -286 M0 -88 L-34 -126 M0 -88 L34 -126 M0 -150 L-38 -192 M0 -150 L38 -192 M0 -214 L-24 -248 M0 -214 L24 -248" stroke="${colB}" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    `<path d="M-24 -60 C-50 -128 -44 -206 -8 -266" stroke="rgba(255,255,255,.35)" stroke-width="8" stroke-linecap="round" fill="none"/>` +
    `</g>`
  );
}

export function bkCloud(
  x: number,
  y: number,
  s: number,
  fill = "#ffffff",
  cls = "bk-cloud",
): string {
  return (
    `<g class="${cls}" transform="translate(${x} ${y}) scale(${s})" fill="${fill}">` +
    `<ellipse cx="0" cy="0" rx="120" ry="36"/>` +
    `<ellipse cx="-52" cy="-22" rx="58" ry="36"/>` +
    `<ellipse cx="14" cy="-34" rx="64" ry="42"/>` +
    `<ellipse cx="70" cy="-14" rx="48" ry="30"/>` +
    `</g>`
  );
}

export function bkStarPath(r: number): string {
  let d = "";
  for (let i = 0; i < 10; i += 1) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.48;
    d += `${i === 0 ? "M" : "L"}${(Math.cos(a) * rad).toFixed(1)} ${(Math.sin(a) * rad).toFixed(1)}`;
  }
  return `${d}Z`;
}

export function bkStoneWall(
  rr: RngFn,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: readonly string[],
  sw: number,
  sh: number,
): string {
  const baseCol = cols[cols.length - 1] ?? "#8a7a62";
  const clipId = `swc_${x}_${y}_${w}_${h}`.replace(/-/g, "n");
  let stones = "";
  const rows = Math.ceil(h / sh) + 1;
  const colsN = Math.ceil(w / sw) + 2;
  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 1 ? -sw * 0.5 : 0;
    for (let c = 0; c < colsN; c += 1) {
      const cx = x + c * sw + offset + sw * 0.5 + rr(-5, 5);
      const cy = y + r * sh + sh * 0.5 + rr(-3, 3);
      const rx = sw * rr(0.42, 0.52);
      const ry = sh * rr(0.4, 0.5);
      const col = cols[Math.floor(rr(0, cols.length))]!;
      stones +=
        `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${col}"/>` +
        `<path d="M${(cx - rx * 0.55).toFixed(1)} ${(cy - ry * 0.3).toFixed(1)} Q${cx.toFixed(1)} ${(cy - ry * 0.78).toFixed(1)} ${(cx + rx * 0.48).toFixed(1)} ${(cy - ry * 0.32).toFixed(1)}" stroke="rgba(255,244,220,.5)" stroke-width="4" stroke-linecap="round" fill="none"/>`;
    }
  }
  return (
    `<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>` +
    `<g clip-path="url(#${clipId})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${baseCol}"/>${stones}</g>`
  );
}

export function bkRainLines(rr: RngFn, n: number, cls = "bk-rainlines"): string {
  let out = `<g class="${cls}">`;
  for (let i = 0; i < n; i += 1) {
    const x = rr(-100, 1700);
    const y = rr(-260, 900);
    const len = rr(46, 92);
    const dx = -0.28 * len;
    const w = rr(3, 5.5);
    const o = rr(0.35, 0.8);
    out += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${dx.toFixed(1)} ${len.toFixed(1)}" stroke="#cfe8f7" stroke-width="${w.toFixed(1)}" stroke-linecap="round" opacity="${o.toFixed(2)}"/>`;
  }
  return `${out}</g>`;
}

export function bkFace(
  skinD: string,
  opts: { readonly mustache?: string; readonly singleEar?: boolean; readonly noSad?: boolean } = {},
): string {
  const farEar = opts.singleEar
    ? ""
    : `<ellipse cx="-46" cy="-194" rx="11" ry="17" fill="${skinD}"/>`;
  const mustache = opts.mustache
    ? `<path d="M-24 -168 Q-12 -184 2 -172 Q16 -184 28 -168 Q12 -162 2 -168 Q-10 -162 -24 -168Z" fill="${opts.mustache}"/>`
    : "";
  const sad = opts.noSad
    ? ""
    : `<path class="bk-sad" style="display:none" d="M-14 -154 q16 -13 34 -2" stroke="#8a3b2e" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  return (
    farEar +
    `<ellipse cx="47" cy="-196" rx="15" ry="21" fill="${skinD}"/>` +
    `<path d="M44 -206 q8 8 1 18" stroke="rgba(120,65,40,.45)" stroke-width="4" stroke-linecap="round" fill="none"/>` +
    `<g class="bk-eyes">` +
    `<ellipse cx="-17" cy="-212" rx="5.5" ry="10" fill="#2b1c12"/>` +
    `<ellipse cx="17" cy="-212" rx="5.5" ry="10" fill="#2b1c12"/>` +
    `</g>` +
    `<g class="bk-eyes-shut" style="display:none">` +
    `<path d="M-26 -212 q9 -9 18 0" stroke="#2b1c12" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    `<path d="M8 -212 q9 -9 18 0" stroke="#2b1c12" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    `</g>` +
    `<path d="M-28 -233 q11 -6 21 -1 M8 -234 q11 -5 21 2" stroke="rgba(70,40,25,.75)" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    `<path d="M2 -208 q14 16 6 30 q-6 9 -18 5" stroke="rgba(160,90,55,.8)" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    `<ellipse cx="-34" cy="-182" rx="13" ry="8" fill="rgba(244,130,110,.55)"/>` +
    `<ellipse cx="36" cy="-184" rx="12" ry="8" fill="rgba(244,130,110,.5)"/>` +
    mustache +
    `<path class="bk-smile" d="M-16 -162 q17 15 36 2" stroke="#8a3b2e" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    sad +
    `<g class="bk-mouth-o" style="display:none">` +
    `<ellipse cx="2" cy="-158" rx="13" ry="17" fill="#7e2a2a"/>` +
    `<ellipse cx="2" cy="-148" rx="8" ry="5" fill="#e06a7a"/>` +
    `</g>` +
    `<g class="bk-laugh" style="display:none">` +
    `<path d="M-21 -164 q23 32 46 0 q-23 7 -46 0Z" fill="#7e2a2a"/>` +
    `<path d="M-14 -163 q16 5 32 0 l-2 6 q-14 4 -28 0Z" fill="#fff8ee"/>` +
    `<ellipse cx="2" cy="-152" rx="11" ry="6" fill="#e06a7a"/>` +
    `</g>`
  );
}

export type HairStyle = "cap" | "flame" | "pigtails" | "bun" | "spiky" | "curly" | "long";

export function bkHair(style: HairStyle | undefined, col: string, colD: string): string {
  switch (style) {
    case "flame":
      return (
        `<g class="bk-hair">` +
        `<path d="M-46 -226 C-54 -286 -16 -336 8 -360 C18 -324 58 -282 48 -216 C30 -248 -24 -250 -46 -226Z" fill="${col}"/>` +
        `<path d="M-24 -240 C-26 -288 0 -318 8 -338 C20 -308 32 -280 28 -238Z" fill="${colD}"/>` +
        `<path d="M-10 -256 C-12 -288 2 -310 6 -324" stroke="#ffb347" stroke-width="9" stroke-linecap="round" fill="none"/>` +
        `<path d="M26 -236 C32 -268 18 -292 10 -306" stroke="#c94a08" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"/>` +
        `</g>`
      );
    case "pigtails":
      return (
        `<g class="bk-hair">` +
        `<ellipse cx="-54" cy="-214" rx="22" ry="30" transform="rotate(18 -54 -214)" fill="${col}"/>` +
        `<ellipse cx="56" cy="-214" rx="22" ry="30" transform="rotate(-18 56 -214)" fill="${col}"/>` +
        `<circle cx="-42" cy="-232" r="8" fill="#d92b20"/><circle cx="44" cy="-232" r="8" fill="#d92b20"/>` +
        `<path d="M-48 -226 q4 -58 48 -62 q48 4 50 62 q-24 -16 -50 -10 q-26 -6 -48 10Z" fill="${col}"/>` +
        `<path d="M-26 -262 q26 -14 52 0" stroke="${colD}" stroke-width="7" stroke-linecap="round" fill="none"/>` +
        `</g>`
      );
    case "bun":
      return (
        `<g class="bk-hair">` +
        `<circle cx="0" cy="-292" r="24" fill="${col}"/>` +
        `<path d="M-48 -226 q4 -56 48 -60 q48 4 50 60 q-24 -14 -50 -8 q-26 -6 -48 8Z" fill="${col}"/>` +
        `<path d="M-24 -264 q24 -14 48 -2" stroke="${colD}" stroke-width="6" stroke-linecap="round" fill="none"/>` +
        `</g>`
      );
    case "spiky":
      return (
        `<g class="bk-hair">` +
        `<path d="M-48 -226 L-44 -266 L-26 -256 L-12 -290 L6 -260 L26 -288 L36 -256 L50 -266 L48 -222 Q0 -252 -48 -226Z" fill="${col}"/>` +
        `<path d="M-28 -248 L-10 -274 M10 -250 L24 -272" stroke="${colD}" stroke-width="6" stroke-linecap="round" fill="none"/>` +
        `</g>`
      );
    case "curly":
      return (
        `<g class="bk-hair">` +
        `<circle cx="-38" cy="-238" r="20" fill="${col}"/>` +
        `<circle cx="-22" cy="-264" r="22" fill="${col}"/>` +
        `<circle cx="2" cy="-276" r="24" fill="${col}"/>` +
        `<circle cx="26" cy="-264" r="22" fill="${col}"/>` +
        `<circle cx="42" cy="-238" r="20" fill="${col}"/>` +
        `<circle cx="-4" cy="-254" r="18" fill="${colD}"/>` +
        `<circle cx="20" cy="-248" r="16" fill="${colD}"/>` +
        `</g>`
      );
    case "long":
      return (
        `<g class="bk-hair">` +
        `<path d="M-52 -224 q2 -60 52 -66 q52 6 52 66 l8 90 q-16 14 -24 -4 l-4 -50 q-32 -14 -60 0 l-4 50 q-8 18 -24 4Z" fill="${col}"/>` +
        `<path d="M-26 -262 q26 -14 52 0" stroke="${colD}" stroke-width="7" stroke-linecap="round" fill="none"/>` +
        `</g>`
      );
    default:
      return (
        `<g class="bk-hair">` +
        `<path d="M-48 -222 q2 -60 50 -64 q48 4 48 64 q-18 -26 -50 -20 q-28 -4 -48 20Z" fill="${col}"/>` +
        `<path d="M-28 -254 q28 -18 58 -2" stroke="${colD}" stroke-width="7" stroke-linecap="round" fill="none"/>` +
        `</g>`
      );
  }
}

export interface BkKidOptions {
  readonly cls?: string;
  readonly skin: string;
  readonly skinD: string;
  readonly hairStyle?: HairStyle;
  readonly hair: string;
  readonly hairD: string;
  readonly hat?: string;
  readonly bow?: string;
  readonly mustache?: string;
  readonly dress?: boolean;
  readonly shirt?: string;
  readonly shirtD?: string;
  readonly trim?: string;
  readonly pants?: string;
  readonly pantsD?: string;
  readonly stripes?: string;
  readonly check?: string;
  readonly overall?: string;
  readonly patch?: string;
  readonly buttons?: boolean;
  readonly bowtie?: string;
  readonly socks?: boolean;
  readonly legCol?: string;
  readonly legColD?: string;
  readonly shoes?: string;
  readonly shoesD?: string;
  readonly sleeve?: string;
  readonly sleeveD?: string;
}

export function bkKid(o: BkKidOptions): string {
  const cls = o.cls ? ` ${o.cls}` : "";
  const shoe = o.shoes ?? "#33302e";
  const shoeD = o.shoesD ?? shoe;
  const legA = o.dress ? o.skin : (o.legCol ?? o.skin);
  const legB = o.dress ? o.skinD : (o.legColD ?? o.skinD);
  const sleeveA = o.sleeve ?? o.shirt ?? "#e4573d";
  const sleeveB = o.sleeveD ?? o.shirtD ?? sleeveA;
  const socks = o.socks
    ? `<rect x="-14" y="64" width="28" height="34" rx="8" fill="#fff6ea"/>`
    : "";
  const sockR = o.socks
    ? `<rect x="-14" y="64" width="28" height="34" rx="8" fill="#fff6ea"/>`
    : "";

  const torso = o.dress
    ? `<path d="M-40 -158 q40 -14 80 0 l26 136 q-66 18 -132 0Z" fill="${o.shirt ?? "#35a3ae"}"/>` +
      `<path d="M-40 -158 q40 -14 80 0 l4 30 q-44 8 -88 0Z" fill="${o.shirtD ?? o.shirt ?? "#2e8b96"}"/>` +
      (o.trim
        ? `<path d="M-64 -34 q64 16 128 0 l2 12 q-66 18 -132 0Z" fill="${o.trim}"/>`
        : "") +
      `<path d="M-18 -118 l-12 80 M18 -118 l12 80" stroke="rgba(20,50,60,.28)" stroke-width="6" stroke-linecap="round"/>`
    : `<path d="M-46 -158 q46 -16 92 0 l6 128 q-52 14 -104 0Z" fill="${o.shirt ?? "#e4573d"}"/>` +
      `<path d="M-24 -160 q24 14 48 0 l-4 14 q-20 8 -40 0Z" fill="${o.shirtD ?? "#c7432a"}"/>` +
      (o.stripes
        ? [-126, -104, -82, -60, -38]
            .map(
              (sy) =>
                `<path d="M-44 ${sy} h88" stroke="${o.stripes}" stroke-width="7" opacity=".8"/>`,
            )
            .join("")
        : "") +
      (o.check
        ? `<path d="M-44 -120 h88 M-44 -86 h88 M-44 -52 h88 M-20 -158 v126 M20 -158 v126" stroke="${o.check}" stroke-width="5" opacity=".45"/>`
        : "") +
      `<path d="M-49 -34 h98 l4 44 h-106Z" fill="${o.pants ?? "#2c5a9e"}"/>` +
      `<path d="M-49 -34 h98 v12 h-98Z" fill="${o.pantsD ?? o.pants ?? "#234a82"}"/>` +
      (o.overall
        ? `<path d="M-30 -132 h60 l4 102 h-68Z" fill="${o.overall}"/>` +
          `<rect x="-32" y="-158" width="14" height="32" fill="${o.overall}"/>` +
          `<rect x="18" y="-158" width="14" height="32" fill="${o.overall}"/>` +
          `<circle cx="-25" cy="-126" r="6" fill="#f7b731"/><circle cx="25" cy="-126" r="6" fill="#f7b731"/>` +
          (o.patch
            ? `<rect x="-14" y="-92" width="28" height="24" rx="5" fill="${o.patch}"/>`
            : "")
        : "") +
      (o.buttons
        ? `<circle cx="0" cy="-118" r="5" fill="#fff6ea"/><circle cx="0" cy="-90" r="5" fill="#fff6ea"/><circle cx="0" cy="-62" r="5" fill="#fff6ea"/>`
        : "") +
      (o.bowtie
        ? `<path d="M0 -146 l-22 -12 v24Z M0 -146 l22 -12 v24Z" fill="${o.bowtie}"/><circle cx="0" cy="-146" r="7" fill="${o.bowtie}"/>`
        : "");

  return (
    `<g class="bk-kid${cls}">` +
    `<ellipse class="bk-shadow" cx="0" cy="112" rx="72" ry="15" fill="rgba(50,60,30,.32)"/>` +
    `<g class="bk-legL">` +
    `<path d="M0 0 v92" stroke="${legB}" stroke-width="27" stroke-linecap="round"/>` +
    socks +
    `<path d="M-18 90 q18 -14 36 0 q8 18 -18 22 q-24 -2 -18 -22Z" fill="${shoeD}"/>` +
    `<path d="M-16 108 h32" stroke="#fff3e2" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M-6 94 l8 6 M2 92 l6 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
    `</g>` +
    `<g class="bk-legR">` +
    `<path d="M0 0 v92" stroke="${legA}" stroke-width="27" stroke-linecap="round"/>` +
    sockR +
    `<path d="M-18 90 q18 -14 36 0 q8 18 -18 22 q-24 -2 -18 -22Z" fill="${shoe}"/>` +
    `<path d="M-16 108 h32" stroke="#fff3e2" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M-6 94 l8 6 M2 92 l6 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
    `</g>` +
    `<g class="bk-upper">` +
    `<g class="bk-armL">` +
    `<path d="M0 0 v82" stroke="${o.skinD}" stroke-width="24" stroke-linecap="round"/>` +
    `<path d="M-14 -4 h28 v34 q-14 6 -28 0Z" fill="${sleeveB}"/>` +
    `<circle cx="0" cy="88" r="15" fill="${o.skinD}"/>` +
    `</g>` +
    `<g class="bk-armR">` +
    `<path d="M0 0 v82" stroke="${o.skin}" stroke-width="24" stroke-linecap="round"/>` +
    `<path d="M-14 -4 h28 v34 q-14 6 -28 0Z" fill="${sleeveA}"/>` +
    `<circle cx="0" cy="88" r="15" fill="${o.skin}"/>` +
    `</g>` +
    torso +
    `<g class="bk-head">` +
    `<path d="M-44 -196 q-4 -66 44 -72 q50 4 48 66 q-2 44 -26 60 q-22 14 -44 0 q-20 -16 -22 -54z" fill="${o.skin}"/>` +
    bkHair(o.hairStyle, o.hair, o.hairD) +
    (o.bow ?? "") +
    (o.hat ?? "") +
    bkFace(o.skinD, { ...(o.mustache ? { mustache: o.mustache } : {}) }) +
    `</g>` +
    `</g>` +
    `</g>`
  );
}

export interface BkRig {
  readonly el: Element;
  readonly upper: Element | null;
  readonly legL: Element;
  readonly legR: Element;
  readonly armL: Element;
  readonly armR: Element;
  readonly head: Element | null;
  readonly eyes: HTMLElement | SVGElement;
  readonly eyesShut: HTMLElement | SVGElement;
  readonly smile: HTMLElement | SVGElement;
  readonly sad: HTMLElement | SVGElement | null;
  readonly mouthO: HTMLElement | SVGElement;
  readonly laugh: HTMLElement | SVGElement;
  readonly shadow: Element | null;
  readonly hair: Element | null;
}

export function bkRig(el: Element): BkRig {
  const ch: BkRig = {
    el,
    upper: el.querySelector(".bk-upper"),
    legL: el.querySelector(".bk-legL")!,
    legR: el.querySelector(".bk-legR")!,
    armL: el.querySelector(".bk-armL")!,
    armR: el.querySelector(".bk-armR")!,
    head: el.querySelector(".bk-head"),
    eyes: el.querySelector(".bk-eyes") as SVGElement,
    eyesShut: el.querySelector(".bk-eyes-shut") as SVGElement,
    smile: el.querySelector(".bk-smile") as SVGElement,
    sad: el.querySelector(".bk-sad") as SVGElement | null,
    mouthO: el.querySelector(".bk-mouth-o") as SVGElement,
    laugh: el.querySelector(".bk-laugh") as SVGElement,
    shadow: el.querySelector(".bk-shadow"),
    hair: el.querySelector(".bk-hair"),
  };
  bkPose(ch, {});
  return ch;
}

export interface BkPoseAngles {
  readonly legL?: number;
  readonly legR?: number;
  readonly armL?: number;
  readonly armR?: number;
  readonly bend?: number;
  readonly head?: number;
}

export function bkPose(ch: BkRig, o: BkPoseAngles = {}): void {
  ch.legL.setAttribute(
    "transform",
    `translate(-19 -8) rotate(${(o.legL ?? 0).toFixed(1)})`,
  );
  ch.legR.setAttribute(
    "transform",
    `translate(19 -8) rotate(${(o.legR ?? 0).toFixed(1)})`,
  );
  ch.armL.setAttribute(
    "transform",
    `translate(-42 -146) rotate(${(o.armL ?? 0).toFixed(1)})`,
  );
  ch.armR.setAttribute(
    "transform",
    `translate(42 -146) rotate(${(-(o.armR ?? 0)).toFixed(1)})`,
  );
  if (ch.upper) {
    ch.upper.setAttribute(
      "transform",
      `rotate(${(o.bend ?? 0).toFixed(1)} 0 -94)`,
    );
  }
  if (ch.head) {
    ch.head.setAttribute(
      "transform",
      `rotate(${(o.head ?? 0).toFixed(1)} 0 -190)`,
    );
  }
}

export type BkExprMode = "smile" | "sad" | "o" | "laugh";

export function bkExpr(ch: BkRig, mode: BkExprMode, blink: boolean): void {
  ch.smile.style.display = mode === "smile" ? "" : "none";
  if (ch.sad) {
    ch.sad.style.display = mode === "sad" ? "" : "none";
  }
  ch.mouthO.style.display = mode === "o" ? "" : "none";
  ch.laugh.style.display = mode === "laugh" ? "" : "none";
  const shut = mode === "laugh" || blink;
  ch.eyes.style.display = shut ? "none" : "";
  ch.eyesShut.style.display = shut ? "" : "none";
}

export function bkSet(
  el: Element,
  x: number,
  y: number,
  scale: number,
  rot = 0,
  flip = false,
): void {
  el.setAttribute(
    "transform",
    `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${((flip ? -1 : 1) * scale).toFixed(3)} ${scale.toFixed(3)})`,
  );
}

export function bkWalkPose(
  ch: BkRig,
  t: number,
  amount: number,
  inner?: { readonly side: number; readonly deg: number },
): void {
  const s = Math.sin(t * 7.2) * 30 * amount;
  bkPose(ch, {
    legL: s,
    legR: -s,
    armL: inner && inner.side < 0 ? inner.deg : -Math.sin(t * 7.2) * 24 * amount,
    armR: inner && inner.side > 0 ? inner.deg : Math.sin(t * 7.2) * 24 * amount,
    head: Math.sin(t * 1.8) * 2.5,
  });
}

export type ParticleKind = "heart" | "star" | "note" | "drop";

interface LiveParticle {
  readonly el: SVGElement;
  readonly kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  readonly max: number;
  readonly scale: number;
  rot: number;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const STAR_PATH_15 = bkStarPath(15);

export function bkParticles(fxEl: Element): {
  spawn: (kind: ParticleKind, x: number, y: number, n?: number) => void;
  step: (dt: number) => void;
} {
  const items: LiveParticle[] = [];

  const spawn = (kind: ParticleKind, x: number, y: number, n = 1) => {
    for (let i = 0; i < n; i += 1) {
      let el: SVGElement;
      if (kind === "heart") {
        el = document.createElementNS(SVG_NS, "path");
        el.setAttribute("d", "M0 10 C-16 -8 -34 4 0 30 C34 4 16 -8 0 10Z");
        el.setAttribute("fill", i % 2 === 0 ? "#f06292" : "#e91e8c");
      } else if (kind === "star") {
        el = document.createElementNS(SVG_NS, "path");
        el.setAttribute("d", STAR_PATH_15);
        el.setAttribute("fill", "#f7b731");
      } else if (kind === "note") {
        el = document.createElementNS(SVG_NS, "path");
        el.setAttribute("d", "M0 0 v-26 l18 -5 v19 M0 0 a7 5 0 1 1 -14 0 a7 5 0 1 1 14 0 M18 -12 a7 5 0 1 1 -14 0 a7 5 0 1 1 14 0");
        el.setAttribute("fill", i % 2 === 0 ? "#7a4a8e" : "#e4573d");
      } else {
        el = document.createElementNS(SVG_NS, "circle");
        el.setAttribute("r", (5 + Math.random() * 6).toFixed(1));
        el.setAttribute("fill", "#4fc3f7");
      }
      fxEl.appendChild(el);
      items.push({
        el,
        kind,
        x: x + (Math.random() - 0.5) * 80,
        y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 140,
        vy: -(90 + Math.random() * 160),
        life: 0,
        max: 0.9 + Math.random() * 0.7,
        scale: 0.7 + Math.random() * 0.8,
        rot: (Math.random() - 0.5) * 50,
      });
    }
  };

  const step = (dt: number) => {
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const p = items[i]!;
      p.life += dt;
      if (p.life >= p.max) {
        p.el.remove();
        items.splice(i, 1);
        continue;
      }
      if (p.kind === "heart" || p.kind === "note") {
        p.vy -= 60 * dt;
      } else {
        p.vy += 520 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += 40 * dt;
      p.el.setAttribute(
        "transform",
        `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)}) scale(${p.scale.toFixed(2)})`,
      );
      p.el.setAttribute("opacity", Math.max(0, 1 - p.life / p.max).toFixed(2));
    }
  };

  return { spawn, step };
}

export function bkSyncHotspots(
  stage: HTMLElement,
  spots: ReadonlyArray<readonly [number, number, number, number] | null>,
): void {
  const root = stage.closest(".rhyme-stage") ?? stage;
  const btns = root.querySelectorAll<HTMLButtonElement>(".rhyme-hotspot");
  for (let b = 0; b < btns.length && b < spots.length; b += 1) {
    const rect = spots[b];
    if (!rect) continue;
    btns[b]!.style.left = `${rect[0] / 16}%`;
    btns[b]!.style.top = `${rect[1] / 9}%`;
    btns[b]!.style.width = `${rect[2] / 16}%`;
    btns[b]!.style.height = `${rect[3] / 9}%`;
  }
}

export function bkChance(probPer60HzFrame: number, dt: number): boolean {
  return Math.random() < Math.min(1, probPer60HzFrame * dt * 60);
}

export type FarmAnimalKind = "lamb" | "sheep" | "cow" | "pig" | "duck" | "horse";

export function bkAnimal(kind: FarmAnimalKind, cls = ""): string {
  const c = cls ? ` ${cls}` : "";
  const shadow = `<ellipse cx="0" cy="0" rx="118" ry="16" fill="rgba(50,60,30,.28)"/>`;
  switch (kind) {
    case "lamb":
    case "sheep":
      return (
        `<g class="bk-animal${c}">${shadow}` +
        `<path d="M-56 -16 v-54 M-28 -14 v-54 M28 -14 v-54 M56 -16 v-54" stroke="#8a7a68" stroke-width="18" stroke-linecap="round"/>` +
        `<path d="M-56 -14 h12 M-28 -12 h12 M28 -12 h12 M56 -14 h12" stroke="#5d4632" stroke-width="12" stroke-linecap="round"/>` +
        `<g class="bk-atail"><circle cx="-106" cy="-126" r="24" fill="#fbf7ec"/></g>` +
        `<circle cx="-64" cy="-118" r="52" fill="#fbf7ec"/><circle cx="-12" cy="-128" r="58" fill="#fbf7ec"/>` +
        `<circle cx="42" cy="-120" r="52" fill="#fbf7ec"/><circle cx="-20" cy="-98" r="46" fill="#f0e6d2"/>` +
        `<circle cx="32" cy="-96" r="42" fill="#f0e6d2"/>` +
        `<g class="bk-ahead">` +
        `<ellipse cx="64" cy="-148" rx="30" ry="14" transform="rotate(-24 64 -148)" fill="#8a7a68"/>` +
        `<ellipse cx="122" cy="-144" rx="28" ry="13" transform="rotate(24 122 -144)" fill="#8a7a68"/>` +
        `<ellipse cx="96" cy="-136" rx="44" ry="38" fill="#6d5a4a"/>` +
        `<ellipse cx="98" cy="-118" rx="26" ry="18" fill="#5d4c3e"/>` +
        `<circle cx="82" cy="-144" r="9" fill="#fff"/><circle cx="84" cy="-144" r="4.5" fill="#2b1c12"/>` +
        `<circle cx="110" cy="-144" r="9" fill="#fff"/><circle cx="112" cy="-144" r="4.5" fill="#2b1c12"/>` +
        `<circle cx="96" cy="-104" r="14" fill="#f7b731"/><circle cx="96" cy="-94" r="5" fill="#e8873a"/>` +
        `<circle cx="94" cy="-170" r="24" fill="#fbf7ec"/>` +
        `</g></g>`
      );
    case "cow":
      return (
        `<g class="bk-animal${c}">${shadow}` +
        `<path d="M-76 -14 v-68 M-40 -12 v-68 M36 -12 v-68 M72 -14 v-68" stroke="#f4efe4" stroke-width="22" stroke-linecap="round"/>` +
        `<path d="M-76 -14 v-8 M-40 -12 v-8 M36 -12 v-8 M72 -14 v-8" stroke="#5d4632" stroke-width="22" stroke-linecap="round"/>` +
        `<g class="bk-atail"><path d="M-102 -136 Q-138 -110 -128 -68" stroke="#e8e2d4" stroke-width="11" stroke-linecap="round" fill="none"/><ellipse cx="-126" cy="-64" rx="11" ry="16" fill="#8a5a34"/></g>` +
        `<ellipse cx="0" cy="-120" rx="108" ry="66" fill="#fbf7ec"/>` +
        `<ellipse cx="-48" cy="-136" rx="34" ry="26" fill="#8a5a34"/><ellipse cx="18" cy="-108" rx="30" ry="22" fill="#a5764c"/>` +
        `<ellipse cx="-24" cy="-90" rx="22" ry="14" fill="#8a5a34"/>` +
        `<g class="bk-ahead">` +
        `<path d="M74 -176 Q64 -202 80 -198 M124 -176 Q134 -202 118 -198" stroke="#e8dcc2" stroke-width="12" stroke-linecap="round" fill="none"/>` +
        `<ellipse cx="56" cy="-154" rx="24" ry="13" transform="rotate(-18 56 -154)" fill="#fbf7ec"/>` +
        `<ellipse cx="58" cy="-154" rx="14" ry="7" transform="rotate(-18 58 -154)" fill="#f2c9d4"/>` +
        `<ellipse cx="142" cy="-154" rx="24" ry="13" transform="rotate(18 142 -154)" fill="#fbf7ec"/>` +
        `<ellipse cx="140" cy="-154" rx="14" ry="7" transform="rotate(18 140 -154)" fill="#f2c9d4"/>` +
        `<rect x="64" y="-176" width="70" height="72" rx="30" fill="#fbf7ec"/>` +
        `<ellipse cx="99" cy="-114" rx="36" ry="22" fill="#f2a7bb"/>` +
        `<circle cx="88" cy="-114" r="5" fill="#c97a92"/><circle cx="110" cy="-114" r="5" fill="#c97a92"/>` +
        `<circle cx="84" cy="-148" r="7" fill="#2b1c12"/><circle cx="114" cy="-148" r="7" fill="#2b1c12"/>` +
        `<path d="M74 -92 h50" stroke="#f7b731" stroke-width="12" stroke-linecap="round"/><circle cx="99" cy="-78" r="14" fill="#e8873a"/>` +
        `</g></g>`
      );
    case "pig":
      return (
        `<g class="bk-animal${c}">${shadow}` +
        `<path d="M-58 -14 v-44 M-26 -14 v-44 M30 -14 v-44 M62 -14 v-44" stroke="#e893ac" stroke-width="22" stroke-linecap="round"/>` +
        `<g class="bk-atail"><path d="M-98 -108 q-26 -14 -16 -32 q14 -12 20 8" stroke="#e893ac" stroke-width="10" fill="none" stroke-linecap="round"/></g>` +
        `<ellipse cx="0" cy="-102" rx="102" ry="62" fill="#f7b8c8"/>` +
        `<ellipse cx="-10" cy="-120" rx="68" ry="28" fill="#f9cbd8" opacity=".75"/>` +
        `<g class="bk-ahead">` +
        `<path d="M58 -150 l-18 -34 l34 10Z M120 -150 l20 -34 l-36 10Z" fill="#e893ac"/>` +
        `<circle cx="94" cy="-122" r="46" fill="#f7b8c8"/>` +
        `<ellipse cx="96" cy="-108" rx="28" ry="20" fill="#f28ba8"/>` +
        `<ellipse cx="86" cy="-108" rx="5" ry="7" fill="#c95f82"/><ellipse cx="106" cy="-108" rx="5" ry="7" fill="#c95f82"/>` +
        `<circle cx="76" cy="-136" r="6" fill="#2b1c12"/><circle cx="112" cy="-136" r="6" fill="#2b1c12"/>` +
        `<ellipse cx="64" cy="-112" rx="11" ry="7" fill="rgba(232,93,120,.55)"/>` +
        `<ellipse cx="126" cy="-112" rx="11" ry="7" fill="rgba(232,93,120,.55)"/>` +
        `</g></g>`
      );
    case "duck":
      return (
        `<g class="bk-animal${c}">${shadow}` +
        `<path d="M-24 -8 v-42 M26 -8 v-42" stroke="#e8873a" stroke-width="14" stroke-linecap="round"/>` +
        `<ellipse cx="-14" cy="-6" rx="26" ry="9" fill="#e8873a"/><ellipse cx="38" cy="-6" rx="26" ry="9" fill="#e8873a"/>` +
        `<g class="bk-atail"><path d="M-76 -110 l-46 -26 l14 44Z" fill="#f7b731"/></g>` +
        `<ellipse cx="-4" cy="-98" rx="84" ry="54" fill="#ffd93d"/>` +
        `<g class="bk-awing"><path d="M-40 -106 q40 -26 76 12 q-36 30 -76 -12Z" fill="#f7b731"/></g>` +
        `<g class="bk-ahead">` +
        `<circle cx="74" cy="-148" r="44" fill="#ffd93d"/>` +
        `<path d="M108 -148 q38 -10 46 6 q-8 16 -46 10Z" fill="#e8873a"/>` +
        `<path d="M112 -140 h36" stroke="#c96a1e" stroke-width="4" stroke-linecap="round"/>` +
        `<circle cx="88" cy="-158" r="7" fill="#2b1c12"/>` +
        `</g></g>`
      );
    case "horse":
      return (
        `<g class="bk-animal${c}">${shadow}` +
        `<path d="M-72 -14 v-84 M-38 -12 v-84 M36 -12 v-84 M70 -14 v-84" stroke="#a5764c" stroke-width="20" stroke-linecap="round"/>` +
        `<path d="M-72 -14 v-10 M-38 -12 v-10 M36 -12 v-10 M70 -14 v-10" stroke="#5d4632" stroke-width="20" stroke-linecap="round"/>` +
        `<g class="bk-atail"><path d="M-104 -146 Q-148 -118 -134 -56" stroke="#5d4037" stroke-width="24" stroke-linecap="round" fill="none"/></g>` +
        `<ellipse cx="0" cy="-136" rx="108" ry="56" fill="#b98a5e"/>` +
        `<ellipse cx="-10" cy="-154" rx="74" ry="24" fill="#c99a68" opacity=".7"/>` +
        `<g class="bk-ahead">` +
        `<path d="M60 -164 L84 -244 L132 -232 L112 -136Z" fill="#b98a5e"/>` +
        `<path d="M60 -164 Q42 -214 82 -248" stroke="#5d4037" stroke-width="24" stroke-linecap="round" fill="none"/>` +
        `<path d="M84 -236 l-10 -28 l22 18Z M112 -236 l10 -28 l-20 18Z" fill="#a5764c"/>` +
        `<ellipse cx="122" cy="-198" rx="44" ry="30" transform="rotate(14 122 -198)" fill="#b98a5e"/>` +
        `<ellipse cx="148" cy="-188" rx="22" ry="18" fill="#e8cfa0"/>` +
        `<circle cx="152" cy="-188" r="4" fill="#8a6a55"/>` +
        `<circle cx="116" cy="-214" r="6.5" fill="#2b1c12"/>` +
        `<path d="M86 -196 L142 -184" stroke="#c22e3a" stroke-width="7" stroke-linecap="round"/>` +
        `</g></g>`
      );
  }
}

export function bkAnimalPose(
  el: Element,
  t: number,
  excited: number,
  _walk = 0,
): void {
  const head = el.querySelector(".bk-ahead");
  const tail = el.querySelector(".bk-atail");
  if (head) {
    head.setAttribute(
      "transform",
      `rotate(${(Math.sin(t * 2.4) * 5 - excited * Math.abs(Math.sin(t * 6)) * 13).toFixed(1)} 90 -120)`,
    );
  }
  if (tail) {
    tail.setAttribute(
      "transform",
      `rotate(${(Math.sin(t * (excited ? 9 : 3.2)) * 16 * (1 + excited)).toFixed(1)} -104 -130)`,
    );
  }
}
