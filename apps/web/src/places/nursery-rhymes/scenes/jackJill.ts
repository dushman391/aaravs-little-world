import {
  bkChance,
  bkExpr,
  bkFace,
  bkFlower,
  bkGrass,
  bkHair,
  bkLeaf,
  bkParticles,
  bkPine,
  bkRng,
  bkScene,
  bkSeg,
  bkSet,
  bkSyncHotspots,
  bkWash,
  clamp,
  lerp,
  pathPoint,
  type BkExprMode,
  type BkRig,
} from "../bkToolkit.ts";
import type { RhymeSceneApi, RhymeSceneContext } from "../types.ts";

const PTS: ReadonlyArray<readonly [number, number]> = [
  [250, 845],
  [430, 760],
  [545, 650],
  [600, 540],
  [700, 455],
  [815, 385],
  [895, 300],
  [955, 238],
];

function jackSVG(): string {
  return (
    `<g class="bk-kid jj-jack">` +
    `<ellipse class="bk-shadow" cx="0" cy="118" rx="72" ry="15" fill="rgba(60,80,20,.35)"/>` +
    `<g class="bk-legL">` +
    `<path d="M0 0 v92" stroke="#eaa878" stroke-width="27" stroke-linecap="round"/>` +
    `<path d="M-18 90 q18 -14 36 0 q8 18 -18 22 q-24 -2 -18 -22Z" fill="#c22418"/>` +
    `<path d="M-16 108 h32" stroke="#fff3e2" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M-6 94 l8 6 M2 92 l6 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
    `</g>` +
    `<g class="bk-legR">` +
    `<path d="M0 0 v92" stroke="#f6c391" stroke-width="27" stroke-linecap="round"/>` +
    `<path d="M-18 90 q18 -14 36 0 q8 18 -18 22 q-24 -2 -18 -22Z" fill="#d92b20"/>` +
    `<path d="M-16 108 h32" stroke="#fff3e2" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M-6 94 l8 6 M2 92 l6 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
    `</g>` +
    `<g class="bk-armL">` +
    `<path d="M0 0 v82" stroke="#eaa878" stroke-width="24" stroke-linecap="round"/>` +
    `<path d="M-14 -4 h28 v34 q-14 6 -28 0Z" fill="#e2e9ef"/>` +
    `<circle cx="0" cy="88" r="15" fill="#eaa878"/>` +
    `</g>` +
    `<g class="bk-armR">` +
    `<path d="M0 0 v82" stroke="#f6c391" stroke-width="24" stroke-linecap="round"/>` +
    `<path d="M-14 -4 h28 v34 q-14 6 -28 0Z" fill="#eef2f5"/>` +
    `<circle cx="0" cy="88" r="15" fill="#f6c391"/>` +
    `</g>` +
    `<path d="M-46 -158 q46 -16 92 0 l6 128 q-52 14 -104 0Z" fill="#f4f6f8"/>` +
    `<path d="M-24 -160 q24 14 48 0 l-4 14 q-20 8 -40 0Z" fill="#dfe7ee"/>` +
    [-126, -104, -82, -60, -38]
      .map((sy) => `<path d="M-44 ${sy} h88" stroke="#5b7fa6" stroke-width="7" opacity=".8"/>`)
      .join("") +
    `<path d="M-49 -34 h98 l4 44 h-106Z" fill="#3c4a7a"/>` +
    `<path d="M-49 -34 h98 v12 h-98Z" fill="#2f3a63"/>` +
    `<path d="M-38 -20 v22 M38 -20 v22" stroke="rgba(255,255,255,.25)" stroke-width="3" stroke-dasharray="4 4"/>` +
    `<g class="bk-head">` +
    `<path d="M-44 -196 q-4 -66 44 -72 q50 4 48 66 q-2 44 -26 60 q-22 14 -44 0 q-20 -16 -22 -54z" fill="#f6c391"/>` +
    `<path d="M-48 -222 q2 -60 50 -64 q48 4 48 64 q-18 -26 -50 -20 q-28 -4 -48 20Z" fill="#6e2418"/>` +
    `<path d="M-28 -254 q28 -18 58 -2" stroke="#9c4630" stroke-width="9" stroke-linecap="round" fill="none"/>` +
    `<path d="M-16 -266 q22 -12 40 0" stroke="#b45a3c" stroke-width="6" stroke-linecap="round" fill="none" opacity=".8"/>` +
    bkFace("#eaa878", { singleEar: true, noSad: true }) +
    `</g></g>`
  );
}

