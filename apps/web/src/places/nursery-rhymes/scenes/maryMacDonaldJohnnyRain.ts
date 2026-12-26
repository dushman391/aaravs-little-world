import {
  bkAnimal,
  bkAnimalPose,
  bkChance,
  bkCloud,
  bkExpr,
  bkFlower,
  bkGrass,
  bkKid,
  bkLeaf,
  bkParticles,
  bkPine,
  bkPose,
  bkRainLines,
  bkRig,
  bkRng,
  bkScene,
  bkSeg,
  bkSet,
  bkStoneWall,
  bkSyncHotspots,
  bkWalkPose,
  bkWash,
  clamp,
  damp,
  ease,
  lerp,
  pathPoint,
  type FarmAnimalKind,
} from "../bkToolkit.ts";
import type { RhymeSceneApi, RhymeSceneContext } from "../types.ts";

/* ---------- 8. Mary Had a Little Lamb (seed 91, ma, 45.05s) ---------- */
export function buildMary({
  stage,
  playName,
  sequencedNameAnimal,
}: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(91);
  const PTS: ReadonlyArray<readonly [number, number]> = [
    [270, 830],
    [480, 772],
    [620, 702],
    [740, 624],
    [870, 562],
    [990, 522],
    [1100, 542],
  ];
  const pathD = PTS.map((pt, i) => `${i === 0 ? "M" : "L"}${pt[0]} ${pt[1]}`).join(" ");
  const stoneCols = ["#c49a63", "#b98a56", "#d3ab72", "#a87c4c", "#e0bc85"];
  let stones = "";
  for (let i = 0; i < 110; i += 1) {
    const k = rr(0, 1);
    const pt = pathPoint(PTS, k);
    const off = (rr(0, 1) * 2 - 1) * 52 * (1 - 0.3 * k);
    stones += `<ellipse cx="${(pt.x + off).toFixed(1)}" cy="${(pt.y + off * 0.3 + rr(-6, 6)).toFixed(1)}" rx="${rr(13, 30).toFixed(1)}" ry="${rr(8, 18).toFixed(1)}" fill="${stoneCols[i % stoneCols.length]}" opacity=".9"/>`;
  }

  const maryBow =
    `<ellipse cx="-30" cy="-266" rx="22" ry="13" transform="rotate(-24 -30 -266)" fill="#e5638c"/>` +
    `<ellipse cx="30" cy="-266" rx="22" ry="13" transform="rotate(24 30 -266)" fill="#e5638c"/>` +
    `<circle cx="0" cy="-266" r="10" fill="#d6336c"/>`;

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#maSky)"/>` +
    `<circle cx="220" cy="120" r="240" fill="url(#maGlow)"/>` +
    bkWash(rr, 12, -40, 1600, 20, 300, ["#ffffff", "#e6f2f4", "#f4f6e8"], 22, 52, 0.22) +
    `<g class="bk-clouds" opacity=".92">${bkCloud(520, 110, 0.9)}${bkCloud(1180, 86, 0.75)}</g>` +
    `<path d="M-220 1060 L-220 640 Q420 540 900 630 Q1350 715 1820 620 L1820 1060 Z" fill="#a9c62e" filter="url(#maRough)"/>` +
    bkWash(rr, 28, 40, 1540, 600, 900, ["#cfe35a", "#9cc733", "#b7d63f"], 14, 34, 0.4) +
    bkPine(120, 600, 0.95, "#6d5a8f", "#584a7d") +
    bkPine(300, 560, 0.75, "#7a669e", "#63518a") +
    `<path d="${pathD}" stroke="#e3c493" stroke-width="150" stroke-linecap="round" stroke-linejoin="round" fill="none" filter="url(#maRough)"/>` +
    `<path d="${pathD}" stroke="#d9b87e" stroke-width="112" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".8" filter="url(#maRough)"/>` +
    `<g filter="url(#maSoft)">${stones}</g>` +
    bkGrass(rr, 170, 0, 1600, 620, 940) +
    `<g class="bk-school">` +
    `<g filter="url(#maSoft)">${bkStoneWall(rr, 1130, 380, 400, 330, ["#e8dcc4", "#d9cba8", "#f2e8d2", "#cbb894"], 76, 58)}</g>` +
    `<path d="M1090 400 L1330 250 L1570 400 L1520 436 L1330 318 L1140 436Z" fill="#c94f42"/>` +
    `<path d="M1130 392 L1330 272 L1530 392" stroke="#e8876a" stroke-width="13" stroke-linecap="round" fill="none"/>` +
    `<rect x="1286" y="150" width="88" height="130" rx="10" fill="#e8dcc4"/>` +
    `<path d="M1270 162 L1330 96 L1390 162Z" fill="#c94f42"/>` +
    `<g class="bk-bell"><path d="M1330 176 V206" stroke="#5d4632" stroke-width="9"/><path d="M1306 240 q0 -38 24 -38 q24 0 24 38 l8 14 h-64Z" fill="#f7b731"/><circle cx="1330" cy="262" r="9" fill="#e8873a"/></g>` +
    `<path d="M1330 96 v-64" stroke="#5d4632" stroke-width="8"/>` +
    `<path class="bk-flag" d="M1330 34 q44 -14 84 2 q-40 16 -84 8Z" fill="#e4573d"/>` +
    `<rect x="1180" y="440" width="84" height="96" rx="12" fill="#fff3c4" stroke="#8a5a34" stroke-width="10"/>` +
    `<path d="M1180 488 h84 M1222 440 v96" stroke="#8a5a34" stroke-width="8"/>` +
    `<rect x="1400" y="440" width="84" height="96" rx="12" fill="#fff3c4" stroke="#8a5a34" stroke-width="10"/>` +
    `<path d="M1400 488 h84 M1442 440 v96" stroke="#8a5a34" stroke-width="8"/>` +
    `<g class="bk-schooldoor"><rect x="1282" y="520" width="96" height="190" rx="14" fill="#7a4a2b"/><rect x="1298" y="540" width="64" height="70" rx="10" fill="#fff3c4"/><circle cx="1358" cy="636" r="9" fill="#f7b731"/></g>` +
    `<path d="M1240 710 h180" stroke="#c49a63" stroke-width="20" stroke-linecap="round"/>` +
    `</g>` +
    `<g filter="url(#maSoft)">` +
    bkKid({
      cls: "bk-teacher",
      skin: "#c68642",
      skinD: "#a86a34",
      hairStyle: "bun",
      hair: "#241812",
      hairD: "#3a2a20",
      dress: true,
      shirt: "#7a4a8e",
      shirtD: "#633a73",
      trim: "#e8d4f2",
      socks: true,
      shoes: "#37423c",
    }) +
    bkKid({
      cls: "bk-skid0",
      skin: "#d99a68",
      skinD: "#c68642",
      hairStyle: "spiky",
      hair: "#2a1c12",
      hairD: "#4a3220",
      shirt: "#e4573d",
      shirtD: "#c7432a",
      pants: "#2c5a9e",
      pantsD: "#234a82",
      legCol: "#2c5a9e",
      legColD: "#234a82",
      shoes: "#f6b93b",
    }) +
    bkKid({
      cls: "bk-skid1",
      skin: "#f2c29b",
      skinD: "#e5a878",
      hairStyle: "pigtails",
      hair: "#8a5a34",
      hairD: "#a5764c",
      dress: true,
      shirt: "#57b84b",
      shirtD: "#44963a",
      trim: "#d9edc8",
      socks: true,
      shoes: "#e5638c",
      shoesD: "#d6336c",
    }) +
    bkKid({
      cls: "bk-skid2",
      skin: "#8a5a3c",
      skinD: "#74482c",
      hairStyle: "curly",
      hair: "#181008",
      hairD: "#33241a",
      shirt: "#f6b93b",
      shirtD: "#d98a1f",
      pants: "#37423c",
      pantsD: "#2a332e",
      legCol: "#37423c",
      legColD: "#2a332e",
      shoes: "#3e7cb1",
    }) +
    bkKid({
      cls: "bk-skid3",
      skin: "#f6d3ae",
      skinD: "#eec39a",
      hairStyle: "bun",
      hair: "#3a2a20",
      hairD: "#5d4632",
      dress: true,
      shirt: "#e5638c",
      shirtD: "#d6336c",
      trim: "#fbe3ec",
      socks: true,
      shoes: "#ffffff",
      shoesD: "#e8e2d4",
    }) +
    bkAnimal("lamb", "bk-lamb") +
    bkKid({
      cls: "bk-mary",
      skin: "#f2c29b",
      skinD: "#e5a878",
      hairStyle: "bun",
      hair: "#5d3a24",
      hairD: "#7a4a2b",
      bow: maryBow,
      dress: true,
      shirt: "#3e7cb1",
      shirtD: "#32648f",
      trim: "#bfe9f7",
      socks: true,
      shoes: "#c7432a",
      shoesD: "#a83a24",
    }) +
    `<g class="bk-ball" opacity="0"><circle r="34" fill="#e4573d"/><path d="M-28 -10 Q0 10 28 -10 M-20 20 Q0 -4 20 20" stroke="#fffaf0" stroke-width="9" fill="none"/></g>` +
    `</g>` +
    `<g class="bk-fx"></g>` +
    bkFlower(160, 905, 1.15, "#e91e8c") +
    bkFlower(1460, 915, 1.05, "#f06292") +
    bkFlower(640, 880, 0.8, "#ff8a3d") +
    bkLeaf(-24, 1030, 1, -16, "#3e8a2e", "#2c6b20");

  const wrap = bkScene(stage, "ma", "Mary Had a Little Lamb", ["#a8d4ea", "#d9edf2", "#fdf3d8"], inner);
  const clouds = Array.from(wrap.querySelectorAll(".bk-cloud"));
  const bell = wrap.querySelector(".bk-bell")!;
  const flag = wrap.querySelector(".bk-flag")!;
  const teacherCh = bkRig(wrap.querySelector(".bk-teacher")!);
  const kidChs = [0, 1, 2, 3].map((i) => bkRig(wrap.querySelector(`.bk-skid${i}`)!));
  const lamb = wrap.querySelector(".bk-lamb")!;
  const maryCh = bkRig(wrap.querySelector(".bk-mary")!);
  const ball = wrap.querySelector(".bk-ball")!;
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);
  const taps: Record<string, number> = { mary: 0, lamb: 0, school: 0, children: 0 };

  return {
    scene: null,
    hotspots: [
      { name: "mary", label: "Mary", x: 26, y: 34, w: 17, h: 44 },
      { name: "lamb", label: "Little lamb", x: 40, y: 52, w: 19, h: 30 },
      { name: "school", label: "Schoolhouse", x: 66, y: 8, w: 30, h: 52 },
      { name: "children", label: "Children", x: 52, y: 42, w: 20, h: 38 },
    ],
    tap(name) {
      if (taps[name] !== undefined) taps[name] = 1;
      if (name === "lamb") sequencedNameAnimal("lamb", "sheep");
      else if (name === "mary") playName("mary");
      else if (name === "school") playName("school");
      else if (name === "children") playName("children");
    },
    update(t, dt, p, playing) {
      Object.keys(taps).forEach((k) => {
        taps[k] = Math.max(0, taps[k]! - dt * 1.1);
      });

      clouds.forEach((c, i) => {
        let x = [520, 1180][i]! + ((t * (8 + i * 3)) % 1900) - 200;
        if (x > 1750) x -= 1900;
        c.setAttribute("transform", `translate(${x.toFixed(0)} ${[110, 86][i]}) scale(${[0.9, 0.75][i]})`);
      });

      bell.setAttribute(
        "transform",
        `rotate(${(Math.sin(t * 2.6) * 9 + taps.school! * Math.sin(t * 14) * 16).toFixed(1)} 1330 176)`,
      );
      flag.setAttribute("transform", `rotate(${(Math.sin(t * 3.2) * 5).toFixed(1)} 1330 38)`);

      const walkK = playing ? bkSeg(p, 0.02, 0.72) : 0;
      const pos = pathPoint(PTS, walkK);
      const walking = playing && walkK > 0 && walkK < 1;
      const maryBounce = Math.abs(Math.sin(taps.mary! * Math.PI)) * 34 * taps.mary!;
      const mx = pos.x;
      const my = pos.y + 26 - maryBounce - (walking ? Math.abs(Math.sin(t * 6.2)) * 8 : Math.sin(t * 1.8) * 2);
      bkSet(maryCh.el, mx, my, lerp(1.04, 0.86, walkK), 0);
      if (taps.mary! > 0.15) {
        bkPose(maryCh, { legL: 11, legR: -11, armL: 20, armR: 148 + Math.sin(t * 9) * 20, head: -4 });
      } else if (walking) {
        bkWalkPose(maryCh, t, 1);
      } else if (p > 0.8) {
        const clap = Math.sin(t * 7) * 18;
        bkPose(maryCh, { legL: 11, legR: -11, armL: 64 + clap, armR: 64 - clap, head: Math.sin(t * 3.5) * 4 });
      } else {
        bkPose(maryCh, { legL: 11, legR: -11, armL: 16 + Math.sin(t * 2) * 6, armR: 16 - Math.sin(t * 2) * 6, head: Math.sin(t * 1.7) * 3 });
      }
      bkExpr(maryCh, p > 0.82 ? "laugh" : "smile", t % 3.9 > 0.12 && t % 3.9 < 0.24);

      const lambK = Math.max(0, walkK - 0.045);
      const lpos = pathPoint(PTS, lambK);
      const lambBounce = Math.abs(Math.sin(taps.lamb! * Math.PI * 2)) * 44 * taps.lamb!;
      const lx = lpos.x - 138;
      const ly = lpos.y + 40 - lambBounce - (walking ? Math.abs(Math.sin(t * 7.4 + 1)) * 9 : 0);
      bkSet(lamb, lx, ly, lerp(0.92, 0.76, walkK), Math.sin(t * 2.2) * 2);
      bkAnimalPose(lamb, t, taps.lamb!, walking ? 1 : 0);
      if (p < 0.3 && bkChance(0.05, dt)) {
        fx.spawn("star", lx + 30, ly - 150, 1);
      }

      bkSet(teacherCh.el, 1218, 700, 0.96, 0);
      bkPose(teacherCh, {
        legL: 10,
        legR: -10,
        armL: 20 + Math.sin(t * 2.1) * 6,
        armR: p > 0.66 ? 140 + Math.sin(t * 6) * 18 : 20 - Math.sin(t * 2.1) * 6,
        head: Math.sin(t * 1.7) * 2.5,
      });
      bkExpr(teacherCh, p > 0.82 ? "laugh" : "smile", t % 4.2 > 0.12 && t % 4.2 < 0.24);

      const outK = bkSeg(p, 0.74, 0.86);
      kidChs.forEach((ch, i) => {
        const homeX = 1318 + i * 56;
        const homeY = 706;
        const ringA = (i / 4) * Math.PI * 2 + 0.6;
        const ringX = 1060 + Math.cos(ringA) * 210;
        const ringY = 742 + Math.sin(ringA) * 44;
        const kx = lerp(homeX, ringX, outK);
        const ky = lerp(homeY, ringY, outK);
        const running = outK > 0 && outK < 1;
        const laugh = outK >= 1 ? Math.abs(Math.sin(t * 5.2 + i * 1.3)) * 13 : 0;
        const tapB = Math.abs(Math.sin(taps.children! * Math.PI)) * 30 * taps.children!;
        bkSet(ch.el, kx, ky - laugh - tapB - (running ? Math.abs(Math.sin(t * 7 + i)) * 9 : 0), 0.8, 0);
        if (running) {
          bkWalkPose(ch, t + i, 1);
        } else if (outK >= 1) {
          bkPose(ch, {
            legL: 12,
            legR: -12,
            armL: 138 + Math.sin(t * 5.2 + i) * 20,
            armR: 138 - Math.sin(t * 5.2 + i) * 20,
            head: Math.sin(t * 3.4 + i) * 5,
          });
        } else {
          bkPose(ch, {
            legL: 11,
            legR: -11,
            armL: 15 + Math.sin(t * 2 + i) * 6,
            armR: 15 - Math.sin(t * 2 + i) * 6,
            head: Math.sin(t * 1.8 + i) * 3,
          });
        }
        bkExpr(ch, outK >= 1 ? "laugh" : "smile", t % 3.8 + i > 0.12 && t % 3.8 + i < 0.24);
      });

      const ballAmt = bkSeg(p, 0.84, 0.92);
      ball.setAttribute(
        "transform",
        `translate(${(1060 + Math.sin(t * 1.7) * 150 * ballAmt).toFixed(0)} ${(700 - Math.abs(Math.sin(t * 3.4)) * 110 * ballAmt).toFixed(0)}) rotate(${(t * 90).toFixed(0)}) scale(${ballAmt.toFixed(2)})`,
      );
      ball.setAttribute("opacity", ballAmt.toFixed(2));
      if (p > 0.85 && bkChance(0.05, dt)) {
        fx.spawn("heart", 1060, 520, 1);
      }

      fx.step(dt);
      bkSyncHotspots(stage, [
        [mx - 130, my - 330, 260, 430],
        [lx - 150, ly - 210, 300, 240],
        [1080, 40, 500, 690],
        [820, 470, 480, 380],
      ]);
    },
  };
}

