import {
  bkChance,
  bkCloud,
  bkExpr,
  bkFlower,
  bkGrass,
  bkKid,
  bkLeaf,
  bkParticles,
  bkPose,
  bkRainLines,
  bkRig,
  bkRng,
  bkScene,
  bkSeg,
  bkSet,
  bkStoneWall,
  bkSyncHotspots,
  bkWash,
  clamp,
  damp,
  ease,
  lerp,
} from "../bkToolkit.ts";
import type { RhymeSceneApi, RhymeSceneContext } from "../types.ts";

/* ---------- 4. Itsy-Bitsy Spider (seed 53, sp, 16.93s) ---------- */
export function buildSpider({ stage, reduced, onVisualTap }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(53);
  const legPaths = [
    [-74, -46, "M-74 -46 Q-130 -92 -164 -60"],
    [74, -46, "M74 -46 Q130 -92 164 -60"],
    [-74, -12, "M-74 -12 Q-140 -26 -174 8"],
    [74, -12, "M74 -12 Q140 -26 174 8"],
    [-74, 22, "M-74 22 Q-134 38 -164 80"],
    [74, 22, "M74 22 Q134 38 164 80"],
    [-74, 56, "M-74 56 Q-120 96 -140 132"],
    [74, 56, "M74 56 Q120 96 140 132"],
  ] as const;

  let splashDrops = "";
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 15) * Math.PI;
    splashDrops += `<circle cx="${(Math.cos(a) * 110).toFixed(0)}" cy="${(-Math.sin(a) * 68).toFixed(0)}" r="${(7 + (i % 3) * 3)}" fill="#4fc3f7"/>`;
  }

  let sunRays = "";
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    sunRays += `<line x1="${(Math.cos(a) * 92).toFixed(1)}" y1="${(Math.sin(a) * 92).toFixed(1)}" x2="${(Math.cos(a) * 126).toFixed(1)}" y2="${(Math.sin(a) * 126).toFixed(1)}" stroke="#f7b731" stroke-width="13" stroke-linecap="round"/>`;
  }

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#spSky)"/>` +
    `<g class="bk-sun" transform="translate(1340 170)">` +
    `<circle r="230" fill="url(#spGlow)"/>` +
    `<g class="bk-sunrays">${sunRays}</g>` +
    `<circle r="72" fill="#ffd93d"/><circle r="58" fill="#ffe08a"/>` +
    `<circle cx="-22" cy="-12" r="7" fill="#8a5a1e"/><circle cx="22" cy="-12" r="7" fill="#8a5a1e"/>` +
    `<path d="M-24 14 Q0 38 24 14" stroke="#8a5a1e" stroke-width="7" stroke-linecap="round" fill="none"/>` +
    `<ellipse cx="-42" cy="8" rx="11" ry="7" fill="rgba(244,130,110,.6)"/>` +
    `<ellipse cx="42" cy="8" rx="11" ry="7" fill="rgba(244,130,110,.6)"/>` +
    `</g>` +
    bkWash(rr, 10, 500, 1500, 20, 280, ["#ffffff"], 22, 52, 0.22) +
    `<g class="bk-raincloud" opacity=".96">` +
    bkCloud(0, 0, 1.5, "#8fa3b8", "bk-rc") +
    bkCloud(-160, 26, 1.1, "#7d93ab", "bk-rc") +
    bkCloud(170, 30, 1.15, "#9db2c6", "bk-rc") +
    `</g>` +
    `<g class="bk-rainbow" opacity="0" fill="none" stroke-width="30" stroke-linecap="round">` +
    `<path d="M240 760 A640 640 0 0 1 1520 760" stroke="#e4573d"/>` +
    `<path d="M285 760 A595 595 0 0 1 1475 760" stroke="#f7b731"/>` +
    `<path d="M330 760 A550 550 0 0 1 1430 760" stroke="#57b84b"/>` +
    `<path d="M375 760 A505 505 0 0 1 1385 760" stroke="#3e7cb1"/>` +
    `</g>` +
    `<g filter="url(#spSoft)">` +
    bkStoneWall(rr, -80, -40, 470, 760, ["#c94f42", "#b8432f", "#d95f4a", "#a83a2a", "#8f3122"], 128, 104) +
    `<path d="M-90 -40 L440 -40 L410 56 L-90 56Z" fill="#8a3a2e"/>` +
    `<path d="M-60 44 L400 44" stroke="#c25a44" stroke-width="14" stroke-linecap="round"/>` +
    `</g>` +
    `<path d="M-220 1060 L-220 740 Q380 650 860 710 Q1320 770 1820 680 L1820 1060Z" fill="#a9c62e" filter="url(#spRough)"/>` +
    bkWash(rr, 24, 380, 1580, 700, 900, ["#cfe35a", "#9cc733", "#b7d63f"], 14, 34, 0.4) +
    `<g class="bk-spout">` +
    `<path d="M470 -60 H620 V640 Q620 740 720 760 L760 770 L736 838 L690 822 Q470 796 470 640Z" fill="#9aa3ad"/>` +
    `<path d="M486 -60 H530 V640 Q530 730 620 770 L580 792 Q486 742 486 640Z" fill="#b6bec7"/>` +
    `<path d="M582 -60 H620 V640 Q620 740 720 760 L702 800 Q582 770 582 640Z" fill="#7d8791"/>` +
    `<path d="M462 120 H628 M462 330 H628 M462 520 H628" stroke="#6d767f" stroke-width="17" stroke-linecap="round"/>` +
    `<path d="M474 114 H560 M474 324 H560 M474 514 H560" stroke="#c9d1d9" stroke-width="6" stroke-linecap="round"/>` +
    `<ellipse cx="748" cy="804" rx="22" ry="38" transform="rotate(14 748 804)" fill="#5d666f"/>` +
    `<ellipse cx="748" cy="804" rx="14" ry="26" transform="rotate(14 748 804)" fill="#333a42"/>` +
    `<path class="bk-spoutwater" d="M750 790 Q810 810 830 856 L736 856 Q724 812 750 790Z" fill="#29b6f6" opacity="0"/>` +
    `</g>` +
    `<ellipse cx="760" cy="856" rx="270" ry="42" fill="#7fd4f7" opacity=".55"/>` +
    `<g class="bk-ripples" fill="none" stroke="#b3e5fc" stroke-width="6">` +
    `<ellipse cx="760" cy="856" rx="60" ry="12"/><ellipse cx="760" cy="856" rx="60" ry="12"/>` +
    `<ellipse cx="760" cy="856" rx="60" ry="12"/><ellipse cx="760" cy="856" rx="60" ry="12"/>` +
    `</g>` +
    bkGrass(rr, 180, 380, 1600, 680, 940) +
    `<path d="M980 880 q-10 -60 -30 -96 M1030 884 q4 -68 20 -106 M1070 882 q14 -52 40 -82" stroke="#7fb069" stroke-width="17" stroke-linecap="round" fill="none" opacity=".8"/>` +
    bkFlower(1180, 900, 1.05, "#e91e8c") +
    bkFlower(1360, 880, 0.85, "#f06292") +
    bkFlower(500, 915, 0.9, "#ff8a3d") +
    `<g class="bk-rainlayer" opacity="0">${bkRainLines(rr, 120)}</g>` +
    `<g filter="url(#spSoft)">` +
    `<path class="bk-thread" d="M545 30 Q680 300 818 656" stroke="#fff" stroke-width="4" fill="none" opacity=".75"/>` +
    `<g class="bk-spider">` +
    `<ellipse cx="0" cy="96" rx="86" ry="15" fill="rgba(50,60,30,.28)"/>` +
    legPaths
      .map(
        ([, , d]) =>
          `<path class="bk-spleg" d="${d}" stroke="#5d4037" stroke-width="17" stroke-linecap="round" fill="none"/>`,
      )
      .join("") +
    `<circle cx="0" cy="0" r="88" fill="#6d4c41"/>` +
    `<ellipse cx="-26" cy="-34" rx="34" ry="20" transform="rotate(-24 -26 -34)" fill="#8a6552"/>` +
    `<path d="M62 -46 q32 54 12 104 q-22 24 -52 24 q38 -18 46 -62 q6 -34 -6 -66Z" fill="#5d4037" opacity=".7"/>` +
    `<ellipse cx="-30" cy="-24" rx="21" ry="28" fill="#fff"/><ellipse cx="30" cy="-24" rx="21" ry="28" fill="#fff"/>` +
    `<g class="bk-speyes"><circle cx="-30" cy="-24" r="11" fill="#2b1c12"/><circle cx="30" cy="-24" r="11" fill="#2b1c12"/><circle cx="-26" cy="-29" r="4" fill="#fff"/><circle cx="34" cy="-29" r="4" fill="#fff"/></g>` +
    `<ellipse cx="-52" cy="8" rx="13" ry="8" fill="rgba(244,130,110,.6)"/><ellipse cx="52" cy="8" rx="13" ry="8" fill="rgba(244,130,110,.6)"/>` +
    `<path class="bk-spmouth-smile" d="M-24 26 Q0 48 24 26" stroke="#3e2723" stroke-width="8" stroke-linecap="round" fill="none"/>` +
    `<g class="bk-spmouth-o" style="display:none"><ellipse cx="0" cy="34" rx="15" ry="20" fill="#7e2a2a"/><ellipse cx="0" cy="44" rx="9" ry="6" fill="#e06a7a"/></g>` +
    `</g>` +
    `<g class="bk-splash" opacity="0" transform="translate(790 806)">${splashDrops}<path d="M-66 10 Q-40 -42 -10 -10 Q0 -52 10 -10 Q40 -42 66 10Z" fill="#29b6f6" opacity=".9"/></g>` +
    `</g>` +
    `<g class="bk-fx"></g>` +
    bkLeaf(1620, 1020, 1.35, 18, "#3e8a2e", "#2c6b20") +
    bkLeaf(1460, 1040, 1, -14, "#57ad3e", "#3c852c");

  const wrap = bkScene(stage, "sp", "Itsy-Bitsy Spider", ["#a8d4ea", "#d9edf2", "#eef3da"], inner);
  const sun = wrap.querySelector(".bk-sun")!;
  const sunRaysEl = wrap.querySelector(".bk-sunrays")!;
  const rainCloud = wrap.querySelector(".bk-raincloud")!;
  const rainbow = wrap.querySelector(".bk-rainbow")!;
  const spoutWater = wrap.querySelector(".bk-spoutwater")!;
  const rippleEls = Array.from(wrap.querySelectorAll(".bk-ripples ellipse"));
  const rainLayer = wrap.querySelector(".bk-rainlayer")!;
  const rainLines = wrap.querySelector(".bk-rainlines")!;
  const thread = wrap.querySelector(".bk-thread")!;
  const spider = wrap.querySelector(".bk-spider")!;
  const spLegs = Array.from(wrap.querySelectorAll(".bk-spleg"));
  const spEyes = wrap.querySelector(".bk-speyes")!;
  const mouthSmile = wrap.querySelector(".bk-spmouth-smile") as SVGElement;
  const mouthO = wrap.querySelector(".bk-spmouth-o") as SVGElement;
  const splash = wrap.querySelector(".bk-splash")!;
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);
  const taps: Record<string, number> = { spider: 0, cloud: 0, sun: 0 };

  return {
    scene: null,
    hotspots: [
      { name: "spider", label: "Itsy-Bitsy Spider", x: 40, y: 60, w: 22, h: 36 },
      { name: "cloud", label: "Rain cloud", x: 620 / 16, y: 10 / 9, w: 560 / 16, h: 220 / 9 },
      { name: "sun", label: "Sun", x: 1170 / 16, y: 10 / 9, w: 340 / 16, h: 270 / 9 },
    ],
    tap(name) {
      if (taps[name] !== undefined) taps[name] = 1;
      if (name === "spider") fx.spawn("heart", 820, 560, 5);
      else if (name === "cloud") fx.spawn("drop", 900, 220, 12);
      else if (name === "sun") fx.spawn("star", 1340, 170, 8);
      onVisualTap?.("spider", name);
    },
    update(t, dt, p, playing) {
      taps.spider = Math.max(0, taps.spider! - dt * 0.7);
      taps.cloud = Math.max(0, taps.cloud! - dt * 0.45);
      taps.sun = Math.max(0, taps.sun! - dt * 0.6);

      const phase = p < 0.34 ? "climb" : p < 0.58 ? "rain" : p < 0.78 ? "sun" : "again";
      let sy: number;
      if (p < 0.34) sy = lerp(740, 210, ease(p / 0.34));
      else if (p < 0.58) sy = lerp(210, 756, ease((p - 0.34) / 0.24));
      else if (p < 0.78) sy = 756;
      else sy = lerp(756, 230, ease((p - 0.78) / 0.22));
      if (!playing && p === 0) sy = 740;
      sy -= Math.abs(Math.sin(taps.spider! * Math.PI)) * 90 * taps.spider!;

      const sway = reduced ? 0 : Math.sin(t * 1.65) * 16;
      const sx = 818 + sway;
      bkSet(spider, sx, sy, 1, sway * 0.4);
      thread.setAttribute(
        "d",
        `M545 30 Q${((545 + sx) / 2).toFixed(0)} ${((sy - 90) / 2).toFixed(0)} ${sx.toFixed(0)} ${(sy - 84).toFixed(0)}`,
      );

      const climbing = phase === "climb" || phase === "again";
      spLegs.forEach((leg, i) => {
        const swing = climbing
          ? Math.sin(t * 7 + (i % 4) * 1.7 + (i % 2 ? Math.PI : 0)) * 17
          : Math.sin(t * 2.4 + i) * 5;
        leg.setAttribute(
          "transform",
          `rotate(${swing.toFixed(1)} ${i % 2 ? 74 : -74} ${-46 + Math.floor(i / 2) * 34})`,
        );
      });

      const wet = phase === "rain" || (phase === "sun" && p < 0.66);
      mouthSmile.style.display = wet ? "none" : "";
      mouthO.style.display = wet ? "" : "none";
      spEyes.setAttribute("transform", `translate(0 ${(wet ? -7 : Math.sin(t * 1.4) * 3).toFixed(1)})`);

      const rainAmt = phase === "rain" ? 1 : taps.cloud!;
      rainLayer.setAttribute("opacity", (rainAmt * 0.9).toFixed(2));
      rainLines.setAttribute("transform", `translate(0 ${(((t * 680) % 180) - 180).toFixed(0)})`);
      spoutWater.setAttribute("opacity", (rainAmt * 0.95).toFixed(2));
      rainCloud.setAttribute(
        "transform",
        `translate(${lerp(1900, 930, bkSeg(rainAmt, 0, 1)).toFixed(0)} ${(128 + Math.sin(t * 0.6) * 9).toFixed(1)})`,
      );

      rippleEls.forEach((el, i) => {
        const k = (t * 0.55 + i * 0.25) % 1;
        el.setAttribute("rx", (50 + k * 230).toFixed(0));
        el.setAttribute("ry", (10 + k * 34).toFixed(0));
        el.setAttribute("opacity", (rainAmt * (1 - k) * 0.6).toFixed(2));
      });

      const splashAmt = phase === "rain" && p > 0.52 ? bkSeg(p, 0.52, 0.58) * (1 - bkSeg(p, 0.6, 0.7)) : 0;
      splash.setAttribute("opacity", splashAmt.toFixed(2));
      splash.setAttribute("transform", `translate(790 806) scale(${lerp(0.6, 1.3, splashAmt).toFixed(2)})`);
      if (p > 0.5 && p < 0.6 && bkChance(0.5, dt)) {
        fx.spawn("drop", 790, 790, 3);
      }

      const sunAmt = phase === "sun" || phase === "again" ? 1 : 0.3 + taps.sun! * 0.7;
      bkSet(sun, 1340, lerp(250, 150, sunAmt), lerp(0.82, 1.08, sunAmt) + taps.sun! * 0.18, 0);
      sunRaysEl.setAttribute(
        "transform",
        `rotate(${((t * (reduced ? 3 : 13) * (1 + taps.sun! * 3)) % 360).toFixed(1)})`,
      );
      rainbow.setAttribute("opacity", phase === "sun" || phase === "again" ? "0.4" : "0");

      fx.step(dt);
      bkSyncHotspots(stage, [
        [sx - 170, sy - 170, 340, 340],
        [620, 10, 560, 220],
        [1170, 10, 340, 270],
      ]);
    },
  };
}