function jillSVG(): string {
  return (
    `<g class="bk-kid jj-jill">` +
    `<ellipse class="bk-shadow" cx="0" cy="118" rx="68" ry="14" fill="rgba(60,80,20,.35)"/>` +
    `<g class="bk-legL">` +
    `<path d="M0 0 v92" stroke="#efb98a" stroke-width="25" stroke-linecap="round"/>` +
    `<rect x="-13" y="64" width="26" height="32" rx="8" fill="#fff6ea"/>` +
    `<path d="M-17 90 q17 -14 34 0 q8 18 -17 22 q-23 -2 -17 -22Z" fill="#26231f"/>` +
    `</g>` +
    `<g class="bk-legR">` +
    `<path d="M0 0 v92" stroke="#f8cfa5" stroke-width="25" stroke-linecap="round"/>` +
    `<rect x="-13" y="64" width="26" height="32" rx="8" fill="#fff6ea"/>` +
    `<path d="M-17 90 q17 -14 34 0 q8 18 -17 22 q-23 -2 -17 -22Z" fill="#33302e"/>` +
    `</g>` +
    `<g class="bk-armL">` +
    `<path d="M0 0 v80" stroke="#efb98a" stroke-width="22" stroke-linecap="round"/>` +
    `<path d="M-13 -4 h26 v32 q-13 6 -26 0Z" fill="#277985"/>` +
    `<circle cx="0" cy="86" r="14" fill="#efb98a"/>` +
    `</g>` +
    `<g class="bk-armR">` +
    `<path d="M0 0 v80" stroke="#f8cfa5" stroke-width="22" stroke-linecap="round"/>` +
    `<path d="M-13 -4 h26 v32 q-13 6 -26 0Z" fill="#2e8b96"/>` +
    `<circle cx="0" cy="86" r="14" fill="#f8cfa5"/>` +
    `</g>` +
    `<path d="M-40 -158 q40 -14 80 0 l26 136 q-66 18 -132 0Z" fill="#35a3ae"/>` +
    `<path d="M-40 -158 q40 -14 80 0 l4 30 q-44 8 -88 0Z" fill="#2e8b96"/>` +
    `<path d="M-64 -34 q64 16 128 0 l2 12 q-66 18 -132 0Z" fill="#7fd4d9"/>` +
    `<path d="M-18 -118 l-12 80 M18 -118 l12 80" stroke="rgba(20,90,100,.45)" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="0" cy="-120" r="8" fill="#f7b731"/><circle cx="0" cy="-94" r="8" fill="#f7b731"/>` +
    `<g class="bk-head">` +
    `<path d="M-44 -196 q-4 -66 44 -72 q50 4 48 66 q-2 44 -26 60 q-22 14 -44 0 q-20 -16 -22 -54z" fill="#f8cfa5"/>` +
    `<g class="jj-flame">${bkHair("flame", "#e85d10", "#f5821f")}</g>` +
    bkFace("#efb98a", { singleEar: true, noSad: true }) +
    `</g></g>`
  );
}