/* ---------- 9. Old MacDonald Had a Farm (seed 101, md, 90.96s) ---------- */
export function buildMacDonald({
  stage,
  reduced,
  playName,
  sequencedNameAnimal,
  onVisualTap,
}: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(101);
  const ORDER: readonly FarmAnimalKind[] = ["cow", "pig", "duck", "sheep", "horse"];
  const VERSES = [0.0583, 0.2302, 0.405, 0.576, 0.7579];
  const ANSWERS = [0.199, 0.3762, 0.5527, 0.7296, 0.9013];
  const SCALES: Record<string, number> = { cow: 1.02, pig: 0.92, duck: 0.8, sheep: 0.95, horse: 1.08 };
  const LINEUP: ReadonlyArray<readonly [number, number]> = [
    [300, 856],
    [560, 872],
    [790, 880],
    [1060, 872],
    [1246, 856],
  ];

  let sunRays = "";
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    sunRays += `<line x1="${(Math.cos(a) * 90).toFixed(1)}" y1="${(Math.sin(a) * 90).toFixed(1)}" x2="${(Math.cos(a) * 124).toFixed(1)}" y2="${(Math.sin(a) * 124).toFixed(1)}" stroke="#f7b731" stroke-width="13" stroke-linecap="round"/>`;
  }

  let pickets = "";
  for (let x = 520; x < 1660; x += 104) {
    pickets += `<path d="M${x} 660 v-150 q5 -20 24 -20 q19 0 24 20 v150Z" fill="#f4ead2"/>`;
  }

  const strawHat =
    `<ellipse cx="0" cy="-254" rx="84" ry="20" fill="#e8c96a"/>` +
    `<path d="M-46 -254 L-32 -308 H32 L46 -254Z" fill="#f2d98a"/>` +
    `<rect x="-42" y="-268" width="84" height="14" rx="5" fill="#c94f42"/>`;

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#mdSky)"/>` +
    `<g class="bk-sun" transform="translate(160 160)">` +
    `<circle r="225" fill="url(#mdGlow)"/>` +
    `<g class="bk-sunrays">${sunRays}</g>` +
    `<circle r="70" fill="#ffd93d"/><circle r="56" fill="#ffe08a"/>` +
    `<circle cx="-22" cy="-12" r="6.5" fill="#8a5a1e"/><circle cx="22" cy="-12" r="6.5" fill="#8a5a1e"/>` +
    `<path d="M-22 14 Q0 36 22 14" stroke="#8a5a1e" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    `<ellipse cx="-42" cy="8" rx="11" ry="7" fill="rgba(244,130,110,.6)"/>` +
    `<ellipse cx="42" cy="8" rx="11" ry="7" fill="rgba(244,130,110,.6)"/>` +
    `</g>` +
    bkWash(rr, 10, -40, 1600, 20, 300, ["#ffffff"], 22, 52, 0.22) +
    `<g class="bk-clouds" opacity=".92">${bkCloud(760, 105, 0.9)}${bkCloud(1300, 80, 0.75)}</g>` +
    `<path d="M-220 1060 L-220 660 Q500 580 1000 660 Q1450 730 1820 650 L1820 1060 Z" fill="#a9c62e" filter="url(#mdRough)"/>` +
    bkWash(rr, 26, 40, 1540, 620, 900, ["#cfe35a", "#9cc733", "#b7d63f"], 14, 34, 0.4) +
    `<g class="bk-silo">` +
    `<rect x="470" y="230" width="124" height="430" fill="#c9d1d9"/>` +
    `<rect x="488" y="230" width="26" height="430" fill="#dde5ec"/>` +
    `<path d="M470 380 h124 M470 470 h124 M470 560 h124" stroke="#9aa3ad" stroke-width="10"/>` +
    `<path d="M460 236 L532 210 L604 236Z" fill="#c94f42"/>` +
    `</g>` +
    `<g class="bk-barn">` +
    `<path d="M60 700 V380 L280 250 L500 380 V700Z" fill="#c94f42"/>` +
    `<rect x="60" y="380" width="44" height="320" fill="#b8432f"/>` +
    `<path d="M36 396 L280 236 L524 396 L478 432 L280 300 L82 432Z" fill="#7a4a3a"/>` +
    `<path d="M60 392 L280 248 L500 392" stroke="#96683a" stroke-width="13" stroke-linecap="round" fill="none"/>` +
    `<rect x="226" y="330" width="108" height="96" rx="8" fill="#fff3c4" stroke="#fff6ea" stroke-width="10"/>` +
    `<path d="M226 378 h108 M280 330 v96" stroke="#8a5a34" stroke-width="8"/>` +
    `<rect x="176" y="500" width="208" height="200" fill="#5d3226"/>` +
    `<g class="bk-barndoor-l"><rect x="176" y="500" width="104" height="200" fill="#a83a2a" stroke="#fff6ea" stroke-width="9"/><path d="M176 500 L280 700 M280 500 L176 700" stroke="#fff6ea" stroke-width="11"/></g>` +
    `<g class="bk-barndoor-r"><rect x="280" y="500" width="104" height="200" fill="#b8432f" stroke="#fff6ea" stroke-width="9"/><path d="M280 500 L384 700 M384 500 L280 700" stroke="#fff6ea" stroke-width="11"/></g>` +
    `<path d="M150 700 l30 -18 M390 700 l26 -16" stroke="#e8c96a" stroke-width="17" stroke-linecap="round"/>` +
    `</g>` +
    `<g filter="url(#mdSoft)">` +
    pickets +
    `<rect x="500" y="548" width="1180" height="24" fill="#e3d3ae"/>` +
    `<rect x="500" y="612" width="1180" height="24" fill="#e3d3ae"/>` +
    `</g>` +
    bkGrass(rr, 170, 0, 1600, 680, 940) +
    `<ellipse cx="860" cy="862" rx="620" ry="48" fill="#e3c493" opacity=".7"/>` +
    `<g class="bk-tractor">` +
    `<ellipse cx="0" cy="70" rx="160" ry="20" fill="rgba(50,60,30,.28)"/>` +
    `<path d="M-120 -60 h220 v78 h-220Z" fill="#57b84b"/>` +
    `<rect x="-120" y="-12" width="220" height="24" fill="#44963a"/>` +
    `<rect x="-118" y="-140" width="112" height="86" rx="14" fill="#44963a"/>` +
    `<rect x="-102" y="-124" width="80" height="58" rx="8" fill="#bfe9f7"/>` +
    `<rect x="56" y="-138" width="20" height="78" rx="6" fill="#37423c"/>` +
    `<circle cx="66" cy="-160" r="17" fill="#e8e2d4" opacity=".8"/>` +
    `<path d="M-164 4 h44" stroke="#37423c" stroke-width="14" stroke-linecap="round"/>` +
    `<g class="bk-twheel-a" transform="translate(-86 0)"><circle r="72" fill="#2e3440"/><circle r="34" fill="#f7b731"/><circle r="14" fill="#37423c"/></g>` +
    `<g class="bk-twheel-b" transform="translate(96 26)"><circle r="46" fill="#2e3440"/><circle r="20" fill="#f7b731"/><circle r="9" fill="#37423c"/></g>` +
    `</g>` +
    `<g filter="url(#mdSoft)">` +
    `<g class="bk-animals-layer">${ORDER.map((k) => bkAnimal(k, `bk-md-${k}`)).join("")}</g>` +
    bkKid({
      cls: "bk-farmer",
      skin: "#f2b98a",
      skinD: "#e5a878",
      hairStyle: "cap",
      hair: "#e8e2d4",
      hairD: "#c9c2b2",
      mustache: "#e8e2d4",
      hat: strawHat,
      shirt: "#c94f42",
      shirtD: "#a83a2a",
      check: "#7e2a2a",
      overall: "#2c5a9e",
      pants: "#2c5a9e",
      pantsD: "#234a82",
      legCol: "#2c5a9e",
      legColD: "#234a82",
      shoes: "#5d4632",
      shoesD: "#4a3826",
    }) +
    `</g>` +
    `<g class="bk-fx"></g>` +
    bkFlower(150, 915, 1.05, "#e91e8c") +
    bkLeaf(1624, 1020, 1.2, 16, "#3e8a2e", "#2c6b20");

  const wrap = bkScene(stage, "md", "Old MacDonald Had a Farm", ["#a8d4ea", "#d9edf2", "#fdf3d8"], inner);
  const sun = wrap.querySelector(".bk-sun")!;
  const sunRaysEl = wrap.querySelector(".bk-sunrays")!;
  const clouds = Array.from(wrap.querySelectorAll(".bk-cloud"));
  const doorL = wrap.querySelector(".bk-barndoor-l")!;
  const doorR = wrap.querySelector(".bk-barndoor-r")!;
  const tractor = wrap.querySelector(".bk-tractor")!;
  const tWheelA = wrap.querySelector(".bk-twheel-a")!;
  const tWheelB = wrap.querySelector(".bk-twheel-b")!;
  const animalEls = ORDER.map((k) => wrap.querySelector(`.bk-md-${k}`)!);
  const farmerCh = bkRig(wrap.querySelector(".bk-farmer")!);
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);

  const taps: Record<string, number> = {
    macdonald: 0,
    tractor: 0,
    sun: 0,
    cow: 0,
    pig: 0,
    duck: 0,
    sheep: 0,
    horse: 0,
  };
  let doorManual = 0;
  let doorAmt = 0;
  let lastFeatured = -1;

  return {
    scene: null,
    hotspots: [
      { name: "macdonald", label: "Old MacDonald", x: 30, y: 36, w: 15, h: 42 },
      { name: "barn", label: "Barn", x: 4, y: 24, w: 28, h: 54 },
      { name: "tractor", label: "Tractor", x: 76, y: 48, w: 22, h: 34 },
      { name: "sun", label: "Sun", x: 2, y: 2, w: 18, h: 26 },
      { name: "cow", label: "Cow", x: 11, y: 64, w: 15, h: 28 },
      { name: "pig", label: "Pig", x: 28, y: 66, w: 14, h: 26 },
      { name: "duck", label: "Duck", x: 44, y: 68, w: 13, h: 24 },
      { name: "sheep", label: "Sheep", x: 58, y: 64, w: 14, h: 27 },
      { name: "horse", label: "Horse", x: 72, y: 60, w: 16, h: 30 },
    ],
    tap(name) {
      if (taps[name] !== undefined) taps[name] = 1;
      if ((ORDER as readonly string[]).includes(name)) {
        sequencedNameAnimal(name as "cow" | "pig" | "duck" | "sheep" | "horse", name);
      } else if (name === "macdonald") {
        playName("macdonald");
      } else if (name === "barn") {
        doorManual = doorManual > 0 ? 0 : 1;
        onVisualTap?.("macdonald", name);
      } else if (name === "tractor") {
        fx.spawn("star", 1400, 640, 6);
        onVisualTap?.("macdonald", name);
      } else if (name === "sun") {
        fx.spawn("star", 160, 160, 8);
        onVisualTap?.("macdonald", name);
      }
    },
    update(t, dt, p, playing) {
      Object.keys(taps).forEach((k) => {
        taps[k] = Math.max(0, taps[k]! - dt * 1.1);
      });

      clouds.forEach((c, i) => {
        let x = [760, 1300][i]! + ((t * (8 + i * 3)) % 1900) - 200;
        if (x > 1750) x -= 1900;
        c.setAttribute("transform", `translate(${x.toFixed(0)} ${[105, 80][i]}) scale(${[0.9, 0.75][i]})`);
      });

      sun.setAttribute(
        "transform",
        `translate(160 160) scale(${(1 + taps.sun! * 0.2 + Math.sin(t * 2) * 0.015).toFixed(3)})`,
      );
      sunRaysEl.setAttribute(
        "transform",
        `rotate(${((t * (reduced ? 3 : 11) * (1 + taps.sun! * 3)) % 360).toFixed(1)})`,
      );

      let featured = -1;
      let answering = false;
      let verseK = 0;
      if (playing) {
        for (let vi = 0; vi < 5; vi += 1) {
          const vEnd = vi < 4 ? VERSES[vi + 1]! : 0.935;
          if (p >= VERSES[vi]! && p < vEnd) {
            featured = vi;
            verseK = (p - VERSES[vi]!) / (vEnd - VERSES[vi]!);
            answering = p >= ANSWERS[vi]!;
          }
        }
      }
      const intro = playing && p < VERSES[0]!;
      const outro = playing && p >= 0.935;

      const doorTarget = featured >= 0 && verseK < 0.3 ? 1 : doorManual;
      doorAmt = damp(doorAmt, doorTarget, 4.5, dt);
      doorL.setAttribute("transform", `translate(${(-doorAmt * 92).toFixed(1)} 0)`);
      doorR.setAttribute("transform", `translate(${(doorAmt * 92).toFixed(1)} 0)`);

      if (featured >= 0 && featured !== lastFeatured) {
        lastFeatured = featured;
        const featEl = animalEls[featured]!;
        featEl.parentNode?.appendChild(featEl);
      }

      const spots: Array<[number, number, number, number]> = [
        [540, 430, 240, 420],
        [60, 230, 460, 490],
        [1210, 500, 400, 320],
        [20, 10, 290, 270],
      ];

      animalEls.forEach((el, i) => {
        const kind = ORDER[i]!;
        const tapBounce = Math.abs(Math.sin(taps[kind]! * Math.PI * 2)) * 40 * taps[kind]!;
        let x: number;
        let y: number;
        let excited = 0;
        let visible = true;
        let scale = SCALES[kind]!;

        if (!playing || outro) {
          x = LINEUP[i]![0];
          y = LINEUP[i]![1];
          excited = outro ? 1 : 0;
        } else if (intro) {
          visible = false;
          x = 280;
          y = 712;
        } else if (i === featured) {
          const walkIn = ease(clamp(verseK / 0.22, 0, 1));
          x = lerp(300, 902, walkIn);
          y = lerp(712, 852, ease(clamp(walkIn * 1.7, 0, 1)));
          scale = SCALES[kind]! * 1.16;
          excited = answering ? 1 : 0.35;
          if (answering && bkChance(0.08, dt)) {
            fx.spawn("note", x + 90, y - 240, 1);
          }
        } else {
          x = LINEUP[i]![0];
          y = LINEUP[i]![1];
          excited = 0.25;
        }

        const dance =
          outro || excited > 0.6
            ? Math.abs(Math.sin(t * 5.4 + i * 1.3)) * 20 * excited
            : Math.sin(t * 2 + i) * 3;
        el.setAttribute("opacity", visible ? "1" : "0");
        bkSet(el, x, y - dance - tapBounce, scale, Math.sin(t * 2.2 + i) * 1.6);
        bkAnimalPose(el, t + i, excited, 0);
        spots.push([x - 150, y - 260, 300, 280]);
      });

      const farmerBounce = Math.abs(Math.sin(taps.macdonald! * Math.PI)) * 38 * taps.macdonald!;
      bkSet(
        farmerCh.el,
        660,
        806 - farmerBounce - (playing ? Math.abs(Math.sin(t * 4.4)) * 8 : 0),
        1.02,
        0,
      );
      if (taps.macdonald! > 0.15 || outro) {
        bkPose(farmerCh, {
          legL: 7,
          legR: -7,
          armL: 146 + Math.sin(t * 7) * 18,
          armR: 146 - Math.sin(t * 7) * 18,
          head: -5,
        });
        bkExpr(farmerCh, "laugh", false);
      } else if (featured >= 0) {
        bkPose(farmerCh, {
          legL: 7,
          legR: -7,
          armL: 24 + Math.sin(t * 4.4) * 14,
          armR: 104 + Math.sin(t * 2.2) * 10,
          head: 5,
        });
        bkExpr(farmerCh, answering ? "laugh" : "smile", t % 3.9 > 0.12 && t % 3.9 < 0.24);
      } else {
        bkPose(farmerCh, {
          legL: 7,
          legR: -7,
          armL: 18 + Math.sin(t * 2) * 7,
          armR: 18 - Math.sin(t * 2) * 7,
          head: Math.sin(t * 1.6) * 2.5,
        });
        bkExpr(farmerCh, "smile", t % 3.9 > 0.12 && t % 3.9 < 0.24);
      }

      const tracBounce = Math.abs(Math.sin(taps.tractor! * Math.PI * 2)) * 30 * taps.tractor!;
      const shudderAmp = playing ? 1 : 0.3;
      bkSet(
        tractor,
        1408,
        742 - tracBounce + Math.sin(t * 9) * 2 * shudderAmp,
        0.92,
        Math.sin(t * 9) * 1.2 * shudderAmp,
      );
      tWheelA.setAttribute("transform", `translate(-86 0) rotate(${((t * 40) % 360).toFixed(1)})`);
      tWheelB.setAttribute("transform", `translate(96 26) rotate(${((t * 64) % 360).toFixed(1)})`);

      if (outro && bkChance(0.06, dt)) {
        fx.spawn("heart", 800, 470, 1);
      }
      fx.step(dt);
      bkSyncHotspots(stage, spots);
    },
  };
}

/* ---------- 10. Johnny Johnny Yes Papa (seed 111, jo, 36.10s) ---------- */
export function buildJohnny({ stage, sequencedName }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(111);
  const jars: ReadonlyArray<readonly [number, number, string, string]> = [
    [1106, 224, "#f2a7bb", "#d6336c"],
    [1198, 224, "#bfe9f7", "#3e7cb1"],
    [1290, 224, "#f7d154", "#e8873a"],
    [1382, 224, "#b8e0b0", "#57b84b"],
    [1128, 376, "#e8d4f2", "#9b59b6"],
    [1224, 376, "#ffd9c2", "#e4573d"],
  ];
  const jarMarkup = jars
    .map(
      ([x, y, body, lid]) =>
        `<rect x="${x}" y="${y}" width="66" height="76" rx="14" fill="${body}"/>` +
        `<rect x="${x - 4}" y="${y - 10}" width="74" height="18" rx="7" fill="${lid}"/>`,
    )
    .join("");

  const flagCols = ["#e4573d", "#f6b93b", "#57b84b", "#3e7cb1", "#e5638c", "#9b59b6"];
  let bunting = "";
  for (let i = 0; i < 11; i += 1) {
    const x = 180 + i * 124;
    const y = 118 + Math.sin((i / 10) * Math.PI) * 54;
    bunting += `<polygon class="bk-bunt" points="${x},${y.toFixed(1)} ${x + 56},${y.toFixed(1)} ${x + 28},${(y + 62).toFixed(1)}" fill="${flagCols[i % flagCols.length]}"/>`;
  }

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#joSky)"/>` +
    bkWash(rr, 24, -40, 1620, 0, 640, ["#fbeed6", "#f2d8b8", "#f7e3c2"], 18, 44, 0.45) +
    `<rect x="-220" y="720" width="2040" height="340" fill="#c99a68"/>` +
    `<path d="M-220 720 H1820" stroke="#96683a" stroke-width="16"/>` +
    bkWash(rr, 16, -40, 1620, 740, 930, ["#d9ab78", "#b98a5e"], 16, 36, 0.45) +
    `<g class="bk-window">` +
    `<rect x="120" y="170" width="330" height="360" rx="20" fill="#bfe9f7" stroke="#8a5a34" stroke-width="22"/>` +
    `<circle cx="390" cy="240" r="42" fill="#ffd93d"/>` +
    `<path d="M132 490 Q240 420 438 490 V518 H132Z" fill="#7fae2e"/>` +
    `<path d="M120 350 H450 M285 170 V530" stroke="#8a5a34" stroke-width="13"/>` +
    `<path d="M100 170 Q150 320 120 530 H86 V170Z" fill="#e5638c"/>` +
    `<path d="M470 170 Q420 320 450 530 H484 V170Z" fill="#e5638c"/>` +
    `<path d="M76 164 H494" stroke="#7a4a2b" stroke-width="15" stroke-linecap="round"/>` +
    `</g>` +
    `<g class="bk-shelf">` +
    `<rect x="1080" y="300" width="400" height="22" rx="8" fill="#8a5a34"/>` +
    `<rect x="1080" y="452" width="400" height="22" rx="8" fill="#8a5a34"/>` +
    jarMarkup +
    `<g class="bk-pan"><path d="M1360 330 V394" stroke="#5d666f" stroke-width="13" stroke-linecap="round"/><circle cx="1360" cy="424" r="42" fill="#8fa3b8"/><circle cx="1360" cy="424" r="30" fill="#b6bec7"/></g>` +
    `<g class="bk-pan"><path d="M1456 330 V390" stroke="#5d666f" stroke-width="13" stroke-linecap="round"/><circle cx="1456" cy="416" r="36" fill="#c98a5a"/><circle cx="1456" cy="416" r="24" fill="#e0aa78"/></g>` +
    `</g>` +
    `<g class="bk-clock">` +
    `<circle cx="800" cy="238" r="86" fill="#fff6ea" stroke="#8a5a34" stroke-width="16"/>` +
    `<path d="M800 238 V182 M800 238 L842 258" stroke="#37423c" stroke-width="11" stroke-linecap="round"/>` +
    `<path class="bk-clockmin" d="M800 238 V170" stroke="#c94f42" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="800" cy="238" r="8" fill="#37423c"/>` +
    `</g>` +
    `<path d="M150 104 Q800 196 1450 104" stroke="#8a5a34" stroke-width="7" fill="none"/>` +
    bunting +
    `<g class="bk-table">` +
    `<ellipse cx="800" cy="866" rx="430" ry="34" fill="rgba(70,40,20,.25)"/>` +
    `<path d="M510 680 V856 M1090 680 V856" stroke="#7a4a2b" stroke-width="34" stroke-linecap="round"/>` +
    `<path d="M470 640 h660 l-34 44 h-592Z" fill="#96683a"/>` +
    `<rect x="470" y="640" width="660" height="16" fill="#b98a5e"/>` +
    `<path d="M620 640 h360 l-18 112 h-324Z" fill="#fbf7ec"/>` +
    `<path d="M628 712 h344" stroke="#e5638c" stroke-width="18"/>` +
    `<g class="bk-jar">` +
    `<rect x="716" y="512" width="168" height="140" rx="26" fill="#eaf6fc" opacity=".92" stroke="#bde0f5" stroke-width="9"/>` +
    `<path d="M726 576 Q764 562 800 576 T874 576 V632 Q874 644 860 644 H740 Q726 644 726 632Z" fill="#fff"/>` +
    `<path d="M726 576 Q764 562 800 576 T874 576" stroke="#f2f8fc" stroke-width="6" fill="none"/>` +
    `<circle cx="754" cy="614" r="5" fill="#f2a7bb"/><circle cx="804" cy="602" r="5" fill="#f7b731"/><circle cx="842" cy="622" r="5" fill="#7fb8d9"/>` +
    `<g class="bk-jarlid"><rect x="706" y="484" width="188" height="34" rx="16" fill="#e4573d"/><circle cx="800" cy="478" r="17" fill="#c7432a"/></g>` +
    `</g>` +
    `<g class="bk-cubes" fill="#fff" stroke="#d8e6f0" stroke-width="3">` +
    `<rect x="640" y="612" width="38" height="38" rx="6" transform="rotate(-12 659 631)"/>` +
    `<rect x="920" y="616" width="34" height="34" rx="6" transform="rotate(14 937 633)"/>` +
    `<rect x="676" y="626" width="30" height="30" rx="5" transform="rotate(20 691 641)"/>` +
    `</g></g>` +
    `<g filter="url(#joSoft)">` +
    `<g class="bk-spoon">` +
    `<path d="M0 0 L64 -58" stroke="#b6bec7" stroke-width="13" stroke-linecap="round"/>` +
    `<ellipse cx="82" cy="-72" rx="30" ry="21" transform="rotate(-42 82 -72)" fill="#dde5ec"/>` +
    `<ellipse cx="82" cy="-76" rx="21" ry="13" transform="rotate(-42 82 -76)" fill="#ffffff"/>` +
    `</g>` +
    bkKid({
      cls: "bk-johnny",
      skin: "#d99a68",
      skinD: "#c68642",
      hairStyle: "spiky",
      hair: "#2a1c12",
      hairD: "#4a3220",
      shirt: "#f6b93b",
      shirtD: "#d98a1f",
      pants: "#2c5a9e",
      pantsD: "#234a82",
      legCol: "#2c5a9e",
      legColD: "#234a82",
      shoes: "#d92b20",
    }) +
    bkKid({
      cls: "bk-papa",
      skin: "#c68642",
      skinD: "#a86a34",
      hairStyle: "cap",
      hair: "#241812",
      hairD: "#3a2a20",
      mustache: "#241812",
      shirt: "#4e7a5a",
      shirtD: "#3e6349",
      buttons: true,
      pants: "#5d4c3e",
      pantsD: "#4a3c30",
      legCol: "#5d4c3e",
      legColD: "#4a3c30",
      shoes: "#37423c",
    }) +
    `</g>` +
    `<g class="bk-fx"></g>`;

  const wrap = bkScene(stage, "jo", "Johnny Johnny Yes Papa", ["#f7e3c2", "#f2d8b8", "#eecfa8"], inner);
  const clockMin = wrap.querySelector(".bk-clockmin")!;
  const buntEls = Array.from(wrap.querySelectorAll(".bk-bunt"));
  const panEls = Array.from(wrap.querySelectorAll(".bk-pan"));
  const jar = wrap.querySelector(".bk-jar")!;
  const jarLid = wrap.querySelector(".bk-jarlid")!;
  const spoon = wrap.querySelector(".bk-spoon")!;
  const johnnyCh = bkRig(wrap.querySelector(".bk-johnny")!);
  const papaCh = bkRig(wrap.querySelector(".bk-papa")!);
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);
  const taps: Record<string, number> = { johnny: 0, papa: 0, sugar: 0, yum: 0 };

  const SONG_DUR = 36.1;
  const INTRO = 1.2;
  const SLOT = 1.95;

  return {
    scene: null,
    hotspots: [
      { name: "johnny", label: "Johnny", x: 16, y: 30, w: 19, h: 52 },
      { name: "sugar", label: "Sugar jar", x: 42, y: 48, w: 16, h: 28 },
      { name: "papa", label: "Papa", x: 66, y: 22, w: 21, h: 60 },
      { name: "yum", label: "Spoon of sugar", x: 36, y: 34, w: 14, h: 22 },
    ],
    tap(name) {
      if (taps[name] !== undefined) taps[name] = 1;
      if (name === "johnny" || name === "papa" || name === "sugar" || name === "yum") {
        sequencedName(name);
      }
    },
    update(t, dt, p, playing) {
      Object.keys(taps).forEach((k) => {
        taps[k] = Math.max(0, taps[k]! - dt * 0.9);
      });

      clockMin.setAttribute("transform", `rotate(${((t * 24) % 360).toFixed(1)} 800 238)`);
      buntEls.forEach((b, i) => {
        b.setAttribute("transform", `rotate(${(Math.sin(t * 1.6 + i * 0.7) * 4).toFixed(1)} ${208 + i * 124} 120)`);
      });
      panEls.forEach((pan, i) => {
        pan.setAttribute("transform", `rotate(${(Math.sin(t * 1.3 + i * 1.9) * 3).toFixed(1)} ${i === 0 ? 1360 : 1456} 330)`);
      });

      const sec = playing ? p * SONG_DUR : -1;
      const line = playing ? Math.floor((sec - INTRO) / SLOT) : -1;
      const linePhase = playing ? clamp(((sec - INTRO) - line * SLOT) / SLOT, 0, 1) : 0;
      const inVerse = playing && line >= 0 && line < 16;
      const beat = inVerse ? line % 8 : -1;
      const closing = playing && sec >= INTRO + 16 * SLOT;
      const laugh = beat === 7 || closing ? 1 : 0;

      const jBounce =
        (laugh ? Math.abs(Math.sin(t * 6)) * 20 : 0) +
        Math.abs(Math.sin(taps.johnny! * Math.PI)) * 36 * taps.johnny!;
      bkSet(johnnyCh.el, 470, 800 - jBounce, 0.98, 0);
      let jHead = 0;
      let jArmL = 18;
      let jArmR = 64;
      let jBend = 0;
      let jExpr: "smile" | "o" | "laugh" = "smile";
      if (beat === 1) {
        jHead = Math.sin(linePhase * Math.PI * 4) * 13;
        jArmL = 140 + Math.sin(t * 8) * 16;
      } else if (beat === 3 || beat === 5) {
        jHead = Math.sin(t * 10.5) * 15;
        jArmL = 124;
        jArmR = 124;
        jExpr = "o";
      } else if (beat === 2 || beat === 4) {
        jHead = Math.sin(t * 6) * 8;
        jArmR = -38;
      } else if (beat === 6) {
        jHead = -9;
        jExpr = "o";
      } else if (laugh) {
        jExpr = "laugh";
        jArmL = 140;
        jArmR = 140;
        jBend = -6;
      } else if (beat === 0) {
        jHead = 7;
        jArmR = -38;
      }
      if (taps.johnny! > 0.15) {
        jArmL = 146 + Math.sin(t * 9) * 20;
        jExpr = "laugh";
      }
      bkPose(johnnyCh, { legL: 12, legR: -12, armL: jArmL, armR: jArmR, bend: jBend, head: jHead });
      bkExpr(johnnyCh, jExpr, t % 3.8 > 0.12 && t % 3.8 < 0.24 && !laugh);

      let spoonPos: readonly [number, number];
      if (beat === 6) spoonPos = [566, 540];
      else if (laugh) spoonPos = [606, 372 - Math.abs(Math.sin(t * 6)) * 36];
      else if (beat === 2 || beat === 3 || beat === 4 || beat === 5 || beat === 0) spoonPos = [368, 676];
      else spoonPos = [584, 596];
      if (taps.yum! > 0.1) spoonPos = [566, 500 - Math.abs(Math.sin(taps.yum! * Math.PI)) * 60];
      spoon.setAttribute(
        "transform",
        `translate(${spoonPos[0]} ${spoonPos[1].toFixed(1)}) rotate(${(laugh ? Math.sin(t * 7) * 26 : Math.sin(t * 2.4) * 7).toFixed(1)})`,
      );
      if (beat === 6 && bkChance(0.12, dt)) fx.spawn("star", 800, 520, 1);

      const papaX = closing ? lerp(1130, 1010, ease(clamp((sec - (INTRO + 16 * SLOT)) / 1.6, 0, 1))) : 1130;
      const papaLine = beat === 0 || beat === 2 || beat === 4 || beat === 6;
      const pBounce =
        (laugh ? Math.abs(Math.sin(t * 6 + 1)) * 18 : 0) +
        Math.abs(Math.sin(taps.papa! * Math.PI)) * 34 * taps.papa!;
      bkSet(papaCh.el, papaX, 812 - pBounce, 1.14, 0);
      let pArmL = 18;
      let pArmR = 18;
      let pBend = 0;
      let pHead = Math.sin(t * 1.6) * 3;
      let pExpr: "smile" | "o" | "laugh" = "smile";
      if (papaLine) {
        pArmL = 96 + Math.sin(t * 3.2) * 10;
        pBend = 7;
        pHead = 6;
        pExpr = beat === 6 ? "o" : "smile";
      } else if (laugh) {
        pArmL = 138;
        pArmR = 138;
        pBend = -6;
        pExpr = "laugh";
      } else if (beat === 1 || beat === 3 || beat === 5) {
        pArmL = 44;
        pArmR = 44;
      }
      if (taps.papa! > 0.15) {
        pArmR = 148 + Math.sin(t * 9) * 20;
        pExpr = "laugh";
      }
      bkPose(papaCh, { legL: 12, legR: -12, armL: pArmL, armR: pArmR, bend: pBend, head: pHead });
      bkExpr(papaCh, pExpr, t % 4.1 > 0.1 && t % 4.1 < 0.22 && !laugh);

      const lidPop = beat === 6 || beat === 7 || taps.sugar! > 0.1 ? 1 : 0;
      jarLid.setAttribute(
        "transform",
        `translate(${lidPop ? -64 : 0} ${((lidPop ? -44 : 0) - Math.abs(Math.sin(taps.sugar! * Math.PI)) * 30 * taps.sugar!).toFixed(1)}) rotate(${lidPop ? -24 : 0})`,
      );
      jar.setAttribute(
        "transform",
        `translate(0 ${(Math.abs(Math.sin(taps.sugar! * Math.PI)) * 16 * taps.sugar!).toFixed(1)})`,
      );

      if (laugh && bkChance(0.07, dt)) fx.spawn("heart", 800, 400, 1);
      fx.step(dt);
      bkSyncHotspots(stage, [
        [330, 420, 290, 450],
        [660, 460, 280, 220],
        [990, 300, 300, 540],
        [560, 380, 220, 200],
      ]);
    },
  };
}