/* ---------- 5. Teddy Bear, Teddy Bear, Turn Around (seed 61, te, 24.55s) ---------- */
export function buildTeddy({ stage, onVisualTap }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(61);
  const bookCols = ["#e4573d", "#3e7cb1", "#57b84b", "#f6b93b", "#9b59b6", "#e5638c"];
  let books = "";
  for (let row = 0; row < 3; row += 1) {
    const sy = 224 + row * 146;
    books += `<rect x="86" y="${sy + 106}" width="304" height="16" rx="4" fill="#8a5a34"/>`;
    for (let i = 0; i < 6; i += 1) {
      const bx = 98 + i * 46;
      const col = bookCols[(i + row) % bookCols.length]!;
      const tilt = i === 5 ? ` transform="rotate(-9 ${bx + 19} ${sy + 104})"` : "";
      books += `<g${tilt}><rect x="${bx}" y="${sy}" width="38" height="104" rx="4" fill="${col}"/><rect x="${bx + 6}" y="${sy + 18}" width="26" height="14" fill="rgba(255,255,255,.55)"/></g>`;
    }
  }

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#teSky)"/>` +
    bkWash(rr, 22, -40, 1620, 0, 620, ["#f7e3c2", "#e8c496", "#f2d8b8"], 18, 44, 0.4) +
    `<rect x="-220" y="700" width="2040" height="360" fill="#b98a5e"/>` +
    `<path d="M-220 700 H1820" stroke="#8a5a34" stroke-width="16"/>` +
    bkWash(rr, 18, -40, 1620, 720, 920, ["#c99a68", "#a5764c", "#d9ab78"], 16, 36, 0.45) +
    `<g>` +
    `<path d="M1130 520 V290 A140 140 0 0 1 1410 290 V520Z" fill="#243a75" stroke="#8a5a34" stroke-width="24"/>` +
    `<path d="M1130 350 H1410 M1270 150 V520" stroke="#8a5a34" stroke-width="14"/>` +
    `<path d="M1200 220 A24 24 0 1 0 1230 264 A18 18 0 1 1 1200 220Z" fill="#f7ead0"/>` +
    `<circle cx="1330" cy="230" r="5" fill="#ffe9a8"/><circle cx="1366" cy="296" r="4" fill="#fff"/><circle cx="1186" cy="310" r="4.5" fill="#ffe9a8"/>` +
    `<path d="M1110 520 H1430" stroke="#96683a" stroke-width="22" stroke-linecap="round"/>` +
    `</g>` +
    `<rect x="66" y="196" width="344" height="470" rx="14" fill="#96683a"/>` +
    `<rect x="82" y="212" width="312" height="438" rx="8" fill="#7a4a2b"/>` +
    books +
    `<g><rect x="520" y="150" width="170" height="140" rx="12" fill="#8a5a34"/><rect x="536" y="166" width="138" height="108" fill="#bfe3f2"/><circle cx="628" cy="204" r="20" fill="#ffd93d"/><path d="M536 274 Q584 220 674 274Z" fill="#7fae2e"/></g>` +
    `<g><rect x="740" y="170" width="140" height="170" rx="12" fill="#8a5a34"/><rect x="756" y="186" width="108" height="138" fill="#fbe3ec"/><path d="M810 286 C770 250 774 212 810 238 C846 212 850 250 810 286Z" fill="#e5638c"/></g>` +
    `<g>` +
    `<rect x="1150" y="560" width="420" height="180" rx="16" fill="#7a4a2b"/>` +
    `<rect x="1506" y="420" width="64" height="320" rx="14" fill="#8a5a34"/><circle cx="1538" cy="410" r="22" fill="#96683a"/>` +
    `<rect x="1166" y="500" width="340" height="120" rx="22" fill="#e5638c"/>` +
    `<rect x="1166" y="500" width="340" height="34" rx="12" fill="#f28ba8"/>` +
    `<path d="M1200 564 h260 M1220 594 h220" stroke="#fff" stroke-width="5" stroke-dasharray="14 14" opacity=".65"/>` +
    `<rect x="1400" y="470" width="106" height="62" rx="22" fill="#fff6ea"/>` +
    `</g>` +
    `<g class="bk-lamp">` +
    `<circle class="bk-lampglow" cx="520" cy="470" r="215" fill="url(#teGlow)"/>` +
    `<ellipse cx="520" cy="762" rx="46" ry="14" fill="#5d4632"/>` +
    `<path d="M520 550 V760" stroke="#5d4632" stroke-width="17" stroke-linecap="round"/>` +
    `<path class="bk-shade" d="M466 490 L492 414 H548 L574 490Z" fill="#f7b731"/>` +
    `<path d="M466 490 H574" stroke="#e8873a" stroke-width="10" stroke-linecap="round"/>` +
    `</g>` +
    `<ellipse cx="820" cy="812" rx="400" ry="64" fill="#c94f42"/>` +
    `<ellipse cx="820" cy="812" rx="322" ry="50" fill="#e8873a"/>` +
    `<ellipse cx="820" cy="812" rx="238" ry="36" fill="#f2d8b8"/>` +
    `<g filter="url(#teSoft)">` +
    `<g class="bk-teddy">` +
    `<ellipse cx="0" cy="206" rx="150" ry="24" fill="rgba(50,40,20,.3)"/>` +
    `<g class="bk-tlegL"><path d="M0 0 v78" stroke="#a5764c" stroke-width="62" stroke-linecap="round"/><ellipse cx="0" cy="86" rx="44" ry="28" fill="#b98a5e"/><ellipse cx="0" cy="88" rx="26" ry="16" fill="#e8cfa0"/></g>` +
    `<g class="bk-tlegR"><path d="M0 0 v78" stroke="#96683a" stroke-width="62" stroke-linecap="round"/><ellipse cx="0" cy="86" rx="44" ry="28" fill="#a5764c"/><ellipse cx="0" cy="88" rx="26" ry="16" fill="#e8cfa0"/></g>` +
    `<g class="bk-tupper">` +
    `<g class="bk-tarmL"><path d="M0 0 v108" stroke="#a5764c" stroke-width="54" stroke-linecap="round"/><circle cx="0" cy="116" r="34" fill="#a5764c"/><circle cx="0" cy="118" r="18" fill="#e8cfa0"/></g>` +
    `<g class="bk-tarmR"><path d="M0 0 v108" stroke="#96683a" stroke-width="54" stroke-linecap="round"/><circle cx="0" cy="116" r="34" fill="#96683a"/><circle cx="0" cy="118" r="18" fill="#e8cfa0"/></g>` +
    `<ellipse cx="0" cy="10" rx="128" ry="138" fill="#b98a5e"/>` +
    `<ellipse cx="-30" cy="-22" rx="68" ry="86" fill="#c99a68" opacity=".6"/>` +
    `<ellipse cx="0" cy="24" rx="80" ry="96" fill="#e8cfa0"/>` +
    `<g class="bk-thead">` +
    `<circle cx="-74" cy="-228" r="46" fill="#b98a5e"/><circle cx="-74" cy="-228" r="24" fill="#e8cfa0"/>` +
    `<circle cx="74" cy="-228" r="46" fill="#a5764c"/><circle cx="74" cy="-228" r="24" fill="#e8cfa0"/>` +
    `<circle cx="0" cy="-168" r="104" fill="#c99a68"/>` +
    `<ellipse cx="-28" cy="-204" rx="52" ry="38" fill="#d9ab78" opacity=".7"/>` +
    `<ellipse cx="0" cy="-142" rx="54" ry="42" fill="#f2ddba"/>` +
    `<ellipse cx="0" cy="-156" rx="22" ry="15" fill="#4a2e1b"/>` +
    `<path d="M0 -142 v14 M-22 -124 q22 14 44 0" stroke="#4a2e1b" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    `<g class="bk-teyes"><circle cx="-38" cy="-186" r="11" fill="#2b1c12"/><circle cx="38" cy="-186" r="11" fill="#2b1c12"/><circle cx="-34" cy="-191" r="4" fill="#fff"/><circle cx="42" cy="-191" r="4" fill="#fff"/></g>` +
    `<g class="bk-teyes-shut" style="display:none"><path d="M-52 -186 q14 -12 28 0 M24 -186 q14 -12 28 0" stroke="#2b1c12" stroke-width="6" stroke-linecap="round" fill="none"/></g>` +
    `<ellipse cx="-68" cy="-156" rx="18" ry="11" fill="rgba(244,130,110,.55)"/><ellipse cx="68" cy="-156" rx="18" ry="11" fill="rgba(244,130,110,.55)"/>` +
    `</g>` +
    `<path d="M0 -68 l-38 -19 v38Z M0 -68 l38 -19 v38Z" fill="#c22e3a"/><circle cx="0" cy="-68" r="13" fill="#a32430"/>` +
    `</g></g>` +
    bkKid({
      cls: "bk-techild",
      skin: "#d99a68",
      skinD: "#c68642",
      hairStyle: "spiky",
      hair: "#2a1c12",
      hairD: "#4a3220",
      shirt: "#7fb8d9",
      shirtD: "#5d9bc4",
      stripes: "#ffffff",
      pants: "#3e7cb1",
      pantsD: "#32648f",
      legCol: "#3e7cb1",
      legColD: "#32648f",
      shoes: "#f6b93b",
    }) +
    `</g>` +
    `<g class="bk-zzz" opacity="0" fill="#7fb8d9" font-weight="900" font-family="'Comic Sans MS','Chalkboard SE','Segoe Print',cursive">` +
    `<text class="bk-z" font-size="54">Z</text><text class="bk-z" font-size="72">Z</text><text class="bk-z" font-size="94">Z</text>` +
    `</g>` +
    `<rect class="bk-dim" x="-220" y="-160" width="2040" height="1220" fill="#16265c" opacity="0" pointer-events="none"/>` +
    `<g class="bk-fx"></g>`;

  const wrap = bkScene(stage, "te", "Teddy Bear, Teddy Bear, Turn Around", ["#f2d8b8", "#eecfa8", "#e8c496"], inner);
  const teddy = wrap.querySelector(".bk-teddy")!;
  const tUpper = wrap.querySelector(".bk-tupper")!;
  const tHead = wrap.querySelector(".bk-thead")!;
  const tArmL = wrap.querySelector(".bk-tarmL")!;
  const tArmR = wrap.querySelector(".bk-tarmR")!;
  const tLegL = wrap.querySelector(".bk-tlegL")!;
  const tLegR = wrap.querySelector(".bk-tlegR")!;
  const tEyes = wrap.querySelector(".bk-teyes") as SVGElement;
  const tEyesShut = wrap.querySelector(".bk-teyes-shut") as SVGElement;
  const lampGlow = wrap.querySelector(".bk-lampglow")!;
  const shade = wrap.querySelector(".bk-shade")!;
  const dimOverlay = wrap.querySelector(".bk-dim")!;
  const zzz = wrap.querySelector(".bk-zzz")!;
  const zEls = Array.from(wrap.querySelectorAll(".bk-z"));
  const childCh = bkRig(wrap.querySelector(".bk-techild")!);
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);

  const lineStarts = [0, 0.12, 0.25, 0.374, 0.496, 0.614, 0.741, 0.862, 1];
  const pose: Record<string, number> = {
    flip: 1,
    bend: 0,
    jump: 0,
    armUp: 0,
    armDown: 0,
    headTilt: 0,
    dim: 0,
    sleep: 0,
  };
  let manualAction = -1;
  let manualCycle = 0;
  let manualT = 0;

  return {
    scene: null,
    hotspots: [
      { name: "teddy", label: "Teddy bear", x: 560 / 16, y: 150 / 9, w: 520 / 16, h: 680 / 9 },
      { name: "child", label: "Child in pyjamas", x: 1010 / 16, y: 400 / 9, w: 240 / 16, h: 420 / 9 },
    ],
    tap(name) {
      if (name === "teddy") {
        manualAction = manualCycle % 8;
        manualCycle += 1;
        manualT = 0;
        fx.spawn("heart", 820, 360, 4);
      } else if (name === "child") {
        fx.spawn("heart", 1120, 470, 5);
      }
      onVisualTap?.("teddy", name);
    },
    update(t, dt, p, playing) {
      let line = 0;
      for (let i = 0; i < 8; i += 1) {
        if (p >= lineStarts[i]!) line = i;
      }
      const lineP = clamp((p - lineStarts[line]!) / (lineStarts[line + 1]! - lineStarts[line]!), 0, 1);

      let act = line;
      let actP = ease(lineP);
      if (manualAction >= 0) {
        manualT += dt / 1.7;
        if (manualT >= 1) {
          manualAction = -1;
        } else {
          act = manualAction;
          actP = ease(manualT);
        }
      }

      const target: Record<string, number> = {
        flip: 1,
        bend: 0,
        jump: 0,
        armUp: 0,
        armDown: 0,
        headTilt: 0,
        dim: 0,
        sleep: 0,
      };
      const wave = Math.sin(actP * Math.PI);
      if (act === 0) target.flip = Math.cos(actP * Math.PI * 2);
      else if (act === 1) {
        target.bend = wave * 0.92;
        target.armDown = wave;
      } else if (act === 2) {
        target.jump = wave;
        target.armUp = wave;
      } else if (act === 3) {
        target.armUp = wave;
        target.headTilt = -wave * 0.28;
      } else if (act === 4) {
        target.bend = wave * 0.62;
        target.armDown = wave * 0.7;
      } else if (act === 5) {
        target.bend = wave * 1.05;
        target.armDown = wave;
      } else if (act === 6) {
        target.armUp = wave * 0.8;
        target.dim = actP;
      } else if (act === 7) {
        target.dim = 1;
        target.sleep = actP;
        target.headTilt = actP * 0.42;
        target.bend = actP * 0.22;
      }
      if (p >= 0.741 && manualAction < 0) target.dim = 1;
      if (p >= 0.862 && manualAction < 0) target.sleep = ease((p - 0.862) / 0.138);

      Object.keys(pose).forEach((k) => {
        pose[k] = k === "flip" ? target[k]! : damp(pose[k]!, target[k]!, 7, dt);
      });

      const crouch = act === 2 ? Math.sin(clamp(actP * 1.15, 0, 1) * Math.PI) * 0.16 : 0;
      const ty = 600 - pose.jump! * 170 + Math.sin(t * 1.7) * 3 * (1 - pose.sleep!) + crouch * 40;
      teddy.setAttribute(
        "transform",
        `translate(820 ${ty.toFixed(1)}) scale(${(pose.flip! * 1.02).toFixed(3)} ${(1.02 - crouch * 0.3).toFixed(3)})`,
      );
      tUpper.setAttribute("transform", `rotate(${(pose.bend! * 34 + pose.sleep! * 8).toFixed(1)} 0 60)`);
      tHead.setAttribute("transform", `rotate(${(-pose.headTilt! * 57 + pose.sleep! * 16).toFixed(1)} 0 -140)`);

      const armOut = 24 + pose.armUp! * 128 - pose.armDown! * 16;
      const waveArm = act === 6 ? Math.sin(t * 6) * 20 * (1 - pose.sleep!) : 0;
      tArmL.setAttribute("transform", `translate(-104 -52) rotate(${(armOut + Math.sin(t * 2.1) * 4).toFixed(1)})`);
      tArmR.setAttribute("transform", `translate(104 -52) rotate(${(-(armOut + waveArm - Math.sin(t * 2.1) * 4)).toFixed(1)})`);
      tLegL.setAttribute("transform", `translate(-58 118) rotate(${(-pose.jump! * 18).toFixed(1)})`);
      tLegR.setAttribute("transform", `translate(58 118) rotate(${(pose.jump! * 18).toFixed(1)})`);

      const sleeping = pose.sleep! > 0.4;
      tEyes.style.display = sleeping ? "none" : "";
      tEyesShut.style.display = sleeping ? "" : "";

      lampGlow.setAttribute("opacity", Math.max(0.08, 1 - pose.dim! * 0.92).toFixed(2));
      shade.setAttribute("fill", pose.dim! > 0.5 ? "#b98a5e" : "#f7b731");
      dimOverlay.setAttribute("opacity", (pose.dim! * 0.42).toFixed(2));
      zzz.setAttribute("opacity", pose.sleep!.toFixed(2));
      zEls.forEach((z, i) => {
        z.setAttribute(
          "transform",
          `translate(${960 + i * 62} ${(330 - i * 72 + Math.sin(t * 1.3 + i) * 9).toFixed(1)}) rotate(-8)`,
        );
      });

      const cb = Math.abs(Math.sin(t * 3.5)) * 6 * (playing ? 1 : 0.3);
      bkSet(childCh.el, 1128, 724 - cb, 0.8, 0);
      if (pose.sleep! > 0.3) {
        bkPose(childCh, { legL: 10, legR: -10, armL: 20, armR: 146 + Math.sin(t * 6) * 20, head: 8 });
      } else if (playing) {
        const clap = Math.sin(t * 7) * 16;
        bkPose(childCh, { legL: 10, legR: -10, armL: 56 + clap, armR: 56 - clap, head: Math.sin(t * 1.8) * 4 });
      } else {
        bkPose(childCh, { legL: 10, legR: -10, armL: 18 + Math.sin(t * 2) * 5, armR: 18 - Math.sin(t * 2) * 5, head: Math.sin(t * 1.8) * 3 });
      }
      bkExpr(childCh, act === 2 ? "laugh" : "smile", t % 3.8 > 0.12 && t % 3.8 < 0.24);

      fx.step(dt);
      bkSyncHotspots(stage, [
        [560, 150, 520, 680],
        [1010, 400, 240, 420],
      ]);
    },
  };
}

/* ---------- 6. The Wheels on the Bus (seed 71, bs, 42.00s) ---------- */
export function buildBus({ stage, onVisualTap }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(71);
  const streetHouse = (x: number, body: string, roof: string) =>
    `<g><rect x="${x - 95}" y="430" width="190" height="210" rx="8" fill="${body}"/>` +
    `<path d="M${x - 112} 440 L${x} 340 L${x + 112} 440Z" fill="${roof}"/>` +
    `<rect x="${x - 62}" y="468" width="42" height="46" rx="6" fill="#fff3c4"/>` +
    `<rect x="${x + 20}" y="468" width="42" height="46" rx="6" fill="#fff3c4"/>` +
    `<rect x="${x - 24}" y="544" width="48" height="96" rx="6" fill="#7a4a2b"/></g>`;

  const streetTree = (x: number, s: number) =>
    `<g transform="translate(${x} 648) scale(${s})">` +
    `<rect x="-14" y="-120" width="28" height="120" rx="8" fill="#7a4a2b"/>` +
    `<circle cx="0" cy="-164" r="66" fill="#57ad3e"/><circle cx="-44" cy="-136" r="44" fill="#4da338"/>` +
    `<circle cx="48" cy="-136" r="42" fill="#6db84e"/>` +
    `<circle cx="-18" cy="-174" r="10" fill="#d92b20"/><circle cx="24" cy="-152" r="9" fill="#e85d10"/>` +
    `<circle cx="4" cy="-126" r="9" fill="#d92b20"/></g>`;

  const strip =
    streetHouse(180, "#f2d8b8", "#c94f42") +
    streetTree(430, 1) +
    streetHouse(660, "#bfe3f2", "#3e7cb1") +
    streetTree(920, 0.9) +
    streetHouse(1160, "#fbe3ec", "#9b59b6") +
    streetTree(1420, 1.05) +
    streetHouse(1640, "#d9edc8", "#57b84b");

  const passenger = (
    x: number,
    skin: string,
    hairStyle: "bun" | "curly" | "flame",
    hair: string,
    shirt: string,
  ) =>
    `<g class="bk-pax">` +
    `<path d="M${x - 42} -114 Q${x} -138 ${x + 42} -114 V-30 H${x - 42}Z" fill="${shirt}"/>` +
    `<g transform="translate(${x} -30) scale(.62)">` +
    `<path d="M-44 -196 q-4 -66 44 -72 q50 4 48 66 q-2 44 -26 60 q-22 14 -44 0 q-20 -16 -22 -54z" fill="${skin}"/>` +
    (hairStyle === "bun"
      ? `<circle cx="0" cy="-292" r="24" fill="${hair}"/><path d="M-48 -226 q4 -56 48 -60 q48 4 50 60 q-24 -14 -50 -8 q-26 -6 -48 8Z" fill="${hair}"/>`
      : hairStyle === "curly"
        ? `<circle cx="-38" cy="-238" r="20" fill="${hair}"/><circle cx="-22" cy="-264" r="22" fill="${hair}"/><circle cx="2" cy="-276" r="24" fill="${hair}"/><circle cx="26" cy="-264" r="22" fill="${hair}"/><circle cx="42" cy="-238" r="20" fill="${hair}"/>`
        : `<path d="M-46 -226 C-54 -286 -16 -336 8 -360 C18 -324 58 -282 48 -216 C30 -248 -24 -250 -46 -226Z" fill="${hair}"/>`) +
    `<ellipse cx="-17" cy="-212" rx="6" ry="10" fill="#2b1c12"/><ellipse cx="17" cy="-212" rx="6" ry="10" fill="#2b1c12"/>` +
    `<path d="M2 -208 q14 16 6 30 q-6 9 -18 5" stroke="rgba(160,90,55,.8)" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    `<path d="M-16 -162 q17 15 36 2" stroke="#8a3b2e" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    `</g></g>`;

  const wheelSvg = (cls: string) => {
    let lugs = "";
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3;
      lugs += `<circle cx="${(Math.cos(a) * 60).toFixed(1)}" cy="${(Math.sin(a) * 60).toFixed(1)}" r="13" fill="#8fa3b8"/>`;
    }
    return `<g class="${cls}"><circle r="96" fill="#2e3440"/><circle r="78" fill="#3a4250"/><circle r="44" fill="#c9d4dc"/>${lugs}<circle r="17" fill="#f7b731"/></g>`;
  };

  let dashes = "";
  for (let i = 0; i < 9; i += 1) {
    dashes += `<rect class="bk-dash" y="884" width="128" height="20" rx="8" fill="#fff3c4"/>`;
  }

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#bsSky)"/>` +
    `<circle cx="1450" cy="120" r="240" fill="url(#bsGlow)"/>` +
    bkWash(rr, 10, -40, 1600, 20, 300, ["#ffffff"], 22, 52, 0.22) +
    `<g opacity=".92">${bkCloud(300, 120, 1)}${bkCloud(1050, 90, 0.8)}</g>` +
    `<g class="bk-street"><g class="bk-street-a">${strip}</g><g class="bk-street-b">${strip}</g></g>` +
    `<rect x="-220" y="648" width="2040" height="94" fill="#8fbc2c"/>` +
    bkGrass(rr, 90, -40, 1640, 648, 742) +
    `<rect x="-220" y="742" width="2040" height="318" fill="#5d666f"/>` +
    `<path d="M-220 742 H1820" stroke="#e8e2d4" stroke-width="12"/>` +
    dashes +
    `<g class="bk-rainlayer" opacity="0">${bkRainLines(rr, 110)}</g>` +
    `<g class="bk-bus" filter="url(#bsSoft)">` +
    `<ellipse cx="0" cy="252" rx="560" ry="36" fill="rgba(20,26,34,.42)"/>` +
    `<path d="M-540 210 H470 Q526 210 526 140 V-80 Q526 -240 420 -276 Q330 -302 220 -302 H-490 Q-582 -302 -582 -200 V160 Q-582 210 -540 210Z" fill="#f7b731"/>` +
    `<path d="M-530 -276 H300 Q420 -276 476 -220 H-550 Q-550 -266 -530 -276Z" fill="#ffd95e" opacity=".75"/>` +
    `<rect x="-540" y="96" width="1066" height="70" fill="#e8873a"/>` +
    `<rect x="-520" y="150" width="1020" height="26" fill="#c94f42"/>` +
    `<rect x="-492" y="-252" width="196" height="196" rx="22" fill="#bfe9f7" stroke="#d98a1f" stroke-width="12"/>` +
    `<rect x="-272" y="-252" width="196" height="196" rx="22" fill="#bfe9f7" stroke="#d98a1f" stroke-width="12"/>` +
    `<rect x="-52" y="-252" width="196" height="196" rx="22" fill="#bfe9f7" stroke="#d98a1f" stroke-width="12"/>` +
    passenger(-394, "#f2c29b", "bun", "#5d3a24", "#e5638c") +
    passenger(-174, "#8a5a3c", "curly", "#181008", "#57b84b") +
    passenger(46, "#f6d3ae", "flame", "#c94a08", "#3e7cb1") +
    `<rect x="-520" y="-56" width="676" height="90" fill="#f7b731"/>` +
    `<path d="M196 -252 L420 -252 Q504 -240 504 -86 L196 -86Z" fill="#bfe9f7" stroke="#d98a1f" stroke-width="12"/>` +
    `<g transform="translate(300 -66)">` +
    `<path d="M-40 -52 Q0 -76 40 -52 V58 H-40Z" fill="#3e7cb1"/>` +
    `<g class="bk-driverarm"><path d="M38 -28 L122 106" stroke="#c68642" stroke-width="27" stroke-linecap="round"/></g>` +
    `<g transform="translate(0 56) scale(.78)">` +
    `<path d="M-44 -196 q-4 -66 44 -72 q50 4 48 66 q-2 44 -26 60 q-22 14 -44 0 q-20 -16 -22 -54z" fill="#c68642"/>` +
    `<path d="M-48 -222 q2 -60 50 -64 q48 4 48 64 q-18 -26 -50 -20 q-28 -4 -48 20Z" fill="#241812"/>` +
    `<path d="M-54 -240 h108 v-32 q-54 -24 -108 0Z" fill="#2c5a9e"/><rect x="-64" y="-242" width="128" height="14" rx="6" fill="#234a82"/>` +
    `<ellipse cx="-17" cy="-212" rx="6" ry="10" fill="#2b1c12"/><ellipse cx="17" cy="-212" rx="6" ry="10" fill="#2b1c12"/>` +
    `<path d="M-24 -168 Q-12 -184 2 -172 Q16 -184 28 -168 Q12 -162 2 -168 Q-10 -162 -24 -168Z" fill="#241812"/>` +
    `<path d="M-16 -160 q17 14 36 2" stroke="#8a3b2e" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    `</g></g>` +
    `<circle cx="430" cy="66" r="46" fill="none" stroke="#37423c" stroke-width="15"/>` +
    `<path d="M430 66 L430 22 M430 66 L390 88 M430 66 L470 88" stroke="#37423c" stroke-width="10"/>` +
    `<g class="bk-wiper-a"><path d="M0 0 L0 -112" stroke="#37423c" stroke-width="13" stroke-linecap="round"/><path d="M-26 -112 L26 -112" stroke="#1c2028" stroke-width="16" stroke-linecap="round"/></g>` +
    `<g class="bk-wiper-b"><path d="M0 0 L0 -112" stroke="#37423c" stroke-width="13" stroke-linecap="round"/><path d="M-26 -112 L26 -112" stroke="#1c2028" stroke-width="16" stroke-linecap="round"/></g>` +
    `<g class="bk-doors">` +
    `<rect x="150" y="-40" width="150" height="252" rx="10" fill="#8a5a1e"/>` +
    `<g class="bk-door-l"><rect x="150" y="-40" width="75" height="252" rx="8" fill="#f2c14e"/><rect x="164" y="-16" width="48" height="106" rx="8" fill="#bfe9f7"/></g>` +
    `<g class="bk-door-r"><rect x="225" y="-40" width="75" height="252" rx="8" fill="#e8a51f"/><rect x="238" y="-16" width="48" height="106" rx="8" fill="#bfe9f7"/></g>` +
    `</g>` +
    `<circle cx="502" cy="96" r="30" fill="#fff3c4" stroke="#d98a1f" stroke-width="8"/>` +
    `<path d="M476 164 h40 M476 184 h40" stroke="#8a5a1e" stroke-width="9" stroke-linecap="round"/>` +
    `<g transform="translate(-340 212)">${wheelSvg("bk-wheel-a-inner")}</g>` +
    `<g transform="translate(330 212)">${wheelSvg("bk-wheel-b-inner")}</g>` +
    `</g>` +
    `<g class="bk-fx"></g>`;

  const wrap = bkScene(stage, "bs", "The Wheels on the Bus", ["#a8d4ea", "#d9edf2", "#f2f3da"], inner);
  const clouds = Array.from(wrap.querySelectorAll(".bk-cloud"));
  const streetA = wrap.querySelector(".bk-street-a")!;
  const streetB = wrap.querySelector(".bk-street-b")!;
  const dashEls = Array.from(wrap.querySelectorAll(".bk-dash"));
  const rainLayer = wrap.querySelector(".bk-rainlayer")!;
  const rainLines = wrap.querySelector(".bk-rainlines")!;
  const bus = wrap.querySelector(".bk-bus")!;
  const paxEls = Array.from(wrap.querySelectorAll(".bk-pax"));
  const driverArm = wrap.querySelector(".bk-driverarm")!;
  const wiperA = wrap.querySelector(".bk-wiper-a")!;
  const wiperB = wrap.querySelector(".bk-wiper-b")!;
  const doorL = wrap.querySelector(".bk-door-l")!;
  const doorR = wrap.querySelector(".bk-door-r")!;
  const wheelA = wrap.querySelector(".bk-wheel-a-inner")!;
  const wheelB = wrap.querySelector(".bk-wheel-b-inner")!;
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);

  const tapAction: Record<string, number> = { wheels: 0, wipers: 0, doors: 0, horn: 0 };
  const verseStarts = [0, 0.252, 0.527, 0.768, 1];
  let scroll = 0;
  let wheelRot = 0;
  let doorAmt = 0;

  return {
    scene: null,
    hotspots: [
      { name: "wheels", label: "Bus wheels", x: 280 / 16, y: 640 / 9, w: 1040 / 16, h: 270 / 9 },
      { name: "wipers", label: "Bus wipers", x: 1080 / 16, y: 180 / 9, w: 360 / 16, h: 340 / 9 },
      { name: "doors", label: "Bus doors", x: 920 / 16, y: 440 / 9, w: 190 / 16, h: 300 / 9 },
      { name: "horn", label: "Bus horn", x: 1300 / 16, y: 540 / 9, w: 190 / 16, h: 200 / 9 },
    ],
    tap(name) {
      if (tapAction[name] !== undefined) tapAction[name] = 1;
      if (name === "wheels") fx.spawn("star", 800, 800, 6);
      else if (name === "wipers") fx.spawn("drop", 1230, 330, 8);
      else if (name === "doors") fx.spawn("heart", 1050, 520, 5);
      else if (name === "horn") fx.spawn("note", 1420, 560, 6);
      onVisualTap?.("bus", name);
    },
    update(t, dt, p, playing) {
      Object.keys(tapAction).forEach((k) => {
        tapAction[k] = Math.max(0, tapAction[k]! - dt * 0.8);
      });

      let verse = 0;
      for (let i = 0; i < 4; i += 1) {
        if (p >= verseStarts[i]!) verse = i;
      }
      if (!playing) verse = -1;

      const speed = playing ? 230 : 26;
      scroll = (scroll + dt * speed * (1 + tapAction.wheels! * 1.6)) % 1720;
      streetA.setAttribute("transform", `translate(${(-scroll).toFixed(0)} 0)`);
      streetB.setAttribute("transform", `translate(${(1720 - scroll).toFixed(0)} 0)`);

      dashEls.forEach((d, i) => {
        const dx = (((i * 220 - scroll * 1.7) % 1980) + 1980) % 1980 - 220;
        d.setAttribute("x", dx.toFixed(0));
      });

      clouds.forEach((c, i) => {
        let x = [300, 1050][i]! + ((t * (7 + i * 3)) % 1900) - 200;
        if (x > 1750) x -= 1900;
        c.setAttribute("transform", `translate(${x.toFixed(0)} ${[120, 90][i]}) scale(${[1, 0.8][i]})`);
      });

      wheelRot += dt * (playing ? 260 : 30) * (1 + tapAction.wheels! * 2.4);
      const bounce = playing ? Math.abs(Math.sin(t * 6.4)) * 7 : Math.sin(t * 1.8) * 2.5;
      const hornShake = tapAction.horn! > 0 || verse === 3 ? Math.sin(t * 30) * 3 : 0;
      bus.setAttribute("transform", `translate(${(800 + hornShake).toFixed(1)} ${(512 - bounce).toFixed(1)})`);
      wheelA.setAttribute("transform", `rotate(${(wheelRot % 360).toFixed(1)})`);
      wheelB.setAttribute("transform", `rotate(${(wheelRot % 360).toFixed(1)})`);

      paxEls.forEach((px, i) => {
        const bob = Math.sin(t * 6.4 + i * 1.4) * 6 * (playing ? 1 : 0.3);
        px.setAttribute("transform", `translate(0 ${bob.toFixed(1)})`);
      });

      const wiperAmt = verse === 1 || tapAction.wipers! > 0 ? 1 : 0;
      const wiperSwing = wiperAmt ? Math.sin(t * 4.4) * 46 : 0;
      wiperA.setAttribute("transform", `translate(300 -44) rotate(${(-24 + wiperSwing).toFixed(1)})`);
      wiperB.setAttribute("transform", `translate(452 -40) rotate(${(-24 - wiperSwing).toFixed(1)})`);
      rainLayer.setAttribute("opacity", (wiperAmt * 0.85).toFixed(2));
      rainLines.setAttribute("transform", `translate(0 ${(((t * 680) % 180) - 180).toFixed(0)})`);

      const doorTarget = (verse === 2 && Math.sin(t * 1.9) > -0.15) || tapAction.doors! > 0 ? 1 : 0;
      doorAmt = damp(doorAmt, doorTarget, 5, dt);
      doorL.setAttribute("transform", `translate(${(-doorAmt * 64).toFixed(1)} 0)`);
      doorR.setAttribute("transform", `translate(${(doorAmt * 64).toFixed(1)} 0)`);

      if (verse === 3 || tapAction.horn! > 0) {
        driverArm.setAttribute("transform", `rotate(${(-118 + Math.sin(t * 8) * 16).toFixed(1)} 38 -28)`);
        if (bkChance(0.07, dt)) fx.spawn("note", 1380, 520, 1);
      } else {
        driverArm.setAttribute("transform", `rotate(${(Math.sin(t * 6.4) * 5).toFixed(1)} 38 -28)`);
      }

      fx.step(dt);
      bkSyncHotspots(stage, [
        [280, 640, 1040, 270],
        [1080, 180, 360, 340],
        [920, 440, 190, 300],
        [1300, 540, 190, 200],
      ]);
    },
  };
}

/* ---------- 7. Head, Shoulders, Knees and Toes (seed 83, hs, 29.00s) ---------- */
export function buildHeadShoulders({ stage, reduced, playName }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(83);
  let pickets = "";
  for (let x = -40, i = 0; x < 1680; x += 118, i += 1) {
    const topY = 446 + (i % 3) * 12;
    pickets += `<path d="M${x} 660 V${topY + 24} Q${x + 26} ${topY - 6} ${x + 52} ${topY + 24} V660Z" fill="#f4ead2"/>`;
  }

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#hsSky)"/>` +
    `<g transform="translate(1420 150)">` +
    `<circle r="220" fill="url(#hsGlow)"/>` +
    `<circle r="66" fill="#ffd93d"/><circle r="53" fill="#ffe08a"/>` +
    `<circle cx="-20" cy="-12" r="6" fill="#8a5a1e"/><circle cx="20" cy="-12" r="6" fill="#8a5a1e"/>` +
    `<path d="M-22 12 Q0 34 22 12" stroke="#8a5a1e" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    `</g>` +
    bkWash(rr, 10, -40, 1600, 20, 300, ["#ffffff"], 22, 52, 0.22) +
    `<g opacity=".92">${bkCloud(330, 120, 1)}${bkCloud(920, 84, 0.75)}</g>` +
    `<g transform="translate(150 680)">` +
    `<rect x="-24" y="-220" width="48" height="220" rx="12" fill="#7a4a2b"/>` +
    `<circle cx="0" cy="-290" r="120" fill="#57ad3e"/><circle cx="-78" cy="-240" r="78" fill="#4da338"/>` +
    `<circle cx="80" cy="-240" r="74" fill="#6db84e"/>` +
    `<circle cx="-36" cy="-312" r="14" fill="#d92b20"/><circle cx="42" cy="-276" r="13" fill="#e85d10"/>` +
    `<circle cx="6" cy="-232" r="13" fill="#d92b20"/>` +
    `</g>` +
    `<g filter="url(#hsSoft)">` +
    pickets +
    `<rect x="-40" y="508" width="1720" height="26" fill="#e3d3ae"/>` +
    `<rect x="-40" y="592" width="1720" height="26" fill="#e3d3ae"/>` +
    `</g>` +
    `<path d="M-220 1060 L-220 690 Q420 620 860 670 Q1300 730 1820 640 L1820 1060Z" fill="#a9c62e" filter="url(#hsRough)"/>` +
    bkWash(rr, 26, 40, 1540, 660, 900, ["#cfe35a", "#9cc733", "#b7d63f"], 14, 34, 0.4) +
    bkGrass(rr, 180, 0, 1600, 680, 940) +
    `<ellipse cx="800" cy="856" rx="560" ry="52" fill="#e3c493" opacity=".75"/>` +
    bkFlower(240, 900, 1.1, "#e91e8c") +
    bkFlower(1360, 905, 1.1, "#f06292") +
    bkFlower(1180, 870, 0.8, "#ff8a3d") +
    bkFlower(420, 875, 0.8, "#ffffff") +
    `<g filter="url(#hsSoft)">` +
    bkKid({
      cls: "bk-hsl",
      skin: "#8a5a3c",
      skinD: "#74482c",
      hairStyle: "curly",
      hair: "#181008",
      hairD: "#33241a",
      shirt: "#57b84b",
      shirtD: "#44963a",
      pants: "#7a4a8e",
      pantsD: "#633a73",
      legCol: "#7a4a8e",
      legColD: "#633a73",
      shoes: "#ffffff",
    }) +
    bkKid({
      cls: "bk-hsr",
      skin: "#f6d3ae",
      skinD: "#eec39a",
      hairStyle: "pigtails",
      hair: "#c94a08",
      hairD: "#e8873a",
      dress: true,
      shirt: "#35a3ae",
      shirtD: "#2e8b96",
      trim: "#bfe9f7",
      socks: true,
      shoes: "#e91e8c",
      shoesD: "#c2185b",
    }) +
    bkKid({
      cls: "bk-hsmain",
      skin: "#f2c29b",
      skinD: "#e5a878",
      hairStyle: "cap",
      hair: "#3a2417",
      hairD: "#5d3a24",
      shirt: "#e4573d",
      shirtD: "#c7432a",
      pants: "#2c5a9e",
      pantsD: "#234a82",
      legCol: "#2c5a9e",
      legColD: "#234a82",
      shoes: "#f6b93b",
    }) +
    `<circle class="bk-highlight" r="60" fill="url(#hsGlow)" opacity="0" pointer-events="none"/>` +
    `</g>` +
    `<g class="bk-fx"></g>` +
    bkLeaf(-24, 1030, 1, -16, "#3e8a2e", "#2c6b20") +
    bkLeaf(1624, 1020, 1.2, 16, "#3e8a2e", "#2c6b20");

  const wrap = bkScene(stage, "hs", "Head, Shoulders, Knees and Toes", ["#a8d4ea", "#d9edf2", "#fdf3d8"], inner);
  const clouds = Array.from(wrap.querySelectorAll(".bk-cloud"));
  const mainCh = bkRig(wrap.querySelector(".bk-hsmain")!);
  const leftCh = bkRig(wrap.querySelector(".bk-hsl")!);
  const rightCh = bkRig(wrap.querySelector(".bk-hsr")!);
  const highlight = wrap.querySelector(".bk-highlight")!;
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);

  const seq = [
    "head", "shoulders", "knees", "toes", "knees", "toes",
    "head", "shoulders", "knees", "toes", "knees", "toes",
    "eyes", "ears", "mouth", "nose",
    "head", "shoulders", "knees", "toes", "knees", "toes",
  ] as const;

  const poses: Record<string, { armL: number; armR: number; bend: number; head: number }> = {
    idle: { armL: 14, armR: 14, bend: 0, head: 0 },
    head: { armL: 158, armR: 158, bend: -3, head: -6 },
    shoulders: { armL: -52, armR: -52, bend: 3, head: 0 },
    knees: { armL: 28, armR: 28, bend: 22, head: 10 },
    toes: { armL: 22, armR: 22, bend: 37, head: 16 },
    eyes: { armL: 18, armR: 128, bend: -2, head: -4 },
    ears: { armL: 132, armR: 132, bend: -2, head: 0 },
    mouth: { armL: 18, armR: 96, bend: 2, head: 4 },
    nose: { armL: 18, armR: 104, bend: 2, head: 3 },
  };

  const spotOf: Record<string, readonly [number, number, number]> = {
    head: [800, 300, 120],
    shoulders: [800, 430, 190],
    knees: [800, 700, 150],
    toes: [800, 820, 170],
    eyes: [800, 290, 90],
    ears: [800, 300, 190],
    mouth: [806, 372, 80],
    nose: [806, 336, 70],
  };

  const cur: Record<"armL" | "armR" | "bend" | "head", number> = { armL: 14, armR: 14, bend: 0, head: 0 };
  let tapPart: string | null = null;
  let tapT = 0;

  return {
    scene: null,
    // Order matters: small face targets (eyes/mouth/nose) come after ears/head so they sit on top.
    hotspots: [
      { name: "head", label: "Head", x: 670 / 16, y: 90 / 9, w: 260 / 16, h: 230 / 9 },
      { name: "shoulders", label: "Shoulders", x: 580 / 16, y: 330 / 9, w: 440 / 16, h: 150 / 9 },
      { name: "knees", label: "Knees", x: 640 / 16, y: 610 / 9, w: 320 / 16, h: 150 / 9 },
      { name: "toes", label: "Toes", x: 610 / 16, y: 760 / 9, w: 380 / 16, h: 130 / 9 },
      { name: "ears", label: "Ears", x: 590 / 16, y: 150 / 9, w: 420 / 16, h: 110 / 9 },
      { name: "eyes", label: "Eyes", x: 720 / 16, y: 170 / 9, w: 160 / 16, h: 110 / 9 },
      { name: "mouth", label: "Mouth", x: 740 / 16, y: 300 / 9, w: 130 / 16, h: 90 / 9 },
      { name: "nose", label: "Nose", x: 760 / 16, y: 250 / 9, w: 95 / 16, h: 85 / 9 },
    ],
    tap(name) {
      if (spotOf[name]) {
        tapPart = name;
        tapT = 0;
        const sp = spotOf[name]!;
        fx.spawn("star", sp[0], sp[1], 5);
        playName(name as "head" | "shoulders" | "knees" | "toes" | "ears" | "eyes" | "mouth" | "nose");
      }
    },
    update(t, dt, p, playing) {
      clouds.forEach((c, i) => {
        let x = [330, 920][i]! + ((t * (7 + i * 3)) % 1900) - 200;
        if (x > 1750) x -= 1900;
        c.setAttribute("transform", `translate(${x.toFixed(0)} ${[120, 84][i]}) scale(${[1, 0.75][i]})`);
      });

      const roundP = (p * 2) % 1;
      const beat = clamp(Math.floor(roundP * 22), 0, 21);
      let part: string = playing ? seq[beat]! : "idle";
      if (tapPart) {
        tapT += dt / 1.55;
        if (tapT >= 1) tapPart = null;
        else part = tapPart;
      }

      const target = poses[part] ?? poses.idle!;
      (["armL", "armR", "bend", "head"] as const).forEach((k) => {
        cur[k] = damp(cur[k], target[k], 9, dt);
      });

      const bounce = playing && !reduced ? Math.abs(Math.sin(t * 4.6)) * 12 : Math.sin(t * 1.8) * 3;
      const bendY = cur.bend * 0.9;
      bkSet(mainCh.el, 800, 742 - bounce + bendY * 0.4, 1.12, 0);
      bkPose(mainCh, {
        legL: 11 + cur.bend * 0.22,
        legR: -11 - cur.bend * 0.22,
        armL: cur.armL,
        armR: cur.armR,
        bend: cur.bend,
        head: cur.head,
      });
      bkExpr(mainCh, part === "toes" ? "laugh" : "smile", t % 3.7 > 0.12 && t % 3.7 < 0.24);

      const spot = spotOf[part];
      if (spot) {
        highlight.setAttribute("cx", String(spot[0]));
        highlight.setAttribute("cy", (spot[1] + bendY * 0.4 - bounce).toFixed(1));
        highlight.setAttribute("r", (spot[2] * (1 + Math.sin(t * 7) * 0.08)).toFixed(1));
        highlight.setAttribute("opacity", "0.95");
      } else {
        highlight.setAttribute("opacity", "0");
      }

      const mirrorBeat = clamp(Math.floor(((roundP + 1 / 22) % 1) * 22), 0, 21);
      const mPart = playing ? seq[mirrorBeat]! : "idle";
      const mPose = poses[mPart] ?? poses.idle!;

      const lBounce = playing ? Math.abs(Math.sin(t * 4.6 + 1.2)) * 11 : Math.sin(t * 1.8 + 1) * 2.5;
      bkSet(leftCh.el, 430, 756 - lBounce + mPose.bend * 0.36, 0.94, 0);
      bkPose(leftCh, { legL: 11, legR: -11, armL: mPose.armL, armR: mPose.armR, bend: mPose.bend, head: mPose.head });
      bkExpr(leftCh, "smile", t % 4.1 > 0.12 && t % 4.1 < 0.24);

      const rBounce = Math.abs(Math.sin(t * 4.6 + 2.4)) * 11 * (playing ? 1 : 0.25);
      bkSet(rightCh.el, 1170, 756 - rBounce + mPose.bend * 0.36, 0.94, 0);
      bkPose(rightCh, { legL: 11, legR: -11, armL: mPose.armL, armR: mPose.armR, bend: mPose.bend, head: mPose.head });
      bkExpr(rightCh, "smile", t % 4.4 > 0.12 && t % 4.4 < 0.24);

      fx.step(dt);
      bkSyncHotspots(stage, [
        [670, 90, 260, 230],
        [580, 330, 440, 150],
        [640, 610, 320, 150],
        [610, 760, 380, 130],
        [590, 150, 420, 110],
        [720, 170, 160, 110],
        [740, 300, 130, 90],
        [760, 250, 95, 85],
      ]);
    },
  };
}