function pailSVG(): string {
  return (
    `<g class="jj-pail">` +
    `<ellipse cx="0" cy="48" rx="58" ry="12" fill="rgba(50,60,30,.28)"/>` +
    `<path d="M-46 -40 Q0 -96 46 -40" stroke="#880e4f" stroke-width="8" fill="none" stroke-linecap="round"/>` +
    `<circle cx="-46" cy="-38" r="6" fill="#880e4f"/><circle cx="46" cy="-38" r="6" fill="#880e4f"/>` +
    `<path d="M-48 -38 L-34 40 Q0 52 34 40 L48 -38Z" fill="#d81b74"/>` +
    `<path d="M-44 -34 L-32 36 Q-14 42 -10 38 L-14 -34Z" fill="#f06292" opacity=".9"/>` +
    `<path d="M22 -34 L16 36 Q30 38 34 36 L44 -34Z" fill="#ad1457" opacity=".75"/>` +
    `<path d="M-26 -16 l4 34" stroke="rgba(255,255,255,.4)" stroke-width="6" stroke-linecap="round"/>` +
    `<ellipse cx="0" cy="-38" rx="48" ry="13" fill="#f48fb1"/>` +
    `<g class="jj-pail-water" opacity=".25">` +
    `<ellipse cx="0" cy="-36" rx="40" ry="9" fill="#29b6f6"/>` +
    `<path d="M-22 -36 q10 -4 20 0 t20 0" stroke="#b3e5fc" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `</g></g>`
  );
}

function wellSVG(): string {
  const stoneCols = ["#a89a86", "#97876f", "#b7a892", "#8a7a62"];
  let stones = "";
  for (let r = 0; r < 4; r += 1) {
    const off = r % 2 === 1 ? 20 : 0;
    for (let c = 0; c < 5; c += 1) {
      const cx = -96 + c * 46 + off;
      const cy = 6 + r * 28;
      if (cx > 98 || cx < -98) continue;
      stones +=
        `<ellipse cx="${cx}" cy="${cy}" rx="21" ry="15" fill="${stoneCols[(r * 5 + c) % stoneCols.length]}"/>` +
        `<path d="M${cx - 10} ${cy - 4} q10 -8 20 0" stroke="rgba(255,244,220,.5)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
  }
  return (
    `<g class="jj-well">` +
    `<ellipse cx="0" cy="112" rx="128" ry="24" fill="rgba(50,60,30,.32)"/>` +
    `<rect x="-106" y="-8" width="212" height="118" rx="16" fill="#8a7a62"/>` +
    stones +
    `<ellipse cx="0" cy="-6" rx="108" ry="28" fill="#6d5f4b"/>` +
    `<ellipse cx="0" cy="-4" rx="90" ry="20" fill="#17384a"/>` +
    `<path d="M-40 -4 q24 -8 52 0" stroke="#2e6b8a" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    `<path d="M-18 -8 q12 -4 26 0" stroke="#9fd8ef" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M-86 -10 V-154 M86 -10 V-154" stroke="#7a4a2b" stroke-width="17" stroke-linecap="round"/>` +
    `<path d="M-90 -14 V-152 M82 -14 V-152" stroke="#96683a" stroke-width="6" stroke-linecap="round"/>` +
    `<g class="jj-crank">` +
    `<path d="M-88 -104 H92" stroke="#8a5a34" stroke-width="15" stroke-linecap="round"/>` +
    `<path d="M-32 -104 H32" stroke="#a5763f" stroke-width="19" stroke-linecap="round"/>` +
    `<path d="M92 -104 L121 -104 L121 -66" stroke="#7a4a2b" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" fill="none"/>` +
    `<circle cx="121" cy="-66" r="9" fill="#7a4a2b"/>` +
    `</g>` +
    `<g class="jj-rope-bucket">` +
    `<path d="M0 -104 V-24" stroke="#d9c39a" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M-22 -24 L-16 14 Q0 20 16 14 L22 -24Z" fill="#96683a"/>` +
    `<path d="M-18 -20 L-14 10 Q-4 14 0 12 L0 -20Z" fill="#b98a56"/>` +
    `<ellipse class="jj-well-water" cx="0" cy="-22" rx="18" ry="5" fill="#29b6f6"/>` +
    `</g>` +
    `<path d="M-128 -144 L0 -252 L128 -144 L106 -128 L0 -216 L-106 -128Z" fill="#d92b20"/>` +
    `<path d="M-112 -136 L0 -232 L112 -136" stroke="#b71c12" stroke-width="10" fill="none"/>` +
    `<path d="M-86 -156 L-6 -226 M12 -224 L94 -152" stroke="rgba(255,180,150,.65)" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M-128 -144 L128 -144" stroke="#8f130b" stroke-width="8" stroke-linecap="round"/>` +
    `<circle cx="0" cy="-254" r="13" fill="#f7b731"/><circle cx="-4" cy="-258" r="4" fill="#ffe08a"/>` +
    `</g>`
  );
}

function rigJack(el: Element): BkRig {
  return {
    el,
    upper: null,
    legL: el.querySelector(".bk-legL")!,
    legR: el.querySelector(".bk-legR")!,
    armL: el.querySelector(".bk-armL")!,
    armR: el.querySelector(".bk-armR")!,
    head: el.querySelector(".bk-head"),
    eyes: el.querySelector(".bk-eyes") as SVGElement,
    eyesShut: el.querySelector(".bk-eyes-shut") as SVGElement,
    smile: el.querySelector(".bk-smile") as SVGElement,
    sad: null,
    mouthO: el.querySelector(".bk-mouth-o") as SVGElement,
    laugh: el.querySelector(".bk-laugh") as SVGElement,
    shadow: el.querySelector(".bk-shadow"),
    hair: el.querySelector(".jj-flame"),
  };
}

