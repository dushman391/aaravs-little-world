import {
  bkChance,
  bkCloud,
  bkExpr,
  bkFace,
  bkFlower,
  bkGrass,
  bkKid,
  bkLeaf,
  bkParticles,
  bkPine,
  bkPose,
  bkRig,
  bkRng,
  bkScene,
  bkSeg,
  bkSet,
  bkStarPath,
  bkStoneWall,
  bkSyncHotspots,
  bkWalkPose,
  bkWash,
  lerp,
} from "../bkToolkit.ts";
import type { RhymeSceneApi, RhymeSceneContext } from "../types.ts";

function driftCloud(el: Element, base: number, y: number, scale: number, t: number, speed: number): void {
  let x = base + ((t * speed) % 1900) - 200;
  if (x > 1750) x -= 1900;
  el.setAttribute("transform", `translate(${x.toFixed(0)} ${y}) scale(${scale})`);
}

/* ---------- 1. Twinkle, Twinkle, Little Star (seed 21, tw, 16.68s) ---------- */
export function buildTwinkle({ stage, reduced, onVisualTap }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(21);
  let smallStars = "";
  const smallPhases: number[] = [];
  for (let i = 0; i < 110; i += 1) {
    const x = rr(-60, 1660);
    const y = rr(-30, 560);
    const r = rr(2.5, 7);
    const col = rr(0, 1) < 0.75 ? "#ffe9a8" : "#ffffff";
    smallPhases.push(rr(0, Math.PI * 2));
    smallStars += `<circle class="bk-tw" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="${col}" opacity=".85"/>`;
  }

  const bigDefs: ReadonlyArray<readonly [number, number, number]> = [
    [1050, 190, 64],
    [1310, 330, 46],
    [880, 110, 40],
    [1450, 140, 52],
    [760, 300, 34],
  ];
  const bigStars = bigDefs
    .map(
      ([x, y, r]) =>
        `<g class="bk-bigstar" transform="translate(${x} ${y})">` +
        `<circle r="${r * 2.6}" fill="url(#twGlow)"/>` +
        `<path d="${bkStarPath(r)}" fill="#f6b93b"/>` +
        `<path d="${bkStarPath(r * 0.72)}" fill="#ffd93d"/>` +
        `<circle cx="${-r * 0.22}" cy="${-r * 0.08}" r="${r * 0.09}" fill="#5b4a1f"/>` +
        `<circle cx="${r * 0.22}" cy="${-r * 0.08}" r="${r * 0.09}" fill="#5b4a1f"/>` +
        `<path d="M${-r * 0.22} ${r * 0.16} Q0 ${r * 0.36} ${r * 0.22} ${r * 0.16}" stroke="#5b4a1f" stroke-width="${(r * 0.09).toFixed(1)}" stroke-linecap="round" fill="none"/>` +
        `</g>`,
    )
    .join("");

  const lr = bkRng(99);
  let blueLeaves = "";
  for (let i = 0; i < 46; i += 1) {
    const x = lr(1020, 1600);
    const y = 900 - (x - 1020) * 0.62 + lr(-62, 62);
    blueLeaves += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${lr(16, 30).toFixed(0)}" ry="${lr(11, 19).toFixed(0)}" transform="rotate(${lr(-50, 50).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})" fill="${lr(0, 1) < 0.67 ? "#7fb8d9" : "#a8d4ea"}" opacity=".9"/>`;
  }

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#twSky)"/>` +
    bkWash(rr, 14, -40, 1600, 0, 420, ["#2c4a8a", "#1d3468", "#3a5a9e"], 26, 60, 0.35) +
    smallStars +
    bigStars +
    `<g class="bk-shoot" opacity="0"><path d="M0 0 L-190 62" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="${bkStarPath(20)}" fill="#fff"/></g>` +
    `<g class="bk-moon" transform="translate(150 150)">` +
    `<circle r="150" fill="url(#twGlow)" opacity=".6"/>` +
    `<path d="M-12 -58 A58 58 0 1 0 54 34 A46 46 0 1 1 -12 -58Z" fill="#f7ead0"/>` +
    `<circle cx="-20" cy="8" r="13" fill="#e3d2ae"/><circle cx="-4" cy="34" r="9" fill="#e3d2ae"/>` +
    `</g>` +
    `<g filter="url(#twRough)">` +
    `<path d="M-220 1060 L-220 690 Q240 580 760 660 Q1200 730 1820 610 L1820 1060Z" fill="#1d3352"/>` +
    `<path d="M-220 1060 L-220 790 Q360 700 840 770 Q1260 830 1820 720 L1820 1060Z" fill="#16283f"/>` +
    `</g>` +
    bkPine(120, 760, 1.1, "#22355c", "#1a2a4a") +
    bkPine(1470, 780, 1.25, "#22355c", "#1a2a4a") +
    bkPine(1330, 820, 0.9, "#1d2f52", "#16253f") +
    bkPine(260, 830, 0.85, "#1d2f52", "#16253f") +
    `<g class="bk-house">` +
    `<g filter="url(#twSoft)">${bkStoneWall(rr, 330, 300, 560, 560, ["#9a8468", "#8a7358", "#ab9678", "#7a6448", "#6d5a42"], 86, 64)}</g>` +
    `<path d="M290 320 L610 150 L930 320Z" fill="#8a3a2e"/>` +
    `<path d="M320 310 L610 164 L900 310" stroke="#c25a44" stroke-width="14" stroke-linecap="round" fill="none"/>` +
    `<circle cx="610" cy="470" r="330" fill="url(#twGlow)" opacity=".55"/>` +
    `<path d="M470 640 V420 A140 120 0 0 1 750 420 V640Z" fill="#f7c948" stroke="#6d4a2b" stroke-width="26"/>` +
    `<path d="M490 626 V424 A120 104 0 0 1 730 424 V626Z" fill="#ffd95e" opacity=".8"/>` +
    `<path d="M470 470 H750 M610 300 V640" stroke="#8a5a34" stroke-width="16"/>` +
    `<g transform="translate(770 320) rotate(24)"><rect width="118" height="300" rx="12" fill="#b3542e"/><rect x="16" y="24" width="86" height="110" rx="8" fill="#8a3a2e"/><rect x="16" y="160" width="86" height="116" rx="8" fill="#8a3a2e"/></g>` +
    `<rect x="440" y="632" width="340" height="34" rx="12" fill="#8a7358"/>` +
    `</g>` +
    `<g filter="url(#twSoft)">` +
    bkKid({
      cls: "bk-twboy",
      skin: "#f6c391",
      skinD: "#eaa878",
      hairStyle: "spiky",
      hair: "#3a2417",
      hairD: "#5d3a24",
      shirt: "#c22e3a",
      shirtD: "#a32430",
      pants: "#3c4a7a",
      shoes: "#d92b20",
    }) +
    `<g class="bk-dog">` +
    `<path d="M-36 30 v44 M-14 34 v42 M18 34 v42 M38 30 v44" stroke="#f4efe4" stroke-width="19" stroke-linecap="round"/>` +
    `<g class="bk-dogtail"><path d="M-52 6 Q-92 -28 -82 -58" stroke="#f4efe4" stroke-width="17" stroke-linecap="round" fill="none"/></g>` +
    `<ellipse cx="0" cy="0" rx="62" ry="44" fill="#fbf7ec"/><ellipse cx="-16" cy="-8" rx="28" ry="20" fill="#f0e6d2"/>` +
    `<path d="M32 -22 L66 -6" stroke="#c22e3a" stroke-width="11" stroke-linecap="round"/>` +
    `<circle cx="56" cy="-38" r="38" fill="#fbf7ec"/>` +
    `<ellipse cx="42" cy="-58" rx="14" ry="24" transform="rotate(-18 42 -58)" fill="#e8dcc2"/>` +
    `<ellipse cx="86" cy="-28" rx="20" ry="15" fill="#f4efe4"/>` +
    `<ellipse cx="102" cy="-32" rx="7" ry="6" fill="#37423c"/>` +
    `<circle cx="68" cy="-46" r="5" fill="#2b1c12"/>` +
    `<ellipse class="bk-dogtongue" cx="92" cy="-14" rx="7" ry="11" fill="#f28ba8"/>` +
    `</g></g>` +
    `<g class="bk-branch">` +
    `<path d="M1620 900 Q1380 710 1060 540" stroke="#8a5a34" stroke-width="30" stroke-linecap="round" fill="none"/>` +
    `<path d="M1260 660 L1180 610 M1390 730 L1470 660" stroke="#96683a" stroke-width="16" stroke-linecap="round"/>` +
    `<g class="bk-blueleaves">${blueLeaves}</g>` +
    `</g>` +
    `<g class="bk-owl">` +
    `<path d="M-24 62 v18 M24 62 v18" stroke="#e8873a" stroke-width="9" stroke-linecap="round"/>` +
    `<ellipse cx="0" cy="0" rx="64" ry="74" fill="#c99a5e"/>` +
    `<ellipse cx="32" cy="10" rx="34" ry="52" fill="#b98a4e" opacity=".7"/>` +
    `<path d="M-32 14 q32 18 64 0 M-26 36 q26 14 52 0" stroke="#a5763f" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    `<g class="bk-owlhead">` +
    `<path d="M-46 -110 l-18 -34 l34 14Z M46 -110 l18 -34 l-34 14Z" fill="#a5763f"/>` +
    `<ellipse cx="0" cy="-96" rx="56" ry="50" fill="#e8cfa0"/>` +
    `<circle cx="-22" cy="-98" r="21" fill="#fff"/><circle cx="22" cy="-98" r="21" fill="#fff"/>` +
    `<g class="bk-owleyes"><circle cx="-22" cy="-98" r="11" fill="#7fb8d9"/><circle cx="22" cy="-98" r="11" fill="#7fb8d9"/><circle cx="-22" cy="-98" r="5.5" fill="#1d2a3a"/><circle cx="22" cy="-98" r="5.5" fill="#1d2a3a"/></g>` +
    `<path d="M-10 -80 L0 -64 L10 -80Z" fill="#e8873a"/>` +
    `</g></g>` +
    `<g class="bk-fx"></g>` +
    bkGrass(rr, 80, -40, 1640, 800, 940, ["#2c4a3a", "#35543f", "#243f31"]);

  const wrap = bkScene(stage, "tw", "Twinkle, Twinkle, Little Star", ["#16265c", "#243a75", "#3a5a86"], inner);
  const tws = Array.from(wrap.querySelectorAll(".bk-tw"));
  const bigs = Array.from(wrap.querySelectorAll(".bk-bigstar"));
  const shoot = wrap.querySelector(".bk-shoot")!;
  const boyCh = bkRig(wrap.querySelector(".bk-twboy")!);
  const dog = wrap.querySelector(".bk-dog")!;
  const dogTail = wrap.querySelector(".bk-dogtail")!;
  const owl = wrap.querySelector(".bk-owl")!;
  const owlHead = wrap.querySelector(".bk-owlhead")!;
  const owlEyes = wrap.querySelector(".bk-owleyes")!;
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);
  const taps: Record<string, number> = { star: 0, boy: 0, dog: 0, owl: 0 };

  return {
    scene: null,
    hotspots: [
      { name: "star", label: "Little star", x: 58, y: 6, w: 19, h: 31 },
      { name: "boy", label: "Boy at the window", x: 29, y: 33, w: 18, h: 42 },
      { name: "dog", label: "White dog", x: 43, y: 55, w: 15, h: 21 },
      { name: "owl", label: "Owl", x: 70, y: 51, w: 16, h: 33 },
    ],
    tap(name) {
      if (taps[name] !== undefined) taps[name] = 1;
      if (name === "star") fx.spawn("star", 1050, 190, 10);
      else if (name === "boy") fx.spawn("heart", 610, 330, 5);
      else if (name === "dog") fx.spawn("heart", 800, 540, 5);
      else if (name === "owl") fx.spawn("note", 1240, 470, 4);
      onVisualTap?.("twinkle", name);
    },
    update(t, dt, p, playing) {
      Object.keys(taps).forEach((k) => {
        taps[k] = Math.max(0, (taps[k] ?? 0) - dt * 1.2);
      });

      tws.forEach((el, i) => {
        const op = reduced ? 0.75 * 0.9 : (0.55 + 0.45 * Math.sin(t * 2.3 + smallPhases[i]!)) * 0.9;
        el.setAttribute("opacity", op.toFixed(2));
      });
      bigs.forEach((el, i) => {
        const [bx, by] = bigDefs[i]!;
        const swell = i === 0 ? taps.star! * 0.35 : 0;
        const sc = (reduced ? 1 : 1 + Math.sin(t * 2.1 + i * 1.37) * 0.09) + swell;
        el.setAttribute(
          "transform",
          `translate(${bx} ${(by + Math.sin(t * 0.8 + i) * 7).toFixed(1)}) rotate(${(Math.sin(t * 0.7 + i) * 8).toFixed(1)}) scale(${sc.toFixed(3)})`,
        );
      });

      const cycle = (t % 9) / 9;
      if (cycle < 0.16 && !reduced) {
        const k = cycle / 0.16;
        shoot.setAttribute("transform", `translate(${(1400 - k * 1050).toFixed(0)} ${(90 + k * 300).toFixed(0)})`);
        shoot.setAttribute("opacity", (Math.sin(k * Math.PI) * 0.95).toFixed(2));
      } else {
        shoot.setAttribute("opacity", "0");
      }

      const point = bkSeg(p, 0.34, 0.44) - bkSeg(p, 0.72, 0.84);
      const tapB = Math.abs(Math.sin(taps.boy! * Math.PI)) * 26 * taps.boy!;
      bkSet(boyCh.el, 600, 742 - tapB + Math.sin(t * 1.7) * 3, 0.92, Math.sin(t * 1.2) * 1.6);
      if (taps.boy! > 0.15) {
        bkPose(boyCh, { legL: 14, legR: -14, bend: 6, armL: 38, armR: 150 + Math.sin(t * 9) * 22, head: -4 });
      } else {
        bkPose(boyCh, {
          legL: 14,
          legR: -14,
          bend: 6 + point * 3,
          armL: 38 + Math.sin(t * 2) * 5,
          armR: playing ? lerp(38, 148, point) : 38,
          head: -6 - point * 10 + Math.sin(t * 1.5) * 3,
        });
      }
      bkExpr(boyCh, p > 0.85 ? "laugh" : "smile", t % 3.9 > 0.12 && t % 3.9 < 0.24);

      const dogBounce = Math.abs(Math.sin(taps.dog! * Math.PI * 2)) * 44 * taps.dog!;
      bkSet(dog, 812, 606 - dogBounce + Math.sin(t * 2.4) * 3, 0.95, Math.sin(t * 2.1) * 2.5);
      dogTail.setAttribute("transform", `rotate(${(Math.sin(t * 7) * 20).toFixed(1)} -52 6)`);

      const owlBounce = Math.abs(Math.sin(taps.owl! * Math.PI * 2)) * 30 * taps.owl!;
      bkSet(owl, 1245, 668 - owlBounce, 0.98, 0);
      owlHead.setAttribute("transform", `rotate(${(Math.sin(t * 0.9) * 13).toFixed(1)} 0 -96)`);
      owlEyes.setAttribute("transform", `translate(${(Math.sin(t * 0.6) * 4).toFixed(1)} 0)`);

      fx.step(dt);
      bkSyncHotspots(stage, [
        [940, 60, 300, 280],
        [470, 300, 290, 380],
        [700, 500, 240, 190],
        [1130, 460, 260, 300],
      ]);
    },
  };
}

/* ---------- 2. Humpty Dumpty (seed 31, hu, 13.08s) ---------- */
export function buildHumpty({ stage, reduced, onVisualTap }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(31);
  const soldierHat =
    `<path d="M-46 -254 h92 v-28 q0-20 -46 -20 q-46 0 -46 20Z" fill="#26231f"/>` +
    `<rect x="-54" y="-260" width="108" height="14" rx="7" fill="#171512"/>` +
    `<circle cx="0" cy="-276" r="10" fill="#f7b731"/>`;

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#huSky)"/>` +
    `<circle cx="1380" cy="130" r="260" fill="url(#huGlow)"/>` +
    bkWash(rr, 12, -40, 1600, 20, 300, ["#ffffff", "#e6f2f4", "#f4f6e8"], 22, 52, 0.22) +
    `<g opacity=".92">${bkCloud(330, 130, 1)}${bkCloud(1150, 95, 0.8)}</g>` +
    `<g filter="url(#huRough)">` +
    `<path d="M-220 1060 L-220 660 Q320 590 780 650 Q1260 710 1820 620 L1820 1060Z" fill="#a9c62e"/>` +
    `</g>` +
    bkWash(rr, 26, 40, 1540, 640, 900, ["#cfe35a", "#9cc733", "#b7d63f"], 14, 34, 0.4) +
    `<g class="bk-horse">` +
    `<path d="M-60 220 Q-30 80 10 -40 Q60 -20 90 120 L80 220Z" fill="#f4f1ea"/>` +
    `<path d="M-60 220 Q-40 60 0 -54" stroke="#33302e" stroke-width="26" stroke-linecap="round" fill="none"/>` +
    `<path d="M-20 180 Q-4 40 24 -40" stroke="#26231f" stroke-width="14" stroke-linecap="round" fill="none"/>` +
    `<ellipse cx="52" cy="-20" rx="68" ry="44" transform="rotate(18 52 -20)" fill="#f4f1ea"/>` +
    `<ellipse cx="106" cy="4" rx="34" ry="26" fill="#e8e2d4"/>` +
    `<circle cx="114" cy="-2" r="5" fill="#8a7a68"/><circle cx="102" cy="10" r="4" fill="#8a7a68"/>` +
    `<path d="M76 22 Q98 34 118 22" stroke="#7e2a2a" stroke-width="9" stroke-linecap="round" fill="none"/>` +
    `<path d="M84 22 h26 v8 h-26Z" fill="#fff8ee"/><path d="M92 22 v8 M102 22 v8" stroke="#d8cfc0" stroke-width="2"/>` +
    `<circle cx="46" cy="-34" r="9" fill="#2b1c12"/>` +
    `<path d="M12 -46 L86 -10" stroke="#8a5a34" stroke-width="15" stroke-linecap="round"/>` +
    `<circle cx="28" cy="-38" r="5" fill="#f7b731"/><circle cx="62" cy="-22" r="5" fill="#f7b731"/>` +
    `</g>` +
    bkKid({
      cls: "bk-soldier",
      skin: "#f2c29b",
      skinD: "#e5a878",
      hairStyle: "cap",
      hair: "#c94a08",
      hairD: "#e8873a",
      shirt: "#c22e3a",
      shirtD: "#a32430",
      buttons: true,
      pants: "#2c3a63",
      pantsD: "#22304f",
      shoes: "#33302e",
      mustache: "#c94a08",
      hat: soldierHat,
    }) +
    `<g class="bk-wall" filter="url(#huSoft)">` +
    bkStoneWall(
      rr,
      -60,
      470,
      1720,
      300,
      ["#c94f42", "#3e7cb1", "#57b84b", "#f6b93b", "#9b59b6", "#e5638c", "#d9b87e", "#8a7358"],
      150,
      104,
    ) +
    `<rect x="-60" y="452" width="1720" height="34" rx="10" fill="#a87c4c"/>` +
    `<rect x="-60" y="452" width="1720" height="12" rx="6" fill="#c49a63"/>` +
    `</g>` +
    `<path d="M-220 1060 L-220 820 Q420 740 820 810 Q1280 890 1820 770 L1820 1060Z" fill="#93c23a" filter="url(#huRough)"/>` +
    bkGrass(rr, 170, 0, 1600, 760, 940) +
    bkFlower(180, 905, 1.2, "#e91e8c") +
    bkFlower(1420, 915, 1.15, "#f06292") +
    bkFlower(1240, 880, 0.85, "#ff8a3d") +
    `<g filter="url(#huSoft)">` +
    `<g class="bk-humpty">` +
    `<ellipse class="bk-hshadow" cx="0" cy="196" rx="120" ry="20" fill="rgba(50,60,30,.32)" opacity=".9"/>` +
    `<g class="bk-hlegL"><path d="M0 0 v74" stroke="#2f3a63" stroke-width="40" stroke-linecap="round"/><path d="M-24 72 q24 -16 48 0 q10 22 -24 26 q-32 -4 -24 -26Z" fill="#c22418"/><path d="M-22 92 h44" stroke="#fff3e2" stroke-width="8" stroke-linecap="round"/></g>` +
    `<g class="bk-hlegR"><path d="M0 0 v74" stroke="#3c4a7a" stroke-width="40" stroke-linecap="round"/><path d="M-24 72 q24 -16 48 0 q10 22 -24 26 q-32 -4 -24 -26Z" fill="#d92b20"/><path d="M-22 92 h44" stroke="#fff3e2" stroke-width="8" stroke-linecap="round"/></g>` +
    `<g class="bk-harmL"><path d="M0 0 v88" stroke="#eaa878" stroke-width="30" stroke-linecap="round"/><path d="M-18 -4 h36 v36 q-18 8 -36 0Z" fill="#e2e9ef"/><circle cx="0" cy="96" r="19" fill="#eaa878"/></g>` +
    `<g class="bk-harmR"><path d="M0 0 v88" stroke="#f6c391" stroke-width="30" stroke-linecap="round"/><path d="M-18 -4 h36 v36 q-18 8 -36 0Z" fill="#eef2f5"/><circle cx="0" cy="96" r="19" fill="#f6c391"/></g>` +
    `<path d="M0 -238 q96 8 118 108 q20 96 -34 164 q-42 52 -84 52 q-42 0 -84 -52 q-54 -68 -34 -164 q22 -100 118 -108z" fill="#f7d774"/>` +
    `<ellipse cx="-38" cy="-120" rx="34" ry="72" transform="rotate(-12 -38 -120)" fill="#fbe3a1" opacity=".8"/>` +
    `<path d="M56 -170 q42 74 28 164 q-16 62 -52 72 q36 -18 44 -76 q8 -74 -20 -160Z" fill="#eec25a" opacity=".75"/>` +
    `<path d="M-98 34 h196 l-10 44 h-176Z" fill="#3c4a7a"/>` +
    `<path d="M0 44 l-36 -18 v36Z M0 44 l36 -18 v36Z" fill="#d92b20"/><circle cx="0" cy="44" r="11" fill="#b71c12"/>` +
    `<circle cx="-18" cy="36" r="3" fill="#fff"/><circle cx="18" cy="52" r="3" fill="#fff"/>` +
    `<polyline class="bk-crack" points="-40,-168 -18,-132 -32,-104 -8,-74 -26,-40 0,-12" stroke="#8a6a3a" stroke-width="7" stroke-linejoin="round" fill="none" opacity="0"/>` +
    `<g class="bk-hface" transform="translate(0 44) scale(1.25)">${bkFace("#eaa878")}</g>` +
    `</g>` +
    `<g class="bk-hat">` +
    `<ellipse cx="0" cy="18" rx="86" ry="20" fill="#c98a3a"/>` +
    `<path d="M-54 16 L-34 -48 H34 L54 16Z" fill="#e0a44a"/>` +
    `<rect x="-46" y="-8" width="92" height="18" rx="6" fill="#5d4632"/>` +
    `<path d="M-24 -36 H22" stroke="#f4c87a" stroke-width="8" stroke-linecap="round"/>` +
    `</g>` +
    `<g class="bk-dizzy" opacity="0">` +
    `<path class="bk-dstar" d="${bkStarPath(17)}" fill="#f7b731"/>` +
    `<path class="bk-dstar" d="${bkStarPath(17)}" fill="#f7b731"/>` +
    `<path class="bk-dstar" d="${bkStarPath(17)}" fill="#f7b731"/>` +
    `</g></g>` +
    `<g class="bk-fx"></g>` +
    bkLeaf(-30, 1030, 1.15, -18, "#3e8a2e", "#2c6b20") +
    bkLeaf(1620, 1015, 1.4, 18, "#3e8a2e", "#2c6b20");

  const wrap = bkScene(stage, "hu", "Humpty Dumpty", ["#a8d4ea", "#d9edf2", "#f2f3da"], inner);
  const clouds = Array.from(wrap.querySelectorAll(".bk-cloud"));
  const wall = wrap.querySelector(".bk-wall")!;
  const horse = wrap.querySelector(".bk-horse")!;
  const soldierCh = bkRig(wrap.querySelector(".bk-soldier")!);
  const humpty = wrap.querySelector(".bk-humpty")!;
  const hShadow = wrap.querySelector(".bk-hshadow")!;
  const hArmL = wrap.querySelector(".bk-harmL")!;
  const hArmR = wrap.querySelector(".bk-harmR")!;
  const hLegL = wrap.querySelector(".bk-hlegL")!;
  const hLegR = wrap.querySelector(".bk-hlegR")!;
  const crack = wrap.querySelector(".bk-crack")!;
  const hFaceEl = wrap.querySelector(".bk-hface")!;
  const hFace: {
    eyes: SVGElement;
    eyesShut: SVGElement;
    smile: SVGElement;
    sad: SVGElement;
    mouthO: SVGElement;
    laugh: SVGElement;
  } = {
    eyes: hFaceEl.querySelector(".bk-eyes") as SVGElement,
    eyesShut: hFaceEl.querySelector(".bk-eyes-shut") as SVGElement,
    smile: hFaceEl.querySelector(".bk-smile") as SVGElement,
    sad: hFaceEl.querySelector(".bk-sad") as SVGElement,
    mouthO: hFaceEl.querySelector(".bk-mouth-o") as SVGElement,
    laugh: hFaceEl.querySelector(".bk-laugh") as SVGElement,
  };
  const hat = wrap.querySelector(".bk-hat")!;
  const dizzy = wrap.querySelector(".bk-dizzy")!;
  const dStars = Array.from(wrap.querySelectorAll(".bk-dstar"));
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);
  const taps: Record<string, number> = { wall: 0, horse: 0, soldier: 0 };
  let impulse = 0;

  return {
    scene: null,
    hotspots: [
      { name: "humpty", label: "Humpty Dumpty", x: 39, y: 2, w: 22, h: 58 },
      { name: "wall", label: "Wall", x: 24, y: 52, w: 52, h: 33 },
      { name: "horse", label: "King's horse", x: 12, y: 24, w: 20, h: 36 },
      { name: "soldier", label: "King's man", x: 69, y: 9, w: 16, h: 44 },
    ],
    tap(name) {
      if (name === "humpty") {
        impulse = Math.min(1.6, impulse + 1);
        fx.spawn("heart", 800, 300, 5);
      } else {
        if (taps[name] !== undefined) taps[name] = 1;
        if (name === "wall") fx.spawn("star", 800, 620, 6);
        else if (name === "horse") fx.spawn("heart", 330, 330, 5);
        else if (name === "soldier") fx.spawn("star", 1230, 300, 6);
      }
      onVisualTap?.("humpty", name);
    },
    update(t, dt, p) {
      Object.keys(taps).forEach((k) => {
        taps[k] = Math.max(0, (taps[k] ?? 0) - dt * 1.2);
      });
      impulse = Math.max(0, impulse - dt * 0.8);

      if (clouds[0]) driftCloud(clouds[0], 330, 130, 1, t, 8);
      if (clouds[1]) driftCloud(clouds[1], 1150, 95, 0.8, t, 12);

      const fall = bkSeg(p, 0.52, 0.65);
      const rescue = bkSeg(p, 0.7, 0.94);
      const wobbleAmp = (1 - fall) * (0.05 + impulse * 0.13) + bkSeg(p, 0.4, 0.52) * 0.05 * (1 - fall);
      const wobble = reduced ? 0 : Math.sin(t * 2.35) * wobbleAmp * 57 + Math.sin(t * 5.1) * impulse * 3;
      const bounce = fall > 0 && fall < 1 ? Math.abs(Math.sin(fall * Math.PI * 2.2)) * 46 * (1 - fall) : 0;
      const lift = rescue > 0 ? Math.abs(Math.sin(t * 3.2)) * 22 * rescue * (1 - rescue * 0.4) : 0;
      const hx = 800 + Math.sin(wobble * 0.017) * 60 + fall * 40;
      const hy = lerp(300, 668, fall * fall) - bounce - lift;
      const hrot = wobble + fall * 26 + Math.sin(t * 3) * 2 * fall;
      bkSet(humpty, hx, hy, 1.02, hrot);

      const flail = fall > 0 && fall < 1 ? Math.sin(t * 17) * 46 : Math.sin(t * 2.2) * 8;
      hArmL.setAttribute("transform", `translate(-104 -66) rotate(${(24 + flail + fall * 30).toFixed(1)})`);
      hArmR.setAttribute("transform", `translate(104 -66) rotate(${(-24 - flail - fall * 30).toFixed(1)})`);
      const lScis = Math.sin(t * 3.1) * 5;
      hLegL.setAttribute("transform", `translate(-48 66) rotate(${(lScis - fall * 16).toFixed(1)})`);
      hLegR.setAttribute("transform", `translate(48 66) rotate(${(-lScis + fall * 16).toFixed(1)})`);
      hShadow.setAttribute("opacity", fall > 0 && fall < 1 ? "0.3" : "0.9");
      crack.setAttribute("opacity", fall > 0.85 ? ((fall - 0.85) / 0.15).toFixed(2) : "0");

      const dazed = fall >= 1 && rescue < 0.55;
      const mode = fall > 0 && fall < 1 ? "o" : dazed ? "sad" : rescue > 0.55 || p === 0 ? "laugh" : "smile";
      hFace.smile.style.display = mode === "smile" ? "" : "none";
      hFace.sad.style.display = mode === "sad" ? "" : "none";
      hFace.mouthO.style.display = mode === "o" ? "" : "none";
      hFace.laugh.style.display = mode === "laugh" ? "" : "none";
      const hShut = mode === "laugh" || (t % 4.1 > 0.12 && t % 4.1 < 0.24);
      hFace.eyes.style.display = hShut ? "none" : "";
      hFace.eyesShut.style.display = hShut ? "" : "none";

      dizzy.setAttribute("opacity", dazed ? "1" : "0");
      if (dazed) {
        dStars.forEach((ds, i) => {
          const a = t * 2.6 + i * 2.09;
          ds.setAttribute(
            "transform",
            `translate(${(hx + Math.cos(a) * 120).toFixed(1)} ${(hy - 250 + Math.sin(a) * 30).toFixed(1)}) rotate(${(t * 120 + i * 40).toFixed(1)})`,
          );
        });
      }

      const hatFly = bkSeg(p, 0.54, 0.72);
      let hatX = lerp(hx + 8, 1120, hatFly);
      let hatY = lerp(hy - 238, 806, hatFly * hatFly) - Math.sin(hatFly * Math.PI) * 190;
      if (fall === 0) {
        hatX = hx + 8;
        hatY = hy - 264;
      }
      bkSet(hat, hatX, hatY, 0.95, hatFly * 300 + wobble * 0.6);

      wall.setAttribute("transform", `translate(${(Math.sin(t * 22) * 5 * taps.wall!).toFixed(1)} 0)`);

      const horseIn = bkSeg(p, 0.66, 0.86);
      const horseBounce = Math.abs(Math.sin(taps.horse! * Math.PI * 2)) * 36 * taps.horse!;
      bkSet(
        horse,
        lerp(330, 470, horseIn),
        lerp(318, 342, horseIn) + Math.sin(t * 2.3) * 4 - horseBounce,
        1.05,
        horseIn * 7,
      );

      const march = bkSeg(p, 0.66, 0.9);
      const solX = lerp(1230, 1060, march);
      const marching = march > 0 && march < 1;
      bkSet(soldierCh.el, solX, 436 - (marching ? Math.abs(Math.sin(t * 7)) * 10 : 0), 0.86, 0);
      if (taps.soldier! > 0.12) {
        bkPose(soldierCh, { legL: 10, legR: -10, armL: 14, armR: 152 + Math.sin(t * 9) * 10, head: -4 });
      } else if (marching) {
        bkWalkPose(soldierCh, t, 1);
      } else if (rescue > 0) {
        bkPose(soldierCh, { legL: 10, legR: -10, armL: 118 + Math.sin(t * 3.2) * 16, armR: 96, bend: -6, head: 6 });
      } else {
        bkPose(soldierCh, { legL: 8, legR: -8, armL: 14 + Math.sin(t * 2) * 5, armR: 14 - Math.sin(t * 2) * 5, head: Math.sin(t * 1.6) * 2 });
      }
      bkExpr(soldierCh, rescue > 0.5 ? "laugh" : "smile", t % 3.6 > 0.12 && t % 3.6 < 0.24);

      if (rescue > 0.55 && bkChance(0.05, dt)) {
        fx.spawn("heart", hx, hy - 230, 1);
      }
      fx.step(dt);
      bkSyncHotspots(stage, [
        [hx - 170, hy - 280, 340, 520],
        [380, 470, 840, 300],
        [190, 220, 320, 320],
        [solX - 130, 80, 260, 400],
      ]);
    },
  };
}