/* ---------- 11. Rain, Rain, Go Away (seed 121, rn, 17.75s) ---------- */
export function buildRain({ stage, playName }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(121);
  let eaveScallops = "";
  for (let i = 0; i < 19; i += 1) {
    const x = 520 + i * 62;
    const y = 268 - i * 5.2;
    eaveScallops += ` Q${(x + 30).toFixed(0)} ${(y - 44).toFixed(0)} ${(x + 62).toFixed(0)} ${(y - 6).toFixed(0)}`;
  }

  let balusters = "";
  for (let x = 60; x < 1560; x += 86) {
    balusters += `<rect x="${x}" y="560" width="26" height="300" rx="12" fill="#e91e8c"/>`;
  }

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#rnSky)"/>` +
    `<g class="bk-sun" transform="translate(1360 170)" opacity="0">` +
    `<circle r="250" fill="url(#rnGlow)"/>` +
    `<circle r="72" fill="#ffd93d"/><circle r="58" fill="#ffe08a"/>` +
    `<circle cx="-22" cy="-12" r="7" fill="#8a5a1e"/><circle cx="22" cy="-12" r="7" fill="#8a5a1e"/>` +
    `<path d="M-24 14 Q0 38 24 14" stroke="#8a5a1e" stroke-width="7" stroke-linecap="round" fill="none"/>` +
    `</g>` +
    `<g class="bk-rainbow" opacity="0" fill="none" stroke-width="30" stroke-linecap="round">` +
    `<path d="M180 780 A700 700 0 0 1 1580 780" stroke="#e4573d"/>` +
    `<path d="M228 780 A652 652 0 0 1 1532 780" stroke="#f7b731"/>` +
    `<path d="M276 780 A604 604 0 0 1 1484 780" stroke="#57b84b"/>` +
    `<path d="M324 780 A556 556 0 0 1 1436 780" stroke="#3e7cb1"/>` +
    `</g>` +
    `<g class="bk-greywash">${bkWash(rr, 18, -40, 1620, 0, 420, ["#8fa3b8", "#aebfd0", "#7d93ab"], 24, 58, 0.4)}</g>` +
    `<g class="bk-clouds" opacity=".95">${bkCloud(420, 120, 1.35, "#8fa3b8")}${bkCloud(1050, 90, 1.15, "#7d93ab")}${bkCloud(760, 160, 1, "#9db2c6")}</g>` +
    `<g filter="url(#rnSoft)">${bkStoneWall(rr, 560, 120, 1100, 760, ["#c9a877", "#b98f5e", "#d9bc8e", "#a87c4c", "#8f6a3e"], 128, 104)}</g>` +
    `<path d="M1150 880 V330 q0 -40 44 -40 h210 q44 0 44 40 v550Z" fill="#26324a" stroke="#3e7cb1" stroke-width="20"/>` +
    `<circle cx="1396" cy="600" r="13" fill="#f7b731"/>` +
    `<g class="bk-roof">` +
    `<path d="M520 150 L1680 60 L1680 170 L520 268Z" fill="#c22e3a"/>` +
    `<path d="M520 268${eaveScallops}" stroke="#8f1d28" stroke-width="15" stroke-linecap="round" fill="none"/>` +
    `<path d="M540 196 L1670 104" stroke="#e4573d" stroke-width="13" stroke-linecap="round"/>` +
    `</g>` +
    `<g class="bk-banana">` +
    bkLeaf(240, 880, 1.7, -24, "#57ad3e", "#3c852c") +
    bkLeaf(90, 900, 1.45, 8, "#4da338", "#357a26") +
    bkLeaf(420, 920, 1.3, -40, "#6db84e", "#478f33") +
    bkLeaf(560, 940, 1.05, -58, "#57ad3e", "#3c852c") +
    `</g>` +
    `<rect x="-220" y="856" width="2040" height="204" fill="#f2c41c"/>` +
    `<path d="M-220 856 H1820" stroke="#d9a80e" stroke-width="14"/>` +
    `<ellipse class="bk-puddle" cx="880" cy="920" rx="330" ry="40" fill="#7fd4f7" opacity=".5"/>` +
    `<g class="bk-ripples" fill="none" stroke="#b3e5fc" stroke-width="6">` +
    `<ellipse cx="880" cy="920" rx="60" ry="11"/><ellipse cx="880" cy="920" rx="60" ry="11"/>` +
    `<ellipse cx="880" cy="920" rx="60" ry="11"/><ellipse cx="880" cy="920" rx="60" ry="11"/>` +
    `</g>` +
    `<g filter="url(#rnSoft)">` +
    bkKid({
      cls: "bk-rn-johnny",
      skin: "#f2c29b",
      skinD: "#e5a878",
      hairStyle: "cap",
      hair: "#2a1c12",
      hairD: "#4a3220",
      shirt: "#f2c41c",
      shirtD: "#d9a80e",
      pants: "#2c3a8e",
      pantsD: "#22306e",
      shoes: "#d92b20",
      shoesD: "#c22418",
    }) +
    `<g class="bk-cat">` +
    `<ellipse cx="0" cy="54" rx="88" ry="14" fill="rgba(90,40,60,.3)"/>` +
    `<g class="bk-cattail"><path d="M62 18 Q128 -22 110 -86" stroke="#e8873a" stroke-width="24" stroke-linecap="round" fill="none"/><path d="M88 -8 l14 6 M108 -38 l12 4 M112 -64 l10 2" stroke="#c96a1e" stroke-width="7" stroke-linecap="round"/></g>` +
    `<path d="M-42 18 v36 M-8 20 v34" stroke="#f49b42" stroke-width="23" stroke-linecap="round"/>` +
    `<ellipse cx="-42" cy="56" rx="16" ry="9" fill="#fbf7ec"/><ellipse cx="-8" cy="56" rx="16" ry="9" fill="#fbf7ec"/>` +
    `<ellipse cx="0" cy="0" rx="84" ry="54" fill="#f49b42"/>` +
    `<path d="M-24 -42 q8 30 0 64 M10 -46 q8 34 0 70 M42 -36 q6 26 0 56" stroke="#d97c26" stroke-width="10" stroke-linecap="round" fill="none"/>` +
    `<g class="bk-cathead">` +
    `<path d="M-120 -68 l-14 -44 l34 18Z M-56 -68 l14 -44 l-34 18Z" fill="#e8873a"/>` +
    `<path d="M-114 -72 l-8 -24 l20 12Z M-62 -72 l8 -24 l-20 12Z" fill="#f8bbd0"/>` +
    `<circle cx="-84" cy="-38" r="50" fill="#f49b42"/>` +
    `<path d="M-98 -82 v16 M-84 -86 v18 M-70 -82 v16" stroke="#d97c26" stroke-width="6" stroke-linecap="round"/>` +
    `<ellipse cx="-84" cy="-22" rx="22" ry="15" fill="#fbe3c8"/>` +
    `<circle cx="-102" cy="-42" r="7" fill="#2b1c12"/><circle cx="-66" cy="-42" r="7" fill="#2b1c12"/>` +
    `<polygon points="-84,-28 -91,-20 -77,-20" fill="#e5638c"/>` +
    `<path d="M-92 -14 q8 8 16 0" stroke="#a85b43" stroke-width="4" stroke-linecap="round" fill="none"/>` +
    `<path d="M-112 -24 l-32 -6 M-112 -16 l-32 6 M-56 -24 l32 -6 M-56 -16 l32 6" stroke="#fff6ea" stroke-width="4.5" stroke-linecap="round"/>` +
    `</g></g>` +
    `<g class="bk-ball"><circle r="40" fill="#e4573d"/><path d="M-32 -12 Q0 12 32 -12 M-22 24 Q0 -6 22 24" stroke="#fffaf0" stroke-width="10" fill="none"/></g>` +
    `</g>` +
    `<g filter="url(#rnSoft)">` +
    balusters +
    `<rect x="20" y="536" width="1560" height="40" rx="20" fill="#f06292"/>` +
    `<rect x="34" y="542" width="1532" height="15" rx="7" fill="#f8bbd0"/>` +
    `<rect x="20" y="806" width="1560" height="30" rx="15" fill="#d81b74"/>` +
    `</g>` +
    `<g class="bk-rainlayer" opacity=".85">${bkRainLines(rr, 150)}</g>` +
    `<g class="bk-fx"></g>`;

  const wrap = bkScene(stage, "rn", "Rain, Rain, Go Away", ["#9db2c6", "#c3d2de", "#e8e4d2"], inner);
  const sun = wrap.querySelector(".bk-sun")!;
  const rainbow = wrap.querySelector(".bk-rainbow")!;
  const grey = wrap.querySelector(".bk-greywash")!;
  const clouds = Array.from(wrap.querySelectorAll(".bk-cloud"));
  const rippleEls = Array.from(wrap.querySelectorAll(".bk-ripples ellipse"));
  const rainLayer = wrap.querySelector(".bk-rainlayer")!;
  const rainLines = wrap.querySelector(".bk-rainlines")!;
  const johnnyCh = bkRig(wrap.querySelector(".bk-rn-johnny")!);
  const cat = wrap.querySelector(".bk-cat")!;
  const catHead = wrap.querySelector(".bk-cathead")!;
  const catTail = wrap.querySelector(".bk-cattail")!;
  const ball = wrap.querySelector(".bk-ball")!;
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);
  const taps: Record<string, number> = { johnny: 0, cat: 0, rain: 0 };

  return {
    scene: null,
    hotspots: [
      { name: "johnny", label: "Little Johnny", x: 38, y: 26, w: 20, h: 56 },
      { name: "cat", label: "Cat", x: 62, y: 44, w: 20, h: 32 },
      { name: "rain", label: "Rain", x: 8, y: 4, w: 34, h: 30 },
    ],
    tap(name) {
      taps[name] = 1;
      if (name === "johnny") {
        playName("johnny");
        fx.spawn("heart", 800, 380, 5);
      } else if (name === "cat") {
        playName("cat");
        fx.spawn("heart", 1120, 500, 5);
      } else if (name === "rain") {
        playName("rain");
        fx.spawn("drop", 700, 240, 12);
      }
    },
    update(t, dt, p, playing) {
      Object.keys(taps).forEach((k) => {
        taps[k] = Math.max(0, taps[k]! - dt * 1.1);
      });

      const line = playing ? clamp(Math.floor((p - 0.141) / 0.149), -1, 5) : -1;
      const sunAmt = bkSeg(p, 0.86, 1);
      let rainAmt = playing ? 1 - bkSeg(p, 0.78, 0.9) : 0.85;
      if (taps.rain! > 0) rainAmt = Math.min(1, rainAmt + taps.rain!);

      rainLayer.setAttribute("opacity", (rainAmt * 0.92).toFixed(2));
      rainLines.setAttribute(
        "transform",
        `translate(${(line === 3 ? (p * 900) % 300 : 0).toFixed(0)} ${(((t * 720) % 190) - 190).toFixed(0)})`,
      );
      grey.setAttribute("opacity", (1 - sunAmt * 0.85).toFixed(2));

      clouds.forEach((c, i) => {
        const base = [420, 1050, 760][i]!;
        const drift = sunAmt * (i % 2 ? 520 : -520);
        c.setAttribute(
          "transform",
          `translate(${(base + drift + Math.sin(t * 0.4 + i) * 14).toFixed(0)} ${[120, 90, 160][i]}) scale(${[1.35, 1.15, 1][i]})`,
        );
        c.setAttribute("opacity", (1 - sunAmt * 0.55).toFixed(2));
      });

      sun.setAttribute("opacity", sunAmt.toFixed(2));
      rainbow.setAttribute("opacity", (sunAmt * 0.45).toFixed(2));

      rippleEls.forEach((el, i) => {
        const k = (t * 0.55 + i * 0.25) % 1;
        el.setAttribute("rx", (60 + k * 260).toFixed(0));
        el.setAttribute("ry", (11 + k * 30).toFixed(0));
        el.setAttribute("opacity", (rainAmt * (1 - k) * 0.6).toFixed(2));
      });

      const jBounce =
        Math.abs(Math.sin(taps.johnny! * Math.PI)) * 38 * taps.johnny! +
        (sunAmt > 0.5 ? Math.abs(Math.sin(t * 5.4)) * 16 * sunAmt : 0);
      bkSet(johnnyCh.el, 800, 738 - jBounce, 1.14, 0);
      if (sunAmt > 0.45 || taps.johnny! > 0.15) {
        bkPose(johnnyCh, {
          legL: 12,
          legR: -12,
          armL: 142 + Math.sin(t * 7) * 18,
          armR: 142 - Math.sin(t * 7) * 18,
          head: -6,
          bend: -4,
        });
        bkExpr(johnnyCh, "laugh", false);
      } else if (line === 2) {
        bkPose(johnnyCh, { legL: 12, legR: -12, armL: 96 + Math.sin(t * 3.4) * 10, armR: 52, head: 8, bend: 6 });
        bkExpr(johnnyCh, "smile", t % 3.8 > 0.12 && t % 3.8 < 0.24);
      } else if (line === 3) {
        bkPose(johnnyCh, { legL: 12, legR: -12, armL: 36, armR: 150 + Math.sin(t * 8) * 24, head: -4, bend: 2 });
        bkExpr(johnnyCh, "smile", t % 3.8 > 0.12 && t % 3.8 < 0.24);
      } else {
        bkPose(johnnyCh, {
          legL: 12,
          legR: -12,
          armL: 44 + Math.sin(t * 1.8) * 5,
          armR: 44 - Math.sin(t * 1.8) * 5,
          head: 13 + Math.sin(t * 1.5) * 3,
          bend: 9,
        });
        bkExpr(johnnyCh, "sad", t % 4.2 > 0.12 && t % 4.2 < 0.26);
      }

      const ballAmt = line === 2 || sunAmt > 0.4 ? 1 : 0.35;
      ball.setAttribute(
        "transform",
        `translate(606 ${(826 - Math.abs(Math.sin(t * 3.2)) * 54 * ballAmt).toFixed(0)}) rotate(${(t * 70).toFixed(0)}) scale(${ballAmt.toFixed(2)})`,
      );

      const catBounce = Math.abs(Math.sin(taps.cat! * Math.PI * 2)) * 40 * taps.cat!;
      const shake = sunAmt > 0.3 && sunAmt < 0.8 ? Math.sin(t * 26) * 5 : 0;
      bkSet(cat, 1120, 486 - catBounce, 0.98, shake);
      catHead.setAttribute("transform", `rotate(${(Math.sin(t * 1.7) * 8 + shake * 2).toFixed(1)} -84 -38)`);
      catTail.setAttribute("transform", `rotate(${(Math.sin(t * 2.6) * 14).toFixed(1)} 62 18)`);

      if (sunAmt > 0.6 && bkChance(0.06, dt)) {
        fx.spawn("heart", 900, 420, 1);
      }
      fx.step(dt);
      bkSyncHotspots(stage, [
        [640, 400, 320, 470],
        [980, 380, 320, 260],
        [120, 20, 560, 280],
      ]);
    },
  };
}