function limbs(
  ch: BkRig,
  isJack: boolean,
  legSwing: number,
  armSwing: number,
  innerArm: number | null,
  innerSide: number,
  sit: boolean,
  flail: number,
  t: number,
): void {
  const ls = sit ? 0 : legSwing;
  const as = sit ? 0 : armSwing;
  ch.legL.setAttribute(
    "transform",
    `translate(${isJack ? -20 : -19} ${isJack ? -96 : -92}) rotate(${(sit ? -58 : ls + flail * Math.sin(t * 11) * 38).toFixed(1)})`,
  );
  ch.legR.setAttribute(
    "transform",
    `translate(${isJack ? 20 : 19} ${isJack ? -96 : -92}) rotate(${(sit ? 58 : -ls + flail * Math.cos(t * 10) * 38).toFixed(1)})`,
  );
  let aL = sit ? 34 : -as + flail * Math.sin(t * 12) * 55;
  let aR = sit ? -34 : as + flail * Math.cos(t * 11) * 55;
  if (innerArm !== null && !sit && flail < 0.3) {
    if (innerSide < 0) aL = innerArm;
    else aR = innerArm;
  }
  ch.armL.setAttribute(
    "transform",
    `translate(${isJack ? -42 : -36} ${isJack ? -148 : -146}) rotate(${aL.toFixed(1)})`,
  );
  ch.armR.setAttribute(
    "transform",
    `translate(${isJack ? 42 : 36} ${isJack ? -148 : -146}) rotate(${aR.toFixed(1)})`,
  );
}