/* ---------- 3. One, Two, Buckle My Shoe (seed 41, bu, 13.68s) ---------- */
export function buildBuckle({ stage, onVisualTap }: RhymeSceneContext): RhymeSceneApi {
  const rr = bkRng(41);
  const tr = bkRng(77);
  let redLeaves = "";
  for (let i = 0; i < 60; i += 1) {
    const x = tr(1180, 1680);
    const y = tr(-40, 330 - Math.abs(x - 1450) * 0.18);
    redLeaves += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${tr(17, 32).toFixed(0)}" ry="${tr(12, 20).toFixed(0)}" transform="rotate(${tr(-45, 45).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})" fill="${tr(0, 1) < 0.67 ? "#d92b20" : "#e85d10"}" opacity=".92"/>`;
  }

  let pickets = "";
  for (let x = -40, i = 0; x < 1680; x += 118, i += 1) {
    const topY = 404 + (i % 3) * 13;
    pickets += `<path d="M${x} 640 V${topY + 26} Q${x + 26} ${topY - 6} ${x + 52} ${topY + 26} V640Z" fill="${i % 2 === 0 ? "#e5638c" : "#d6336c"}"/>`;
  }

  const numPos: ReadonlyArray<readonly [number, number]> = [
    [190, 190],
    [400, 130],
    [610, 185],
    [820, 125],
    [1030, 185],
    [1240, 130],
    [1450, 190],
    [300, 350],
    [800, 330],
    [1300, 350],
  ];
  const numCols = [
    "#3a2a6e",
    "#d92b20",
    "#57b84b",
    "#7a4a8e",
    "#e8873a",
    "#3e7cb1",
    "#e91e8c",
    "#2e8b96",
    "#c94a08",
    "#5d9426",
  ];
  const numMarkup = numPos
    .map(
      ([x, y], i) =>
        `<g class="bk-num" transform="translate(${x} ${y})">` +
        `<circle class="bk-numglow" r="86" fill="url(#buGlow)" opacity="0"/>` +
        `<text text-anchor="middle" dominant-baseline="central" font-size="118" font-weight="900" font-family="'Comic Sans MS','Chalkboard SE','Segoe Print',cursive" fill="${numCols[i]}" transform="rotate(${i % 2 === 0 ? -5 : 5})">${i + 1}</text>` +
        `</g>`,
    )
    .join("");

  const cowboyHat =
    `<ellipse cx="0" cy="-254" rx="76" ry="18" fill="#a86832"/>` +
    `<path d="M-44 -252 L-30 -308 Q0 -294 30 -308 L44 -252Z" fill="#c98a3a"/>` +
    `<rect x="-38" y="-268" width="76" height="14" rx="5" fill="#7a4a2b"/>` +
    `<path d="M-18 -296 Q0 -286 18 -296" stroke="#e8b96a" stroke-width="6" stroke-linecap="round" fill="none"/>`;

  const inner =
    `<rect x="-220" y="-160" width="2040" height="1220" fill="url(#buSky)"/>` +
    `<circle cx="180" cy="120" r="240" fill="url(#buGlow)"/>` +
    bkWash(rr, 10, -40, 1540, 20, 300, ["#ffffff"], 22, 52, 0.25) +
    `<g opacity=".9">${bkCloud(1250, 110, 0.85)}</g>` +
    `<g class="bk-tree">` +
    `<path d="M1440 660 L1462 320 L1502 320 L1520 660Z" fill="#7a4a2b"/>` +
    `<path d="M1470 430 L1330 280 M1485 380 L1590 250" stroke="#7a4a2b" stroke-width="24" stroke-linecap="round"/>` +
    `<g class="bk-redleaves">${redLeaves}</g>` +
    `</g>` +
    `<g filter="url(#buSoft)">` +
    pickets +
    `<rect x="-40" y="470" width="1720" height="34" fill="#c2255c"/>` +
    `<rect x="-40" y="566" width="1720" height="34" fill="#c2255c"/>` +
    `</g>` +
    `<path d="M-220 1060 L-220 660 Q400 600 840 650 Q1280 710 1820 620 L1820 1060Z" fill="#a9c62e" filter="url(#buRough)"/>` +
    bkWash(rr, 26, 40, 1540, 640, 900, ["#cfe35a", "#9cc733", "#b7d63f"], 14, 34, 0.4) +
    bkGrass(rr, 170, 0, 1600, 660, 940) +
    `<ellipse cx="760" cy="856" rx="330" ry="42" fill="#e3c493" opacity=".8"/>` +
    `<path d="M520 854 q120 -18 240 0 M640 872 q140 -10 260 4" stroke="#c49a63" stroke-width="8" stroke-linecap="round" fill="none" opacity=".6"/>` +
    numMarkup +
    `<g filter="url(#buSoft)">` +
    bkKid({
      cls: "bk-bugirl",
      skin: "#f2b98a",
      skinD: "#e5a878",
      hairStyle: "pigtails",
      hair: "#3a2417",
      hairD: "#5d3a24",
      shirt: "#d9a441",
      shirtD: "#c48f2e",
      check: "#8a5a1e",
      overall: "#2c5a9e",
      patch: "#f6b93b",
      pants: "#2c5a9e",
      pantsD: "#234a82",
      legCol: "#2c5a9e",
      legColD: "#234a82",
      shoes: "#d92b20",
      shoesD: "#c22418",
      hat: cowboyHat,
    }) +
    `<g class="bk-chicken">` +
    `<ellipse cx="0" cy="96" rx="74" ry="13" fill="rgba(50,60,30,.28)"/>` +
    `<path d="M-24 44 v46 M24 44 v46" stroke="#e8873a" stroke-width="11" stroke-linecap="round"/>` +
    `<path d="M-24 90 l-18 6 M-24 90 l10 8 M24 90 l-10 8 M24 90 l18 6" stroke="#e8873a" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M-66 -12 L-112 -36 L-94 12 L-116 24 L-66 28Z" fill="#e8e2d4"/>` +
    `<ellipse cx="0" cy="0" rx="84" ry="70" fill="#fbf7ec"/>` +
    `<ellipse cx="-14" cy="22" rx="56" ry="34" fill="#f0e6d2" opacity=".7"/>` +
    `<g class="bk-wing"><path d="M-36 -8 Q12 -34 40 16 Q-10 42 -36 -8Z" fill="#efe6d4"/></g>` +
    `<g class="bk-chickhead">` +
    `<path d="M64 -58 q4 -24 18 -14 q6 -20 20 -6 q8 -12 16 8Z" fill="#d92b20"/>` +
    `<circle cx="88" cy="-26" r="36" fill="#fbf7ec"/>` +
    `<path d="M120 -30 L148 -20 L120 -10Z" fill="#f7b731"/>` +
    `<ellipse cx="114" cy="-4" rx="8" ry="13" fill="#d92b20"/>` +
    `<circle cx="102" cy="-34" r="6" fill="#2b1c12"/>` +
    `</g></g>` +
    `<path d="M1010 866 L1120 894 M1036 902 L1146 870 M1060 882 L1150 902" stroke="#b3542e" stroke-width="11" stroke-linecap="round"/>` +
    `<ellipse cx="1220" cy="872" rx="58" ry="34" fill="#6d6a72"/>` +
    `<ellipse cx="420" cy="896" rx="40" ry="24" fill="#7a776f"/>` +
    `</g>` +
    `<g class="bk-fx"></g>` +
    bkFlower(150, 910, 1.15, "#e91e8c") +
    bkFlower(1450, 905, 1.05, "#f06292") +
    bkLeaf(-24, 1030, 1, -16, "#3e8a2e", "#2c6b20");

  const wrap = bkScene(stage, "bu", "One, Two, Buckle My Shoe", ["#bfe3f2", "#e8f2e4", "#fdf3d8"], inner);
  const cloud = wrap.querySelector(".bk-cloud")!;
  const numEls = Array.from(wrap.querySelectorAll(".bk-num"));
  const girlCh = bkRig(wrap.querySelector(".bk-bugirl")!);
  const chicken = wrap.querySelector(".bk-chicken")!;
  const chickHead = wrap.querySelector(".bk-chickhead")!;
  const wing = wrap.querySelector(".bk-wing")!;
  const fx = bkParticles(wrap.querySelector(".bk-fx")!);
  const taps: Record<string, number> = { girl: 0, chicken: 0 };
  const numTaps = numPos.map(() => 0);

  return {
    scene: null,
    hotspots: [
      ...numPos.map(([x, y], i) => ({
        name: `num${i + 1}`,
        label: `Number ${i + 1}`,
        x: (x - 95) / 16,
        y: (y - 95) / 9,
        w: 190 / 16,
        h: 190 / 9,
      })),
      { name: "girl", label: "Girl tying her shoe", x: 590 / 16, y: 330 / 9, w: 360 / 16, h: 540 / 9 },
      { name: "chicken", label: "White chicken", x: 300 / 16, y: 540 / 9, w: 280 / 16, h: 330 / 9 },
    ],
    tap(name) {
      if (name.startsWith("num")) {
        const idx = Number.parseInt(name.slice(3), 10) - 1;
        if (idx >= 0 && idx < numPos.length) {
          numTaps[idx] = 1;
          fx.spawn("star", numPos[idx]![0], numPos[idx]![1], 6);
        }
      } else if (name === "girl") {
        taps.girl = 1;
        fx.spawn("heart", 760, 430, 5);
      } else if (name === "chicken") {
        taps.chicken = 1;
        fx.spawn("note", 430, 560, 4);
      }
      onVisualTap?.("buckle", name);
    },
    update(t, dt, p) {
      taps.girl = Math.max(0, taps.girl! - dt * 1.2);
      taps.chicken = Math.max(0, taps.chicken! - dt * 1.1);
      driftCloud(cloud, 1250, 110, 0.85, t, 9);

      const upto = p * 10;
      let activeN = 0;
      numEls.forEach((el, i) => {
        numTaps[i] = Math.max(0, numTaps[i]! - dt * 1.25);
        const n = i + 1;
        const active = upto >= n - 0.55 && upto < n + 0.75;
        const done = upto >= n + 0.75;
        if (active) activeN = n;
        const lift = (active ? 34 : done ? 10 : 0) + Math.abs(Math.sin(numTaps[i]! * Math.PI)) * 52 * numTaps[i]!;
        const s = active ? 1.22 : 1;
        el.setAttribute(
          "transform",
          `translate(${numPos[i]![0]} ${(numPos[i]![1] - lift + Math.sin(t * 1.6 + i * 1.3) * 6).toFixed(1)}) rotate(${(Math.sin(t * 1.4 + i) * (active ? 7 : 3)).toFixed(1)}) scale(${s.toFixed(3)})`,
        );
        el.querySelector(".bk-numglow")?.setAttribute(
          "opacity",
          active ? "0.95" : (numTaps[i]! * 0.8).toFixed(2),
        );
      });

      const cheer = bkSeg(p, 0.93, 1);
      const tapG = Math.abs(Math.sin(taps.girl! * Math.PI)) * 40 * taps.girl!;
      bkSet(girlCh.el, 770, lerp(800, 742, cheer) - tapG, 1.06, 0);
      if (cheer > 0.4 || taps.girl! > 0.15) {
        bkPose(girlCh, {
          legL: 12,
          legR: -12,
          bend: -4,
          armL: 148 + Math.sin(t * 7) * 18,
          armR: 148 - Math.sin(t * 7) * 18,
          head: -5,
        });
        bkExpr(girlCh, "laugh", false);
      } else {
        const tie = Math.sin(t * 4.6);
        bkPose(girlCh, {
          legL: 40,
          legR: -56,
          bend: 13 + tie * 3,
          armL: -26 + tie * 13,
          armR: -22 - tie * 13,
          head: 14 + Math.sin(t * 2.2) * 3,
        });
        bkExpr(girlCh, activeN ? "smile" : "smile", t % 4.3 > 0.12 && t % 4.3 < 0.24);
      }
      if (girlCh.hair) {
        girlCh.hair.setAttribute("transform", `rotate(${(Math.sin(t * 3.1) * 3).toFixed(1)} 0 -230)`);
      }

      const chickBounce = Math.abs(Math.sin(taps.chicken! * Math.PI * 2)) * 46 * taps.chicken!;
      bkSet(chicken, 430, 742 - chickBounce, 0.98, Math.sin(t * 2.6) * 2);
      const peck = Math.sin(t * 1.9) > 0.92 ? Math.sin(t * 22) * 14 : 0;
      chickHead.setAttribute("transform", `rotate(${(peck + Math.sin(t * 3.3) * 5).toFixed(1)} 70 -20)`);
      wing.setAttribute("transform", `rotate(${(-taps.chicken! * Math.sin(t * 16) * 26).toFixed(1)})`);

      if (cheer > 0.5 && bkChance(0.06, dt)) {
        fx.spawn("star", 770 + (Math.random() - 0.5) * 240, 430, 1);
      }
      fx.step(dt);
      bkSyncHotspots(stage, [
        ...numPos.map(([x, y]): [number, number, number, number] => [x - 95, y - 95, 190, 190]),
        [590, 330, 360, 540],
        [300, 540, 280, 330],
      ]);
    },
  };
}