export function buildJackJill({ stage, reduced, onVisualTap }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(7);
  const pathD = PTS.map((pt, i) => `${i === 0 ? "M" : "L"}${pt[0]} ${pt[1]}`).join(" ");
  const stoneCols = ["#c49a63", "#b98a56", "#d3ab72", "#a87c4c", "#e0bc85", "#b0824f"];
  const buildStones = (count: number, spread: number, rMin: number, rMax: number) => {
    let out = "";
    for (let i = 0; i < count; i += 1) {
      const k = rr(0, 1);
      const pt = pathPoint(PTS, k);
      const off = (rr(0, 1) * 2 - 1) * spread * (1 - 0.35 * k);
      const cx = pt.x + off;
      const cy = pt.y + off * 0.32 + rr(-8, 8);
      const rx = rr(rMin, rMax) * (1 - 0.3 * k);
      const ry = rx * rr(0.55, 0.75);
      const col = stoneCols[Math.floor(rr(0, stoneCols.length))]!;
      out +=
        `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${col}" opacity="${rr(0.75, 1).toFixed(2)}"/>` +
        `<path d="M${(cx - rx * 0.5).toFixed(1)} ${(cy - ry * 0.25).toFixed(1)} Q${cx.toFixed(1)} ${(cy - ry * 0.72).toFixed(1)} ${(cx + rx * 0.45).toFixed(1)} ${(cy - ry * 0.28).toFixed(1)}" stroke="rgba(255,244,220,.5)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
    return out;
  };

  const extraDefs =
    `<linearGradient id="jjHill" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#c4d93e"/><stop offset=".5" stop-color="#a9c62e"/><stop offset="1" stop-color="#7fae2e"/>` +
    `</linearGradient>` +
    `<linearGradient id="jjHillFar" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#9dbf6a"/><stop offset="1" stop-color="#759c4e"/>` +
    `</linearGradient>`;

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#jjSky)"/>` +
    `<circle cx="250" cy="120" r="270" fill="url(#jjGlow)"/>` +
    bkWash(rr, 12, -80, 1500, 20, 300, ["#ffffff", "#e6f2f4", "#f4f6e8"], 22, 52, 0.22) +
    `<g class="jj-layer-far" filter="url(#jjRough)">` +
    `<path d="M-220 620 Q120 380 430 470 Q700 545 900 430 Q1250 250 1820 470 L1820 1060 L-220 1060 Z" fill="url(#jjHillFar)" opacity=".8"/>` +
    bkPine(120, 560, 1.15, "#6d5a8f", "#584a7d") +
    bkPine(225, 600, 0.9, "#7a669e", "#63518a") +
    bkPine(1330, 540, 1.25, "#6d5a8f", "#584a7d") +
    bkPine(1465, 590, 1, "#7a669e", "#63518a") +
    bkPine(1215, 500, 0.8, "#584a7d", "#4a3d6b") +
    bkPine(60, 640, 0.85, "#63518a", "#524276") +
    `</g>` +
    `<g class="jj-clouds" opacity=".92">` +
    `<g class="jj-cloud" fill="#fff"><ellipse cx="0" cy="0" rx="120" ry="36"/><ellipse cx="-52" cy="-22" rx="58" ry="36"/><ellipse cx="14" cy="-34" rx="64" ry="42"/><ellipse cx="70" cy="-14" rx="48" ry="30"/></g>` +
    `<g class="jj-cloud" fill="#fff"><ellipse cx="0" cy="0" rx="120" ry="36"/><ellipse cx="-52" cy="-22" rx="58" ry="36"/><ellipse cx="14" cy="-34" rx="64" ry="42"/><ellipse cx="70" cy="-14" rx="48" ry="30"/></g>` +
    `<g class="jj-cloud" fill="#fff" opacity=".8"><ellipse cx="0" cy="0" rx="120" ry="36"/><ellipse cx="-52" cy="-22" rx="58" ry="36"/><ellipse cx="14" cy="-34" rx="64" ry="42"/><ellipse cx="70" cy="-14" rx="48" ry="30"/></g>` +
    `</g>` +
    `<g class="jj-layer-hill">` +
    `<path d="M-220 1060 L-220 760 Q180 700 380 585 Q560 478 700 360 Q830 250 960 205 Q1120 155 1280 300 Q1460 460 1560 700 L1820 820 L1820 1060 Z" fill="url(#jjHill)" filter="url(#jjRough)"/>` +
    `<path d="M960 205 Q1120 155 1280 300 Q1460 460 1560 700 L1820 820 L1820 1060 L1180 1060 Q1160 640 1080 420 Q1010 270 960 205Z" fill="#8fbc2c" opacity=".55" filter="url(#jjRough)"/>` +
    bkWash(rr, 30, 60, 1500, 300, 880, ["#cfe35a", "#9cc733", "#b7d63f", "#86b52b"], 14, 34, 0.4) +
    `<path d="${pathD}" stroke="#e3c493" stroke-width="168" stroke-linecap="round" stroke-linejoin="round" fill="none" filter="url(#jjRough)"/>` +
    `<path d="${pathD}" stroke="#d9b87e" stroke-width="128" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".8" filter="url(#jjRough)"/>` +
    `<g filter="url(#jjSoft)">${buildStones(120, 58, 14, 34)}${buildStones(80, 42, 9, 20)}</g>` +
    bkGrass(rr, 210, 0, 1600, 360, 920) +
    bkPine(1185, 470, 1.05, "#6d5a8f", "#584a7d") +
    bkPine(340, 520, 0.95, "#7a669e", "#63518a") +
    bkPine(1420, 650, 1.2, "#6d5a8f", "#584a7d") +
    bkPine(150, 720, 1.05, "#7a669e", "#63518a") +
    bkFlower(760, 800, 0.8, "#f06292") +
    bkFlower(980, 860, 1, "#ff8a3d") +
    bkFlower(1180, 760, 0.75, "#e91e8c") +
    bkFlower(860, 700, 0.65, "#ffffff") +
    bkGrass(rr, 160, 620, 1600, 420, 920) +
    bkFlower(180, 880, 1.25, "#e91e8c") +
    bkFlower(300, 905, 0.95, "#f06292") +
    bkFlower(1240, 885, 1.15, "#e91e8c") +
    bkFlower(1380, 910, 0.9, "#ff8a3d") +
    bkFlower(1120, 845, 0.8, "#f06292") +
    bkFlower(470, 860, 0.75, "#ff8a3d") +
    `</g>` +
    `<g class="jj-well-wrap" transform="translate(1035 240) scale(.88)">${wellSVG()}</g>` +
    `<g class="jj-actors" filter="url(#jjSoft)">${jillSVG()}${jackSVG()}${pailSVG()}</g>` +
    `<g class="jj-fx"></g>` +
    `<g class="jj-layer-fore">` +
    bkLeaf(-30, 1030, 1.2, -18, "#3e8a2e", "#2c6b20") +
    bkLeaf(150, 1030, 1.05, 12, "#4da338", "#357a26") +
    bkLeaf(1620, 1015, 1.5, 18, "#3e8a2e", "#2c6b20") +
    bkLeaf(1470, 1035, 1, -14, "#57ad3e", "#3c852c") +
    bkFlower(90, 915, 1.35, "#e91e8c") +
    bkFlower(1520, 920, 1.3, "#f06292") +
    bkGrass(rr, 90, -40, 1640, 820, 940) +
    `</g>`;

  const wrap = bkScene(stage, "jj", "Jack and Jill", ["#a8d4ea", "#d9edf2", "#f2f3da"], inner, extraDefs);
  const world = wrap.querySelector(".bk-world")!;
  const farLayer = wrap.querySelector(".jj-layer-far")!;
  const foreLayer = wrap.querySelector(".jj-layer-fore")!;
  const clouds = Array.from(wrap.querySelectorAll(".jj-cloud"));
  const wellWrap = wrap.querySelector(".jj-well-wrap")!;
  const crank = wrap.querySelector(".jj-crank")!;
  const ropeBucket = wrap.querySelector(".jj-rope-bucket")!;
  const pail = wrap.querySelector(".jj-pail")!;
  const pailWater = wrap.querySelector(".jj-pail-water")!;
  const jack = rigJack(wrap.querySelector(".jj-jack")!);
  const jill = rigJack(wrap.querySelector(".jj-jill")!);
  const fx = bkParticles(wrap.querySelector(".jj-fx")!);

  const taps: Record<string, number> = { jack: 0, jill: 0, pail: 0, well: 0 };
  const pos = { jack: { x: 250, y: 845 }, jill: { x: 350, y: 830 }, pail: { x: 430, y: 740 } };
  let lastPx = 430;
  let lastPy = 740;

  return {
    scene: null,
    hotspots: [
      { name: "jack", label: "Jack", x: 10, y: 45, w: 16, h: 42 },
      { name: "jill", label: "Jill", x: 24, y: 45, w: 16, h: 42 },
      { name: "pail", label: "Pink pail", x: 18, y: 68, w: 13, h: 20 },
      { name: "well", label: "The well", x: 57, y: 4, w: 17, h: 34 },
    ],
    tap(name) {
      if (taps[name] !== undefined) taps[name] = 1;
      if (name === "jack") fx.spawn("heart", pos.jack.x, pos.jack.y - 250, 5);
      else if (name === "jill") fx.spawn("heart", pos.jill.x, pos.jill.y - 260, 5);
      else if (name === "pail") fx.spawn("drop", pos.pail.x, pos.pail.y - 50, 12);
      else if (name === "well") fx.spawn("drop", 1035, 190, 14);
      onVisualTap?.("jackjill", name);
    },
    update(t, dt, p, playing) {
      Object.keys(taps).forEach((k) => {
        taps[k] = Math.max(0, (taps[k] ?? 0) - dt * 1.4);
      });

      const up = bkSeg(p, 0, 0.3);
      const fetchK = bkSeg(p, 0.3, 0.48);
      const down = bkSeg(p, 0.48, 0.58);
      const jackFall = bkSeg(p, 0.58, 0.78);
      const jillFall = bkSeg(p, 0.7, 0.92);
      const sit = bkSeg(p, 0.9, 1);

      let kJack: number;
      let kJill: number;
      if (p < 0.48) {
        kJack = lerp(0.02, 0.9, up) + fetchK * 0.06;
        kJill = lerp(0.05, 0.93, up) + fetchK * 0.05;
      } else if (p < 0.58) {
        kJack = lerp(0.96, 0.84, down);
        kJill = lerp(0.98, 0.87, down);
      } else {
        kJack = lerp(0.84, 0.1, jackFall);
        kJill =
          p < 0.7
            ? lerp(0.87, 0.8, bkSeg(p, 0.58, 0.7))
            : lerp(0.8, 0.16, jillFall);
      }
      if (!playing && p === 0) {
        kJack = 0.02;
        kJill = 0.05;
      }

      const ptJ = pathPoint(PTS, kJack);
      const ptI = pathPoint(PTS, kJill);
      const isWalking = playing && (p < 0.3 || (p >= 0.48 && p < 0.7));
      const carrying = p < 0.3 || (p >= 0.48 && p < 0.62);
      const fetching = p >= 0.3 && p < 0.48;
      const walkPh = t * 7.2;

      const tapJ = Math.abs(Math.sin(taps.jack! * Math.PI)) * 46 * taps.jack!;
      const tapI = Math.abs(Math.sin(taps.jill! * Math.PI)) * 46 * taps.jill!;
      const tapP = Math.abs(Math.sin(taps.pail! * Math.PI)) * 30 * taps.pail!;
      const tapW = Math.abs(Math.sin(taps.well! * Math.PI)) * 16 * taps.well!;

      const flailJ = jackFall > 0 && jackFall < 1 ? Math.sin(jackFall * Math.PI) : 0;
      const flailI = jillFall > 0 && jillFall < 1 ? Math.sin(jillFall * Math.PI) : 0;

      let jx = ptJ.x - 44;
      let jy = ptJ.y + 16;
      let ix = ptI.x + 62;
      let iy = ptI.y + 6;
      let scaleJ = lerp(1.02, 0.74, kJack);
      let scaleI = lerp(0.98, 0.71, kJill);

      if (sit > 0) {
        jx = lerp(jx, 300, sit);
        jy = lerp(jy, 838, sit) + sit * 26;
        ix = lerp(ix, 500, sit);
        iy = lerp(iy, 830, sit) + sit * 26;
        scaleJ = lerp(scaleJ, 1.04, sit);
        scaleI = lerp(scaleI, 1, sit);
      }

      const bobJ = isWalking ? Math.abs(Math.sin(walkPh)) * 9 : !playing && p === 0 ? Math.sin(t * 2) * 3 : 0;
      const bobI = isWalking ? Math.abs(Math.cos(walkPh)) * 9 : !playing && p === 0 ? Math.cos(t * 2.2) * 3 : 0;
      const laughBounceJ = sit * Math.abs(Math.sin(t * 5.2)) * 13;
      const laughBounceI = sit * Math.abs(Math.sin(t * 5.2 + 1)) * 13;

      let rotJ = jackFall > 0 && jackFall < 1 ? -jackFall * 720 : 0;
      let rotI = jillFall > 0 && jillFall < 1 ? -jillFall * 720 : 0;
      if (sit > 0) {
        rotJ = lerp(rotJ, -4, sit);
        rotI = lerp(rotI, 4, sit);
      }
      if (fetching) {
        rotJ += Math.sin(t * 3) * 2;
        rotI += Math.cos(t * 3) * 2;
      }

      jy = jy - bobJ - laughBounceJ - tapJ;
      iy = iy - bobI - laughBounceI - tapI;
      pos.jack = { x: jx, y: jy };
      pos.jill = { x: ix, y: iy };

      bkSet(jack.el, jx, jy, scaleJ, rotJ);
      bkSet(jill.el, ix, iy, scaleI, rotI);
      if (jack.shadow) jack.shadow.setAttribute("opacity", flailJ > 0.2 ? "0.35" : "1");
      if (jill.shadow) jill.shadow.setAttribute("opacity", flailI > 0.2 ? "0.35" : "1");

      const idleScale = !playing && p === 0 ? 0.12 : 1;
      const legJ = isWalking || idleScale < 1 ? Math.sin(walkPh) * 30 * idleScale : 0;
      const armJ = isWalking || idleScale < 1 ? Math.sin(walkPh) * 24 * idleScale : 0;
      const legI = isWalking || idleScale < 1 ? Math.sin(walkPh + Math.PI) * 30 * idleScale : 0;
      const armI = isWalking || idleScale < 1 ? Math.sin(walkPh + Math.PI) * 24 * idleScale : 0;

      const jInner = carrying ? -52 : fetching ? -118 : null;
      const iInner = carrying ? 52 : fetching ? 118 : null;
      limbs(jack, true, legJ, armJ, jInner, 1, sit > 0.5, flailJ, t);
      limbs(jill, false, legI, armI, iInner, -1, sit > 0.5, flailI, t);

      if (!playing && p === 0) {
        jill.armR.setAttribute(
          "transform",
          `translate(36 -146) rotate(${(-138 + Math.sin(t * 4.5) * 20).toFixed(1)})`,
        );
      }
      if (taps.jack! > 0.15) {
        jack.armL.setAttribute(
          "transform",
          `translate(-42 -148) rotate(${(-140 + Math.sin(t * 9) * 24).toFixed(1)})`,
        );
      }
      if (taps.jill! > 0.15) {
        jill.armR.setAttribute(
          "transform",
          `translate(36 -146) rotate(${(140 + Math.sin(t * 9) * 24).toFixed(1)})`,
        );
      }

      const jMode: BkExprMode = sit > 0.4 ? "laugh" : flailJ > 0.25 ? "o" : "smile";
      const iMode: BkExprMode = sit > 0.4 ? "laugh" : flailI > 0.25 ? "o" : "smile";
      bkExpr(jack, jMode, t % 3.7 > 0.12 && t % 3.7 < 0.24);
      bkExpr(jill, iMode, t % 4.3 > 0.1 && t % 4.3 < 0.22);

      if (jack.head) {
        jack.head.setAttribute(
          "transform",
          `rotate(${(sit > 0.4 ? Math.sin(t * 5.2) * 5 : Math.sin(t * 1.8) * 2.5).toFixed(1)} 0 -190)`,
        );
      }
      if (jill.head) {
        jill.head.setAttribute(
          "transform",
          `rotate(${(sit > 0.4 ? Math.cos(t * 5.2) * 5 : Math.cos(t * 1.9) * 2.5).toFixed(1)} 0 -190)`,
        );
      }
      if (jill.hair) {
        jill.hair.setAttribute(
          "transform",
          `rotate(${(Math.sin(t * 3.1) * 4 - flailI * 16).toFixed(1)} 0 -230)`,
        );
      }

      let px = lastPx;
      let py = lastPy;
      let pRot = 0;
      let pScale = 0.9;
      let waterOp = 0.25;
      if (p < 0.3 || (!playing && p === 0)) {
        px = (jx + ix) * 0.5;
        py = Math.max(jy, iy) - 118 + (playing ? Math.sin(walkPh * 2) * 4 : 0);
        pRot = Math.sin(t * 2.4) * 5;
        pScale = lerp(0.95, 0.78, kJack);
        waterOp = 0.25;
      } else if (p < 0.48) {
        const handX = (jx + ix) * 0.5;
        const handY = Math.max(jy, iy) - 118;
        const dip = Math.sin(fetchK * Math.PI);
        px = lerp(handX, 1035, dip);
        py = lerp(handY, 238 + dip * 36, dip);
        pRot = Math.sin(fetchK * Math.PI * 2) * 9;
        pScale = 0.8;
        waterOp = 1;
        if (fetchK > 0.42 && fetchK < 0.58 && bkChance(0.5, dt)) {
          fx.spawn("drop", 1035, 215, 2);
        }
      } else if (p < 0.62) {
        px = (jx + ix) * 0.5;
        py = Math.max(jy, iy) - 118;
        pRot = Math.sin(t * 5) * 8;
        pScale = 0.85;
        waterOp = 1;
        if (bkChance(0.25, dt)) {
          fx.spawn("drop", px, py - 40, 1);
        }
      } else if (p < 0.92) {
        const spill = bkSeg(p, 0.62, 0.92);
        const pp = pathPoint(PTS, lerp(0.8, 0.2, spill));
        px = pp.x + 30;
        py = pp.y - 30 - Math.abs(Math.sin(spill * Math.PI * 3)) * (1 - spill) * 70;
        pRot = spill * 300;
        pScale = 0.9;
        waterOp = 1 - spill;
        if (bkChance(0.65, dt)) {
          fx.spawn("drop", px, py - 30, 2);
        }
      } else {
        const rest = bkSeg(p, 0.92, 1);
        px = lerp(lastPx, 415, rest);
        py = lerp(lastPy, 832, rest);
        pRot = lerp(0, 96, rest);
        pScale = 0.95;
        waterOp = 0;
      }
      lastPx = px;
      lastPy = py;
      pos.pail = { x: px, y: py };
      bkSet(pail, px, py - tapP, pScale, pRot);
      pailWater.setAttribute("opacity", clamp(waterOp, 0, 1).toFixed(2));

      const wellDip = fetching ? Math.sin(fetchK * Math.PI) : 0;
      wellWrap.setAttribute("transform", `translate(1035 ${(240 - tapW * 0.4).toFixed(1)}) scale(.88)`);
      ropeBucket.setAttribute("transform", `translate(0 ${(wellDip * 52 - tapW).toFixed(1)})`);
      crank.setAttribute("transform", `rotate(${(wellDip * 40 + taps.well! * 30).toFixed(1)} 0 -104)`);

      const sway = reduced ? 0 : Math.sin(t * 0.4) * 7;
      farLayer.setAttribute("transform", `translate(${(sway * 0.5).toFixed(1)} 0)`);
      foreLayer.setAttribute("transform", `translate(${(-sway).toFixed(1)} 0)`);

      const cloudBases: ReadonlyArray<readonly [number, number, number]> = [
        [330, 130, 1],
        [1240, 105, 0.85],
        [820, 74, 0.6],
      ];
      clouds.forEach((c, i) => {
        const [bx, by, sc] = cloudBases[i]!;
        let cx = bx + ((t * (7 + i * 3)) % 1900) - 200;
        if (cx > 1750) cx -= 1900;
        c.setAttribute("transform", `translate(${cx.toFixed(0)} ${by}) scale(${sc})`);
      });

      const focus = bkSeg(p, 0.05, 0.42) - bkSeg(p, 0.55, 0.9);
      const camS = 1 + focus * 0.13;
      const fx2 = lerp(800, 900, focus);
      const fy2 = lerp(450, 360, focus);
      world.setAttribute(
        "transform",
        `translate(${fx2.toFixed(1)} ${fy2.toFixed(1)}) scale(${camS.toFixed(3)}) translate(${(-fx2 + sway * 0.6).toFixed(1)} ${(-fy2).toFixed(1)})`,
      );

      if (sit > 0.55 && bkChance(0.06, dt)) {
        fx.spawn("heart", (jx + ix) * 0.5, Math.min(jy, iy) - 250, 1);
      }
      if (sit > 0.3 && sit < 0.75 && bkChance(0.3, dt)) {
        fx.spawn("star", jx, jy - 220, 1);
      }

      fx.step(dt);
      bkSyncHotspots(stage, [
        [jx - 95, jy - 300, 190, 310],
        [ix - 95, iy - 310, 190, 320],
        [px - 70, py - 90, 140, 150],
        [905, 10, 270, 330],
      ]);
    },
  };
}
