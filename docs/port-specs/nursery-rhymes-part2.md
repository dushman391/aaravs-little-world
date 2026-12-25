- Rest (p≥.92): lerps to (415,832), rotation →96° (on its side), scale .95, water 0. (Note: code reads `px||430` etc. — px/py persist from previous frame; port should keep explicit state.)
- Tap hop: y −= `|sin(taps.pail·π)|·30·taps.pail`.

**Well**: rope bucket dips `sin(fetchK·π)*52`px during fetch; crank rotates `wellDip*40°` about (0,−104) (+ tap term §2.5).

**Ambient/camera** (runs regardless of p):
- Parallax sway `sway = reduced?0:sin(t*.4)*7`: far layer +0.5·sway, foreground −sway, camera +0.6·sway.
- Clouds drift right at 7/10/13 px/s by index, wrapping over a 1900px cycle: `x=base+((t*(7+i*3))%1900)−200`, if x>1750 subtract 1900.
- Gentle camera push-in toward the well, easing back for the tumble (verbatim):

```js
var focus=seg(p,.05,.42)-seg(p,.55,.9);
var camS=1+focus*.13, fx2=lerp(800,900,focus), fy2=lerp(450,360,focus);
world.setAttribute('transform','translate('+fx2+' '+fy2+') scale('+camS.toFixed(3)+
  ') translate('+(-fx2+sway*.6).toFixed(1)+' '+(-fy2).toFixed(1)+')');
```

  i.e. scale 1→1.13 focused at (900,360) by p=.42, back to 1 by p=.9.
- Celebration particles: sit>.55 → heart at midpoint above heads prob .06/frame; .3<sit<.75 → star near Jack prob .3/frame. (Probabilities are per-frame at ~60fps — a port at a different frame rate should scale by dt·60 to match density; original does not.)

#### 2.4.0 Idle tableau (p=0, not playing)
Children at path bottom (k .02/.05, scale ≈1.0), pail between them, near-empty; walk swings at 12% amplitude with slow bob; **Jill waves**: armR overridden to `rotate(−138+sin(t*4.5)*20)`; blink/head/flame/cloud/parallax all live. This is the resting state before the song is tapped and must read as an invitation, not a frozen frame.

### 2.5 Tap interactions + voice clips

Hotspots (initial % rects; re-glued every frame to the rects at right, 1600×900 coords):

```js
hotspots:[
  {name:'jack',label:'Jack',      x:10,y:45,w:16,h:42},   // → [jx-95, jy-300, 190, 310]
  {name:'jill',label:'Jill',      x:24,y:45,w:16,h:42},   // → [ix-95, iy-310, 190, 320]
  {name:'pail',label:'Pink pail', x:18,y:68,w:13,h:20},   // → [px-70, py-90,  140, 150]
  {name:'well',label:'The well',  x:57,y:4, w:17,h:34}],  // → [905, 10, 270, 330] fixed
tap:function(name){
  taps[name]=1;
  if(name==='jack') spawn('heart',pos.jack.x,pos.jack.y-250,5);
  if(name==='jill') spawn('heart',pos.jill.x,pos.jill.y-260,5);
  if(name==='pail') spawn('drop',pos.pail.x,pos.pail.y-50,12);
  if(name==='well') spawn('drop',1035,190,14);
}
```

Feedback in `update()` (taps decay `−dt*1.4`, ≈0.71s):
- **Jack**: 5 hearts above head; hop `|sin(taps.jack·π)|·46·taps.jack` px; while taps.jack>.15, left arm waves `rotate(−140+sin(t*9)*24)`.
- **Jill**: 5 hearts; same 46px hop; right arm waves `rotate(140+sin(t*9)*24)`.
- **Pail**: 12 water drops; 30px hop (formula §2.4).
- **Well**: 14 drops at (1035,190); rope bucket lifts `−|sin(taps.well·π)|·16·taps.well`, crank adds `taps.well*30°`, whole well bounces up `tapW*.4` (well-wrap y 240−tapW·.4).

**Voice clips: none for Jack and Jill taps.** There are no `jack/jill/pail/well` entries in the host `NAME_CLIPS` table (which covers head/shoulders/…, mary/lamb, farm animals, johnny/papa/sugar/yum, cat/rain) and `buildJackJill`'s `tap` calls no `playName` — taps are purely visual (hearts/drops/hops) and the song keeps singing uninterrupted. The only audio asset is the song segment itself in `assets/voice/rhymes.mp3` (start 31.55s, dur 11.48s, §2.1). A faithful port must not invent name clips for this rhyme; if name clips are ever recorded, they should follow the toolkit duck/pause sequencing in §1.5.

### 2.6 Asset dependencies (by name only)

- `assets/voice/rhymes.mp3` — song sprite (Jack and Jill segment 31.55–43.03s). The scene itself uses **no image assets at all**: every shape is procedural SVG. (Host also preloads `assets/three.min.js` for legacy scenes; book scenes don't need it.)
- No family photos, no book page images, no voice-pack files in this scene.

### 2.7 Porting gotchas

1. Keep the 1600×900 `slice` crop + overscan bleed; don't letterbox.
2. Keep seeded scatter (seed 7) and exact stone/grass/wash counts — density *is* the painterly texture; halving counts reads as flat vector.
3. Displacement filters are expensive on low-end GPUs: Rough applies to far-hill + hill + path groups, Soft to actors/stones. If the target renderer lacks `feTurbulence/feDisplacementMap`, pre-bake the wobble into path geometry (jitter vertices with the same seeded RNG) rather than dropping it, and keep the grain overlay (can be a tiled noise texture, warm brown, .16 opacity).
4. `p` must come from the audio clock, not accumulated dt, or lip/story sync drifts; freeze `p` on stop, hold p=1 tableau at end, idle tableau at p=0-not-playing.
5. Hotspot button order must match `hotspots[]` order; re-glue every frame (÷16, ÷9).
6. Per-frame particle probabilities assume ~60fps; scale by dt if frame rate differs.
7. No on-screen text, no scores/timers, no background music; leaving the place stops song + loop with no leak. Tap targets stay huge and forgiving; wrong/extra taps only ever produce hearts/drops — no losing state. The tumble ends in laughter, never injury.
# Nursery Rhymes port-spec fragment B — Twinkle / Humpty / Buckle / Spider / Teddy / Bus / Head-Shoulders

Source: `~/workspace/ts-spaces/kids-ipad-games/index.html` lines 13247–14412
(Twinkle comment 13247, Humpty 13399, Buckle 13560, Spider 13700, Teddy 13853,
Bus 14024, Head Shoulders 14195; ends before Mary 14413).
Note: lines ~14325–14412 inside that range are NOT a rhyme — they are the
shared `bkAnimal(kind,cls)` / `bkAnimalPose(el,t,excited,walk)` painted-farm-animal
helper for Mary + Old MacDonald (cow/pig/duck/sheep-lamb/horse, head group
`bk-ahead`, tail `bk-atail`, origin at feet). None of the seven rhymes below
call it; port it with the Mary/MacDonald fragment, not this one.

## Art provenance (applies to all seven)

Recreated-original art, in code, as inline SVG strings. The framework comment
immediately above the range states the scenes are painted "in the art language
of Aarav's physical nursery-rhyme book — painterly watercolour/gouache, brush
texture and grain, elongated expressive faces, rounded stone walls, oversized
leaves", with "recreated characters (never pasted book pages), rigged in SVG
and animated through each rhyme, synced to the same singing." There are **no
book-page images, no family photos, and no image assets at all** in these
scenes — every shape below is a hand-authored SVG path/ellipse with the exact
hex fills given. Port by re-drawing/recreating the same compositions; do not
extract or ship book scans.

## Shared framework (defined just above the range, ~12888–13246; needed verbatim)

Canvas/stage: every scene is one inline SVG, `viewBox="0 0 1600 900"`,
`preserveAspectRatio="xMidYMid slice"` (crop-to-fill, landscape), inside a
`.jj-book.bk-book` div. All coordinates below are in that 1600×900 space;
scenes deliberately bleed to x −220…1820 / y −160…1060 so the slice crop never
shows an edge. No on-screen text except Buckle's numerals and Teddy's "Z"s
(and the aria-label `"<label>, painted like the book"`).

```css
.jj-book{position:absolute;inset:0;z-index:3;overflow:hidden;background:#d9edf2}
.jj-book svg{display:block;width:100%;height:100%}
.rhyme-hotspot{position:absolute;z-index:6;border-radius:28px;background:transparent;-webkit-tap-highlight-color:transparent}
.rhyme-hotspot:focus-visible{outline:4px solid #FFD93D;outline-offset:-4px}
```

`bkScene(pfx,label,sky[3],inner)` wraps `inner` in `<g class="bk-world">`,
prepends `bkDefs(pfx,sky)` and appends, over everything, a grain rect
(`filter:url(#<pfx>Grain)`, opacity .16, pointer-events none) and a vignette
stroke rect (`stroke:rgba(120,80,40,.18)`, stroke-width 26). Defs per scene
(prefixes: tw/hu/bu/sp/te/bs/hs):

- `<pfx>Sky` vertical linearGradient: sky[0] @0, sky[1] @.55, sky[2] @1.
- `<pfx>Glow` radialGradient: `#fff6cf` .95 @0, `#ffedb0` .45 @.55, transparent @1.
- `<pfx>Rough` filter: feTurbulence fractalNoise baseFrequency `0.012 0.02`,
  octaves 2, seed 11 → feDisplacementMap scale **13** (wobbly painted edges;
  used on hills/ground).
- `<pfx>Soft` filter: feTurbulence `0.02`, octaves 2, seed 4 → displacement
  scale **5** (used on actors/walls/fences).
- `<pfx>Grain` filter: feTurbulence `0.9`, octaves 2, seed 8 → feColorMatrix
  to brown `0.25 0.18 0.08`, alpha row `0 0 0 0.55 0`.

Timing model — the single most important porting fact. There is **no CSS
animation and no keyframe timeline** in any of these scenes. A rAF loop calls
`api.update(elapsed, dt, progress(), !!current)` every frame:

- `t` = elapsed wall-clock seconds since the Rhymes place opened (keeps
  running when idle; drives all ambient sin() motion, blinking, clouds).
- `dt` = frame delta, capped: `Math.min(.05, …)`.
- `p` = song progress 0–1 = `clamp((audio.currentTime-current.start)/current.dur)`;
  when nothing is playing `p = finalP` (0 before first play / after a fresh
  build, 1 after a song finishes naturally, frozen mid-value if the same
  picture is tapped to stop). Scenes therefore hold their end pose after the
  song, and ambient `t` motion continues.
- `playing` = a song is currently playing.
- `reduced` = `matchMedia('(prefers-reduced-motion: reduce)')`, read once.

Easing primitives (verbatim):

```js
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function lerp(a,b,t){ return a+(b-a)*t; }
function ease(t){ t=clamp(t,0,1); return t*t*(3-2*t); }          // smoothstep
function damp(cur,target,rate,dt){ return lerp(cur,target,1-Math.exp(-rate*dt)); }
function bkSeg(p,a,b){ return ease(clamp((p-a)/(b-a),0,1)); }     // eased p-window
function bkRng(seed){ var s=seed||7;
  return function(a,b){ s=(s*16807)%2147483647; return a+(s-1)/2147483646*(b-a); }; }
```

So every "synced to the song" motion is `bkSeg(p,a,b)` — smoothstep in/out
across a fraction-of-song window — or a direct `ease()` of a phase fraction.
Ambient motion is `Math.sin(t*freq+phase)*amp`. Tap reactions are a scalar
set to 1 on tap and decayed linearly per frame (`Math.max(0,x-dt*rate)`),
shaped with `Math.abs(Math.sin(x*Math.PI))` (one hump) or
`Math.abs(Math.sin(x*Math.PI*2))` (two humps) times amplitude times `x`.

Rig primitives (verbatim essentials):

```js
function bkSet(el,x,y,scale,rot,flip){   // place a group; flip mirrors x-scale
  el.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+(rot||0).toFixed(1)+
    ') scale('+((flip?-1:1)*scale).toFixed(3)+' '+scale.toFixed(3)+')');
}
function bkPose(ch,o){  // bkKid rig: origin at hips, feet ≈ +112, head top ≈ −285;
  o=o||{};              // arm/leg angles = degrees out from hanging down
  ch.legL.setAttribute('transform','translate(-19 -94) rotate('+(o.legL||0).toFixed(1)+')');
  ch.legR.setAttribute('transform','translate(19 -94) rotate('+(o.legR||0).toFixed(1)+')');
  ch.armL.setAttribute('transform','translate(-42 -146) rotate('+(o.armL||0).toFixed(1)+')');
  ch.armR.setAttribute('transform','translate(42 -146) rotate('+(-(o.armR||0)).toFixed(1)+')');
  if(ch.upper) ch.upper.setAttribute('transform','rotate('+(o.bend||0).toFixed(1)+' 0 -94)');
  if(ch.head)  ch.head.setAttribute('transform','rotate('+(o.head||0).toFixed(1)+' 0 -190)');
}
function bkExpr(ch,mode,blink){  // mode: smile|sad|o|laugh; laugh or blink shuts eyes
  ch.smile.style.display=mode==='smile'?'':'none';
  ch.sad.style.display=mode==='sad'?'':'none';
  ch.mouthO.style.display=mode==='o'?'':'none';
  ch.laugh.style.display=mode==='laugh'?'':'none';
  var shut=mode==='laugh'||blink;
  ch.eyes.style.display=shut?'none':'';
  ch.eyesShut.style.display=shut?'':'none';
}
function bkSyncHotspots(spots){  // spots: [x,y,w,h] in 1600×900, applied every frame
  var btns=stage.querySelectorAll('.rhyme-hotspot');
  for(var b=0;b<btns.length&&b<spots.length;b++){
    if(!spots[b]) continue;
    btns[b].style.left=(spots[b][0]/16)+'%';  btns[b].style.top=(spots[b][1]/9)+'%';
    btns[b].style.width=(spots[b][2]/16)+'%'; btns[b].style.height=(spots[b][3]/9)+'%';
  }
}
```

`bkKid(o)` — the shared rigged child (all human characters below). Options:
`cls, skin, skinD, hair, hairD, hairStyle` (`cap` swoop default / `spiky` /
`curly` 7 circles / `pigtails` with `#d92b20` ties / `bun` / `long` / `flame`),
`shirt, shirtD, stripes, check, overall, patch, buttons, bowtie, dress, trim,
socks, pants, pantsD, legCol, legColD, shoes, shoesD, sleeve, sleeveD, hat`
(raw SVG string), `mustache`. Structure: shadow ellipse (0,112) rx72 ry15
`rgba(50,60,30,.32)`; legs (stroke-width 27, shoe path + `#fff3e2` sole +
white lace strokes; socks `#fff6ea`); `<g class="bk-upper">` containing arms
(stroke-width 24, hand r15), torso (shirt path `M-46 -158 q46 -16 92 0 l6 128
q-52 14 -104 0z`, collar band shirtD; or dress trapezoid with trim band), and
`<g class="bk-head">`: elongated face path `M-44 -196 q-4 -66 44 -72 q50 4 48
66 q-2 44 -26 60 q-22 14 -44 0 q-20 -16 -22 -54z` in skin, hair, hat, then
`bkFace(skinD)`: big ear (47,−196) rx15 ry21, small ear (−46,−194), oval eyes
(±17,−212) rx5.5 ry10 `#2b1c12`, shut-eye arcs, brows `rgba(70,40,25,.75)`,
big nose stroke `rgba(160,90,55,.8)` w6, cheeks `rgba(244,130,110,.55/.5)`,
four mouths (smile/sad stroke `#8a3b2e` w6; `o` ellipse `#7e2a2a`+tongue
`#e06a7a`; laugh open mouth `#7e2a2a`, tongue `#e06a7a`, teeth `#fff8ee`).

Paint helpers: `bkWash(rr,n,x0,x1,y0,y1,cols,wMin,wMax,op)` seeded horizontal
brush strokes; `bkGrass(rr,n,x0,x1,y0,y1,cols?)` default greens
`['#7fae2e','#93c23a','#6d9c26','#a9cf4a','#5d8a20']`; `bkPine(x,y,s,colA,colB)`
4-tier pine; `bkFlower(x,y,s,petal)` 5 petals + `#f7b731` centre;
`bkLeaf(x,y,s,rot,colA,colB)` oversized foreground leaf; `bkCloud(x,y,s,fill?)`
4 ellipses, class `bk-cloud`; `bkStarPath(r)` 5-point star, inner radius .48r;
`bkStoneWall(rr,x,y,w,h,cols,sw,sh)` rows of jittered ellipses (rx .42–.52·sw,
ry .4–.5·sh, random colour from cols, cream top highlight
`rgba(255,244,220,.5)`) over a base rect of the last colour;
`bkRainLines(rr,n,cls)` slanted strokes `#cfe8f7`.

Particles `bkParticles(fxEl)` — `spawn(kind,x,y,n)`, `step(dt)`:
heart path `M0 10 C-16 -8 -34 4 0 30 C34 4 16 -8 0 10Z` fill alternating
`#f06292/#e91e8c`; star `bkStarPath(15)` `#f7b731`; note path fill alternating
`#7a4a8e/#e4573d`; drop circle r 5–11 `#4fc3f7`. Each particle: start
x±40, y±15, vx ±70, vy −(90…250), life max .9–1.6s, scale .7–1.5, rot ±25
then +40°/s, opacity 1−life/max. Gravity: heart/note vy −= 60·dt (float up),
star/drop vy += 520·dt (fall).

Hotspots/taps: each builder returns `{scene:null, hotspots:[{name,label,x,y,w,h}…],
tap(name), update(t,dt,p,playing)}`. Hotspots become transparent
`<button class="rhyme-hotspot" aria-label=label>` positioned in %; the initial
x/y/w/h (%) is immediately overridden every frame by `bkSyncHotspots([...])`
with 1600×900 rects in the same order — port the per-frame rects, they are the
real tap targets (several follow the moving character). Taps work whether or
not the song is playing and **never interrupt/pause the song** in these seven,
with the one audio exception in Head Shoulders (below). In Twinkle, Humpty,
Buckle, Spider, Teddy and Bus the tap handlers contain **no voice/sound call
at all** — visual reaction + particles only (verified: the only
`playName/sequenced*/animalSound/say` call in lines 13247–14412 is
Head Shoulders' `playName(name)`).

Audio assets (names only): one sprite, `assets/voice/rhymes.mp3`, played on
two Audio elements (song + name clips). Song segments for this fragment
(id: start s / duration s in sprite): `twinkle` 0.00/16.68, `humpty`
17.58/13.08, `buckle` 43.93/13.68, `spider` 58.51/16.93, `teddy` 76.76/24.55,
`bus` 102.21/42.00, `headshoulders` 145.11/29.00. Name clips (Head Shoulders
only, below): `head, shoulders, knees, toes, eyes, ears, mouth, nose` in the
same sprite. No other audio asset; no SFX. (`assets/three.min.js` is loaded by
the place but these book scenes bypass WebGL entirely — `scene:null`.) Fonts:
system stacks only — `'Comic Sans MS','Chalkboard SE','Segoe Print',cursive`
(Buckle numerals, Teddy Zzz).

Seconds below = p × that rhyme's duration, for orientation; the code keys
everything off p, so port p-windows, not seconds.

---

## 1. Twinkle, Twinkle, Little Star — `bkTwinkle()`, seed 21, sky `['#16265c','#243a75','#3a5a86']`, 16.68s

### Scene composition (back → front)
1. Sky rect (−220,−160,2040×1220) `url(#twSky)`; wash 14 strokes
   `['#2c4a8a','#1d3468','#3a5a9e']` w26–60 op .35, y 0–420.
2. 110 small stars `bk-tw`: seeded x −60…1660, y −30…560, r 2.5–7, fill
   `#ffe9a8` (3/4) / `#ffffff` (1/4), opacity .85 base.
3. 5 big smiling stars `bk-bigstar` at [1050,190,r64] [1310,330,46]
   [880,110,40] [1450,140,52] [760,300,34]: glow circle r·2.6 `url(#twGlow)`,
   outer star `#f6b93b`, inner star (·.72) `#ffd93d`, eyes r·.09 `#5b4a1f`,
   smile stroke `#5b4a1f` w r·.09.
4. Shooting star `bk-shoot` (initial opacity 0): trail `M0 0 L-190 62` white
   w7 + white star r20.
5. Crescent moon `bk-moon` at (150,150): glow r150, crescent `#f7ead0`,
   craters `#e3d2ae` r13/r9. Static (never moved in update).
6. Two rough-filter hill silhouettes: `#1d3352` (crest ≈y610–780), `#16283f`
   (crest ≈y720–880).
7. 4 pines: (120,760,1.1) (1470,780,1.25) `#22355c/#1a2a4a`; (1330,820,.9)
   (260,830,.85) `#1d2f52/#16253f`.
8. Stone house `bk-house` (left-centre): soft-filter stone wall
   `bkStoneWall(rr,330,300,560,560,['#9a8468','#8a7358','#ab9678','#7a6448','#6d5a42'],86,64)`;
   roof `#8a3a2e` with ridge stroke `#c25a44` w14; arched window x470–750,
   y300–640 fill `#f7c948`, frame stroke `#6d4a2b` w26, mullions `#8a5a34`
   w16 (horizontal y470, vertical x610), inner light pane `#ffd95e` op .8;
   open shutter at translate(770,320) rotate(24), 118×300 `#b3542e` with
   `#8a3a2e` panels; sill rect (440,632,340×34) `#8a7358`; warm glow circle
   (610,470) r330 `url(#twGlow)` op .55.
9. Actors group (soft filter): boy (below), then white dog `bk-dog`.
10. Foreground branch `bk-branch`: stroke `#8a5a34` w30 from (1620,900) curving
    to (1060,540), two twigs `#96683a` w16; 46 blue leaves `bk-blueleaves`
    (seed 99) ellipses rx16–30 ry11–19 along the branch line
    (x 1020–1600, y = 900−(x−1020)·.62 ±), fill `#7fb8d9` (2/3) / `#a8d4ea`,
    op .9, rotated ±50°.
11. Owl `bk-owl` on the branch; `bk-fx` particle layer; foreground grass
    80 blades, dark greens `['#2c4a3a','#35543f','#243f31']`, y800–940.
    (Plus shared grain + vignette over all.)

### Characters
- Boy `bkKid`: skin `#f6c391/#eaa878`, hair `spiky` `#3a2417/#5d3a24`, shirt
  `#c22e3a/#a32430`, pants `#3c4a7a`, shoes `#d92b20`. Placed (600,742)
  scale .92 — i.e. standing in/behind the window, feet below the sill line,
  leaning out.
- White dog (origin centre body): body ellipse rx62 ry44 `#fbf7ec`, patch
  `#f0e6d2`, legs stroke `#f4efe4` w19, head circle (56,−38) r38 `#fbf7ec`,
  ear `#e8dcc2`, muzzle `#f4efe4`, nose `#37423c`, eye `#2b1c12`, tongue
  `bk-dogtongue` `#f28ba8`, collar stroke `#c22e3a` w11, tail `bk-dogtail`
  stroke `#f4efe4` w17. Placed (812,606) scale .95 (on the sill, right of boy).
- Owl: body `#c99a5e` with `#b98a4e` side shade, belly arcs `#a5763f`;
  head group `bk-owlhead`: ear tufts `#a5763f`, face ellipse rx56 ry50
  `#e8cfa0`, eye whites r21, irises `bk-owleyes` `#7fb8d9` r11, pupils
  `#1d2a3a` r5.5, beak `#e8873a`, feet stroke `#e8873a` w9. Placed (1245,668)
  scale .98.

### Animation timeline
Ambient (t-driven, also when idle): small stars twinkle opacity
`(.55+.45·sin(t·2.3+phase))·.9` (fixed .75·.9 if reduced); big stars bob
y ±7 (`sin(t·.8+i)`), rotate ±8° (`sin(t·.7+i)`), pulse scale
`1+sin(t·2.1+i·1.37)·.09` (0 if reduced); shooting star every 9s cycle:
visible first 16% (1.44s) travelling (1400,90)→(350,390), opacity
`sin(k·π)·.95`, suppressed if reduced; boy sway y `sin(t·1.7)·3`, rot
`sin(t·1.2)·1.6°`, armL `38+sin(t·2)·5`, head base −6+`sin(t·1.5)·3`,
blink when `(t%3.9)` in (.12,.24); dog y `sin(t·2.4)·3`, rot `sin(t·2.1)·2.5°`,
tail wag `rotate(sin(t·7)·20°)` about (−52,6); owl head
`rotate(sin(t·.9)·13°)` about (0,−96), pupils x `sin(t·.6)·4`.

Song-synced (p): boy points up at the star — `point = bkSeg(p,.34,.44) −
bkSeg(p,.72,.84)` (≈5.7–7.3s raise, hold, 12.0–14.0s lower; smoothstep both
ends). While pointing: armR lerps 38°→148° by `point` (only when `playing`;
idle armR stays 38), bend 6→9, head tilts −6→−16. Expression `smile`, switching
to `laugh` at p>.85 (≈14.2s, final line). Nothing else is p-driven — stars,
dog, owl are purely ambient.

```js
var point=bkSeg(p,.34,.44)-bkSeg(p,.72,.84);
var tapB=Math.abs(Math.sin(taps.boy*Math.PI))*26*taps.boy;
bkSet(boyCh.el,600,742-tapB+Math.sin(t*1.7)*3,.92,Math.sin(t*1.2)*1.6);
bkPose(boyCh,{legL:14,legR:-14,bend:6+point*3,
  armL:38+Math.sin(t*2)*5,
  armR:playing?lerp(38,148,point):38,
  head:-6-point*10+Math.sin(t*1.5)*3});
if(taps.boy>.15) bkPose(boyCh,{legL:14,legR:-14,bend:6,armL:38,armR:150+Math.sin(t*9)*22,head:-4});
bkExpr(boyCh,p>.85?'laugh':'smile',(t%3.9)>.12&&(t%3.9)<.24);
var cycle=(t%9)/9;
if(cycle<.16&&!reduced){ var k=cycle/.16;
  shoot.setAttribute('transform','translate('+(1400-k*1050).toFixed(0)+' '+(90+k*300).toFixed(0)+')');
  shoot.setAttribute('opacity',(Math.sin(k*Math.PI)*.95).toFixed(2));
}else shoot.setAttribute('opacity','0');
```

### Tap interactions (no voice/sound — visual only; song keeps playing)
Tap scalars decay `dt*1.2` (≈0.83s). Hotspot rects per frame:
`[[940,60,300,280],[470,300,290,380],[700,500,240,190],[1130,460,260,300]]`.
- `star` "Little star": 10 star particles at (1050,190); biggest star scale
  += `taps.star*.35` (decaying swell).
- `boy` "Boy at the window": 5 hearts at (610,330); boy hops up to 26px
  (`|sin(taps.boy·π)|·26·taps.boy`) and while `taps.boy>.15` waves:
  armR `150+sin(t·9)·22`, head −4 (overrides pointing pose).
- `dog` "White dog": 5 hearts at (800,540); dog double-bounce up to 44px
  (`|sin(taps.dog·π·2)|·44·taps.dog`).
- `owl` "Owl": 4 note particles at (1240,470); owl double-bounce up to 30px.

---

## 2. Humpty Dumpty — `bkHumpty()`, seed 31, sky `['#a8d4ea','#d9edf2','#f2f3da']`, 13.08s

### Scene composition (back → front)
1. Sky `url(#huSky)`; sun glow circle (1380,130) r260 `url(#huGlow)`; wash 12
   `['#ffffff','#e6f2f4','#f4f6e8']` op .22; clouds (330,130,1) (1150,95,.8)
   op .92 (drift, below).
2. Back hill rough `#a9c62e` (crest ≈y600–700); wash 26 greens
   `['#cfe35a','#9cc733','#b7d63f']` op .4, y640–900.
3. Horse head `bk-horse` and soldier (both BEHIND the wall, peeking over it).
4. The great colourful stone wall `bk-wall` (soft filter):
   `bkStoneWall(rr,-60,470,1720,300,['#c94f42','#3e7cb1','#57b84b','#f6b93b','#9b59b6','#e5638c','#d9b87e','#8a7358'],150,104)`
   — big stones 150×104 in red/blue/green/yellow/purple/pink/tan; coping
   rect (−60,452,1720×34) `#a87c4c` with `#c49a63` top strip. Wall top ≈y452.
5. Front hill rough `#93c23a` (crest ≈y760–895); grass 170; flowers
   (180,905,1.2,`#e91e8c`) (1420,915,1.15,`#f06292`) (1240,880,.85,`#ff8a3d`).
6. Actors (soft): Humpty, his hat `bk-hat`, dizzy stars `bk-dizzy` (3 stars
   r17 `#f7b731`, opacity 0). `bk-fx`; foreground leaves (−30,1030,1.15,−18°)
   and (1620,1015,1.4,18°) `#3e8a2e/#2c6b20`.

### Characters
- Humpty `bk-humpty` (origin centre egg; scale 1.02): egg body path
  `M0 -238 q96 8 118 108 q20 96 -34 164 q-42 52 -84 52 q-42 0 -84 -52 q-54 -68 -34 -164 q22 -100 118 -108z`
  fill `#f7d774`, highlight `#fbe3a1`, shade `#eec25a`; crack `bk-crack`
  polyline stroke `#8a6a3a` w7, opacity 0 until landed; blue trouser band
  `#3c4a7a` at y34–78; red bowtie `#d92b20` knot `#b71c12` with white dots;
  face = `bkFace('#eaa878')` scaled 1.25 at (0,44) in `bk-hface` (same
  smile/sad/o/laugh + blink rig); arms `bk-harmL/R` skin `#f6c391/#eaa878`
  w30, white sleeves `#eef2f5/#e2e9ef`, hands r19; legs `bk-hlegL/R` strokes
  `#3c4a7a/#2f3a63` w40, red shoes `#d92b20/#c22418`, soles `#fff3e2`;
  shadow `bk-hshadow` (0,196) rx120 ry20.
- Hat `bk-hat` (separate group, scale .95): brim ellipse rx86 ry20 `#c98a3a`,
  crown `#e0a44a`, band `#5d4632`, highlight stroke `#f4c87a`.
- King's horse (head/neck only, scale 1.05): white `#f4f1ea`, black mane
  `#33302e/#26231f`, oval eyes `#2b1c12`, muzzle `#e8e2d4`, nostrils
  `#8a7a68`, big grin mouth `#7e2a2a` with teeth `#fff8ee` + `#d8cfc0` tooth
  lines, bridle stroke `#8a5a34` w15 with `#f7b731` studs. Starts (330,318).
- King's man: `bkKid` skin `#f2c29b/#e5a878`, hair `cap` `#c94a08/#e8873a`,
  red uniform shirt `#c22e3a/#a32430` with white `buttons`, pants
  `#2c3a63/#22304f`, shoes `#33302e`, orange `mustache:'#c94a08'`, black cap
  hat SVG (`#26231f` crown, `#171512` brim, `#f7b731` badge). Scale .86,
  stands ON the wall (feet ≈y436+96·.86) starting x1230.

### Animation timeline (the fall is the centrepiece)
Ambient: clouds drift x = base+((t·(8+i·4))%1900)−200, wrap −1900 past 1750,
y 130/95, scales 1/.8. Humpty wobbles on the wall even idle (see wobble).
Blink periods: Humpty 4.1s, soldier 3.6s (shut window .12s).

Song-synced (p; ≈seconds of 13.08):
- p 0–.52 (0–6.8s): sits on wall at hy=300 (egg centre; feet/shadow ≈y500,
  straddling coping), wobbling. Wobble amplitude grows p .40–.52
  (+.05·bkSeg(p,.4,.52)) — anticipation before "had a great fall".
- `fall=bkSeg(p,.52,.65)` (6.8–8.5s, smoothstep): hy lerps 300→668 by
  **fall²** (accelerating drop) minus bounce `|sin(fall·π·2.2)|·46·(1−fall)`
  (two diminishing bounces during the fall); hx 800→840 plus wobble sway
  `sin(wobble·.017)·60`; rotation wobble + fall·26° + `sin(t·3)·2·fall`
  (lands tilted ≈26°); arms flail `sin(t·17)·46°` while 0<fall<1 (else gentle
  `sin(t·2.2)·8`), arm base ±24° + fall·30° splay; legs scissor
  `sin(t·3.1)·5 ∓ fall·16°`; shadow opacity .3 mid-fall, .9 otherwise;
  face `o` while falling; crack fades in fall>.85.
- Landed, `dazed = fall>=1 && rescue<.55`: face `sad`, 3 dizzy stars orbit
  head: angle `t·2.6+i·2.09`, pos (hx+cos·120, hy−250+sin·30), spin t·120+i·40.
- Hat: `hatFly=bkSeg(p,.54,.72)` (7.1–9.4s): from head (hx+8,hy−238; pinned
  hy−264 while fall=0) to (1120,806) with parabolic arc
  `−sin(hatFly·π)·190` height, y eased by hatFly², rotation hatFly·300° +
  wobble·.6 (nearly a full tumble, lands beside him right).
- Rescue `rescue=bkSeg(p,.70,.94)` (9.2–12.3s): Humpty lift-bounces
  `|sin(t·3.2)|·22·rescue·(1−rescue·.4)` (being helped up; stays seated on
  ground, hy base 668); face `laugh` once rescue>.55 (also laugh at p=0 idle
  start, else smile); hearts spawn at (hx,hy−230) with prob .05/frame while
  rescue>.55.
- Horse `horseIn=bkSeg(p,.66,.86)`: leans in (330,318)→(470,342), rot 0→7°,
  plus ambient y `sin(t·2.3)·4`.
- Soldier `march=bkSeg(p,.66,.90)`: marches along wall x 1230→1060, y436 with
  step bounce `|sin(t·7)|·10` only mid-march; pose: `bkWalkPose(t,1)`
  (legs ±sin(t·7.2)·30, arms counter-swing ∓sin(t·7.2)·24) while marching;
  after (rescue>0) cheering pose armL `118+sin(t·3.2)·16`, armR 96, bend −6,
  head 6; before, idle arm sway `14±sin(t·2)·5`. Face laugh rescue>.5.

```js
var fall=bkSeg(p,.52,.65), rescue=bkSeg(p,.70,.94);
var wobbleAmp=(1-fall)*(.05+impulse*.13)+bkSeg(p,.4,.52)*.05*(1-fall);
var wobble=reduced?0:Math.sin(t*2.35)*wobbleAmp*57+Math.sin(t*5.1)*impulse*3;
var bounce=fall>0&&fall<1?Math.abs(Math.sin(fall*Math.PI*2.2))*46*(1-fall):0;
var lift=rescue>0?Math.abs(Math.sin(t*3.2))*22*rescue*(1-rescue*.4):0;
var hx=800+Math.sin(wobble*.017)*60+fall*40;
var hy=lerp(300,668,fall*fall)-bounce-lift;
var hrot=wobble+fall*26+Math.sin(t*3)*2*fall;
bkSet(humpty,hx,hy,1.02,hrot);
var flail=fall>0&&fall<1?Math.sin(t*17)*46:Math.sin(t*2.2)*8;
q('.bk-harmL').setAttribute('transform','translate(-104 -66) rotate('+(24+flail+fall*30).toFixed(1)+')');
q('.bk-harmR').setAttribute('transform','translate(104 -66) rotate('+(-24-flail-fall*30).toFixed(1)+')');
crack.setAttribute('opacity',fall>.85?((fall-.85)/.15).toFixed(2):'0');
bkExpr(hFace,fall>0&&fall<1?'o':(dazed?'sad':(rescue>.55||p===0?'laugh':'smile')),(t%4.1)>.12&&(t%4.1)<.24);
var hatFly=bkSeg(p,.54,.72);
var hatX=lerp(hx+8,1120,hatFly), hatY=lerp(hy-238,806,hatFly*hatFly)-Math.sin(hatFly*Math.PI)*190;
if(fall===0){ hatX=hx+8; hatY=hy-264; }
bkSet(hat,hatX,hatY,.95,hatFly*300+wobble*.6);
```

Idle/end states: p=0 → on wall wobbling, laughing. p=1 (song done) → seated
on ground tilted, crack visible, hat at (1120,806), horse leaned in, soldier
cheering, hearts still spawning (rescue>.55 check has no playing gate).

### Tap interactions (no voice/sound; song keeps playing)
Decay: taps `dt*1.2`, `impulse` `dt*.8`. Hotspots per frame:
`[[hx-170,hy-280,340,520],[380,470,840,300],[190,220,320,320],[solX-130,80,260,400]]`
(Humpty + soldier targets follow them).
- `humpty`: `impulse=min(1.6,impulse+1)` — wobble amplitude += impulse·.13
  (×57° ≈ +7.4°/tap, stacking to 1.6) plus fast jitter `sin(t·5.1)·impulse·3°`;
  5 hearts at (800,300). Works pre-fall (rock him) and is damped by (1−fall).
- `wall` "Wall": wall shakes x `sin(t·22)·5·taps.wall`; 6 stars at (800,620).
- `horse` "King's horse": double-bounce 36px; 5 hearts at (330,330).
- `soldier` "King's man": while taps.soldier>.12, waves armR
  `152+sin(t·9)·10`, head −4 (overrides march/cheer); 6 stars at (1230,300).

---

## 3. One, Two, Buckle My Shoe — `bkBuckle()`, seed 41, sky `['#bfe3f2','#e8f2e4','#fdf3d8']`, 13.68s

### Scene composition (back → front)
1. Sky `url(#buSky)`; glow (180,120) r240; wash 10 white op .25; one cloud
   (1250,110,.85) op .9 (drifts).
2. Red-leaf tree right: trunk/branches `#7a4a2b` (base 1470,660, crown to
   y≈300); 60 red leaves `bk-redleaves` (seed 77) ellipses rx17–32 ry12–20,
   x1180–1680, y −40…330−|x−1450|·.18, fill `#d92b20` (2/3) / `#e85d10`, op .92.
3. Pink picket fence (soft): pickets every 118px from x−40, tops y≈404–430,
   alternating `#e5638c/#d6336c`, rails `#c2255c` at y470 and y566 (h34).
4. Ground rough `#a9c62e` (crest ≈y600–710); wash 26 greens op .4; grass 170;
   dirt patch ellipse (760,856) rx330 ry42 `#e3c493` op .8 + `#c49a63` strokes.
5. Ten painted numerals `bk-num` (see below) — in front of fence/ground,
   behind actors.
6. Actors (soft): girl, white chicken, sticks (3 strokes `#b3542e` w11 around
   (1010–1150,866–902) — "sticks" from the rhyme), stones ellipses
   (1220,872) rx58 ry34 `#6d6a72` and (420,896) rx40 ry24 `#7a776f`.
7. `bk-fx`; flowers (150,910,1.15,`#e91e8c`) (1450,905,1.05,`#f06292`);
   foreground leaf (−24,1030,1,−16°) `#3e8a2e/#2c6b20`.

Numerals: positions `[[190,190],[400,130],[610,185],[820,125],[1030,185],
[1240,130],[1450,190],[300,350],[800,330],[1300,350]]` (1–7 top arc, 8/9/10
second row), colours `['#3a2a6e','#d92b20','#57b84b','#7a4a8e','#e8873a',
'#3e7cb1','#e91e8c','#2e8b96','#c94a08','#5d9426']`, `<text>` font-size 118,
weight 900, Comic Sans stack, centred, static tilt ±5° alternating, each with
glow circle `bk-numglow` r86 `url(#buGlow)` opacity 0. (Only on-screen text
in the seven besides Teddy's Z.)

### Characters
- Girl `bkKid`: skin `#f2b98a/#e5a878`, hair `pigtails` `#3a2417/#5d3a24`
  (red `#d92b20` ties from rig), shirt `#d9a441/#c48f2e` with `check:'#8a5a1e'`
  plaid, `overall:'#2c5a9e'` with yellow `patch`, pants/legs
  `#2c5a9e/#234a82`, big red shoes `#d92b20/#c22418`, cowboy hat SVG: brim
  `#a86832`, crown `#c98a3a`, band `#7a4a2b`, highlight `#e8b96a`.
  Placed (770,800→742) scale 1.06.
- White chicken `bk-chicken` (430,742) scale .98: body ellipse rx84 ry70
  `#fbf7ec`, shade `#f0e6d2`, tail feathers `#e8e2d4`, wing `bk-wing`
  `#efe6d4`, head group `bk-chickhead` (comb + wattle `#d92b20`, beak
  `#f7b731`, eye `#2b1c12`), legs/feet stroke `#e8873a`.

### Animation timeline
Song-synced numerals — the counting is the sync: `upto=p*10`; numeral n is
**active** while `n-.55 ≤ upto < n+.75` (a 1.3-number window ≈1.78s, centred
slightly after its count), **done** after. Active: lift 34px, scale 1.22,
glow opacity .95, wobble rotate `sin(t·1.4+i)·7°`. Done: lift 10px, scale 1,
no glow. Upcoming: lift 0. All numerals bob y `sin(t·1.6+i·1.3)·6` and idle
rotate ±3°. Note the scale/lift changes are **step changes** when active
flips (no easing on s/lift themselves) — only the bob/wobble smooths it;
port faithfully or it will feel different. At p=0 none active (upto=0 <
1−.55); numeral 1 activates at p=.045 (≈0.6s), 10 done by p=1 (upto=10 <
10.75, so 10 is still "active" at song end).

Girl: kneeling tying pose for most of the song — legs legL 40 / legR −56
(one knee up), bend `13+sin(t·4.6)·3`, arms reaching down-forward
armL `−26+sin(t·4.6)·13`, armR `−22−sin(t·4.6)·13` (alternating lace-pull at
4.6 rad/s), head 14+`sin(t·2.2)·3` (looking down at shoe), smile, blink 4.3s,
hair sway `rotate(sin(t·3.1)·3°)` about (0,−230). Base y=800 (kneeling low).
Finale `cheer=bkSeg(p,.93,1)` (≈12.7–13.68s, smoothstep): rises y 800→742;
once cheer>.4 (or tapped) switches to standing cheer: legs ±12, bend −4,
arms up armL/R `148±sin(t·7)·18` (alternating wave), head −5, `laugh`.
Star particles spawn above her (770±120,430) prob .06/frame while cheer>.5.

Chicken ambient: rot `sin(t·2.6)·2°`, head `rotate(peck+sin(t·3.3)·5°)` about
(70,−20) where peck is a sharp jab: when `sin(t·1.9)>.92`,
`peck=sin(t·22)·14` (brief rapid pecks), else 0. Cloud drifts
x=1250+((t·9)%1900)−200 wrap.

```js
var upto=p*10, activeN=0;
numEls.forEach(function(el,i){
  numTaps[i]=Math.max(0,numTaps[i]-dt*1.25);
  var n=i+1, active=upto>=n-.55&&upto<n+.75, done=upto>=n+.75;
  if(active) activeN=n;
  var lift=(active?34:done?10:0)+Math.abs(Math.sin(numTaps[i]*Math.PI))*52*numTaps[i];
  var s=active?1.22:1;
  el.setAttribute('transform','translate('+numPos[i][0]+' '+(numPos[i][1]-lift+Math.sin(t*1.6+i*1.3)*6).toFixed(1)+
    ') rotate('+(Math.sin(t*1.4+i)*(active?7:3)).toFixed(1)+') scale('+s.toFixed(3)+')');
  el.querySelector('.bk-numglow').setAttribute('opacity',active?.95:(numTaps[i]*.8).toFixed(2));
});
var cheer=bkSeg(p,.93,1);
var tapG=Math.abs(Math.sin(taps.girl*Math.PI))*40*taps.girl;
var gy=lerp(800,742,cheer)-tapG;
bkSet(girlCh.el,770,gy,1.06,0);
if(cheer>.4||taps.girl>.15){
  bkPose(girlCh,{legL:12,legR:-12,bend:-4,
    armL:148+Math.sin(t*7)*18,armR:148-Math.sin(t*7)*18,head:-5});
  bkExpr(girlCh,'laugh',false);
}else{
  var tie=Math.sin(t*4.6);
  bkPose(girlCh,{legL:40,legR:-56,bend:13+tie*3,
    armL:-26+tie*13,armR:-22-tie*13,head:14+Math.sin(t*2.2)*3});
  bkExpr(girlCh,activeN?'smile':'smile',(t%4.3)>.12&&(t%4.3)<.24);
}
```

### Tap interactions (no voice/sound — numbers do NOT speak; song keeps playing)
Decay: girl `dt*1.2`, chicken `dt*1.1`, numerals `dt*1.25`. Hotspots per
frame: each numeral `[x-95,y-95,190,190]`, then girl `[590,330,360,540]`,
chicken `[300,540,280,330]` (12 targets; numeral targets overlap the girl's —
order matters, numerals first in DOM).
- `num1`…`num10` "Number N": numeral hops extra lift
  `|sin(numTaps·π)|·52·numTaps`, glow opacity `numTaps*.8`, 6 star particles
  at its position.
- `girl` "Girl tying her shoe": hop 40px + cheer pose while taps.girl>.15
  (arms up, laugh); 5 hearts at (760,430).
- `chicken`: double-bounce 46px, wing flap `rotate(−taps.chicken·sin(t·16)·26°)`;
  4 note particles at (430,560).

---

## 4. Itsy-Bitsy Spider — `bkSpider()`, seed 53, sky `['#a8d4ea','#d9edf2','#eef3da']`, 16.93s

### Scene composition (back → front)
1. Sky `url(#spSky)`; sun `bk-sun` (1340,170 initial): glow r230, rays group
   `bk-sunrays` (8 rays r92→126, stroke `#f7b731` w13), face circles r72
   `#ffd93d` / r58 `#ffe08a`, eyes/smile `#8a5a1e`, cheeks
   `rgba(244,130,110,.6)`; wash 10 white op .22 (x500–1500).
2. Rain cloud `bk-raincloud` op .96: three `bkCloud`s (0,0,1.5,`#8fa3b8`),
   (−160,26,1.1,`#7d93ab`), (170,30,1.15,`#9db2c6`) — positioned by update.
3. Rainbow `bk-rainbow` opacity 0: 4 arcs centred (880,760) radii 640/595/550/
   505, stroke-width 30, `#e4573d/#f7b731/#57b84b/#3e7cb1`.
4. Red stone wall + house edge left (soft): `bkStoneWall(rr,-80,-40,470,760,
   ['#c94f42','#b8432f','#d95f4a','#a83a2a','#8f3122'],128,104)`; roof slab
   `#8a3a2e` with `#c25a44` ridge stroke across top-left.
5. Ground rough `#a9c62e` (crest ≈y650–800); wash 24 greens op .4.
6. Great grey waterspout `bk-spout`: vertical pipe x470–620 from y−60 to
   elbow curving right/down to outlet (560–760,806); body `#9aa3ad`, light
   side `#b6bec7`, shade `#7d8791`, bands stroke `#6d767f` w17 at y120/330/520
   with `#c9d1d9` highlights; outlet ellipses `#5d666f` / inner `#333a42`;
   water `bk-spoutwater` `#29b6f6` opacity 0 (fades in with rain).
7. Puddle ellipse (760,856) rx270 ry42 `#7fd4f7` op .55; ripples
   `bk-ripples` 4 ellipses stroke `#b3e5fc` w6; grass 180 (x380–1600);
   3 tall grass strokes `#7fb069` w17 op .8 right of spout; flowers
   (1180,900,1.05,`#e91e8c`) (1360,880,.85,`#f06292`) (500,915,.9,`#ff8a3d`).
8. Rain layer `bk-rainlayer` opacity 0: `bkRainLines(rr,120)` (scrolls).
9. Actors (soft): silk thread `bk-thread` white w4 op .75; spider; splash
   `bk-splash` opacity 0 (16 drops `#4fc3f7` in an arc + crown path `#29b6f6`
   op .9). `bk-fx`; foreground leaves (1620,1020,1.35,18°) `#3e8a2e/#2c6b20`
   and (1460,1040,1,−14°) `#57ad3e/#3c852c`.

### Character
Spider `bk-spider` scale 1, x≈818 (right of the spout, climbing beside it —
not inside the pipe): 8 legs `bk-spleg` stroke `#5d4037` w17, roots
(±74, −46/−12/22/56), upper pairs reaching up-out, lower down-out; round body
r88 `#6d4c41`, highlight `#8a6552`, shade `#5d4037`; big eye whites
(±30,−24) rx21 ry28, pupils `bk-speyes` `#2b1c12` r11 with white glints r4;
smile `bk-spmouth-smile` stroke `#3e2723` w8 / open `o` mouth
`bk-spmouth-o` `#7e2a2a` + tongue `#e06a7a`; cheeks `rgba(244,130,110,.6)`;
shadow ellipse (0,96) rx86 ry15 (travels with spider).

### Animation timeline — four phases by p (16.93s)
`phase = p<.34?'climb' : p<.58?'rain' : p<.78?'sun' : 'again'`.
Spider y (centre), x = 818 + sway, sway = `sin(t·1.65)·16` (0 if reduced),
rot = sway·.4:
- climb p 0–.34 (0–5.8s): y 740→210, `ease(p/.34)` smoothstep (slow start,
  slow arrival at top). Idle p=0/not playing: y pinned 740.
- rain p .34–.58 (5.8–9.8s): washed down y 210→756, `ease((p-.34)/.24)`.
- sun p .58–.78 (9.8–13.2s): y=756, sitting in puddle drying.
- again p .78–1 (13.2–16.9s): climbs again y 756→230, `ease((p-.78)/.22)`
  (ends near top, not fully 210).
Thread: quadratic from (545,30) [spout top] via midpoint to (sx, sy−84) —
sags/stretches with spider. Legs: climbing phases swing
`sin(t·7+(i%4)·1.7+(i odd?π:0))·17°` about each root (alternating gait);
otherwise gentle `sin(t·2.4+i)·5°`. Face: wet (rain phase, or sun phase while
p<.66) → `o` mouth, pupils up −7; else smile, pupils bob `sin(t·1.4)·3`.

Weather, all phase-gated (step changes at phase boundaries except where noted):
- Rain: `rainAmt = phase==='rain' ? 1 : taps.cloud`. Rain layer opacity
  rainAmt·.9; rain lines scroll y `((t·680)%180)−180` (fast fall, wraps);
  spout water opacity rainAmt·.95; cloud x lerps 1900→930 by
  `bkSeg(rainAmt,0,1)` (so tap-cloud slides it in eased; phase rain snaps
  rainAmt to 1 — cloud jumps in), y `128+sin(t·.6)·9`; puddle ripples cycle
  k=(t·.55+i·.25)%1, rx 50→280, ry 10→44, opacity rainAmt·(1−k)·.6.
- Splash: `splashAmt = bkSeg(p,.52,.58)·(1−bkSeg(p,.60,.70))` during rain
  (≈8.8–9.8s in, out by 11.8s): splash group at (790,806) scale .6→1.3,
  opacity splashAmt; plus drop particles at (790,790) prob .5/frame,
  3 at a time, while .5<p<.6.
- Sun: `sunAmt = (sun|again phase) ? 1 : .3+taps.sun*.7`; sun pos
  (1340, lerp(250,150,sunAmt)), scale lerp(.82,1.08,sunAmt)+taps.sun·.18;
  rays rotate `t·13°/s` (3 if reduced), ×(1+taps.sun·3) when tapped.
  Rainbow opacity .4 in sun/again phases, else 0 (step change).

```js
var phase=p<.34?'climb':(p<.58?'rain':(p<.78?'sun':'again'));
var sy;
if(p<.34) sy=lerp(740,210,ease(p/.34));
else if(p<.58) sy=lerp(210,756,ease((p-.34)/.24));
else if(p<.78) sy=756;
else sy=lerp(756,230,ease((p-.78)/.22));
if(!playing&&p===0) sy=740;
sy-=Math.abs(Math.sin(taps.spider*Math.PI))*90*taps.spider;
var sway=reduced?0:Math.sin(t*1.65)*16;
var sx=818+sway;
bkSet(spider,sx,sy,1,sway*.4);
thread.setAttribute('d','M545 30 Q'+((545+sx)/2).toFixed(0)+' '+((sy-90)/2).toFixed(0)+' '+sx.toFixed(0)+' '+(sy-84).toFixed(0));
var climbing=phase==='climb'||phase==='again';
spLegs.forEach(function(leg,i){
  var swing=climbing?Math.sin(t*7+(i%4)*1.7+(i%2?Math.PI:0))*17:Math.sin(t*2.4+i)*5;
  leg.setAttribute('transform','rotate('+swing.toFixed(1)+' '+(i%2?74:-74)+' '+(-46+Math.floor(i/2)*34)+')');
});
var splashAmt=phase==='rain'&&p>.52?bkSeg(p,.52,.58)*(1-bkSeg(p,.6,.7)):0;
```

### Tap interactions (no voice/sound; song keeps playing)
Decay: spider `dt*.7` (≈1.4s), cloud `dt*.45` (≈2.2s, long rain), sun
`dt*.6`. Hotspots: `[[sx-170,sy-170,340,340],[620,10,560,220],[1170,10,340,270]]`
(spider target follows it; cloud/sun fixed top areas).
- `spider`: hops up `|sin(taps.spider·π)|·90·taps.spider` (thread follows);
  5 hearts at fixed (820,560) — note: not at spider's current pos.
- `cloud` "Rain cloud": rainAmt=taps.cloud → rain fades/scrolls, cloud slides
  in from right eased, spout water + ripples on, for ~2.2s; 12 drop
  particles at (900,220). Does not move the spider or change phase.
- `sun`: sun rises/scales toward full (sunAmt .3→1), rays spin up to 4×,
  +scale .18; 8 star particles at (1340,170).

---

## 5. Teddy Bear, Teddy Bear, Turn Around — `bkTeddy()`, seed 61, sky/wall `['#f2d8b8','#eecfa8','#e8c496']`, 24.55s

### Scene composition (back → front)
1. Wall rect `url(#teSky)` (warm cream gradient); wash 22
   `['#f7e3c2','#e8c496','#f2d8b8']` op .4, y0–620; floor from y700
   `#b98a5e`, skirting stroke `#8a5a34` w16 at y700, floor wash 18
   `['#c99a68','#a5764c','#d9ab78']` op .45.
2. Arched window right (1130–1410, y150–520): night fill `#243a75`, frame
   stroke `#8a5a34` w24, mullions w14, crescent moon `#f7ead0`, 3 stars
   `#ffe9a8/#ffffff`, sill stroke `#96683a` w22.
3. Bookshelf left: frame (66,196,344×470) `#96683a`, inner `#7a4a2b`; 3 rows
   × 6 books (38×104) colours `['#e4573d','#3e7cb1','#57b84b','#f6b93b',
   '#9b59b6','#e5638c']` (offset by row), white band `rgba(255,255,255,.55)`,
   last book in each row tilted −9°, shelves `#8a5a34`.
4. Picture frames: (520,150,170×140) landscape — sky `#bfe3f2`, sun
   `#ffd93d`, hill `#7fae2e`; (740,170,140×170) heart `#e5638c` on `#fbe3ec`;
   both frames `#8a5a34`.
5. Bed right: base (1150,560,420×180) `#7a4a2b`, headboard `#8a5a34` with
   knob `#96683a`, quilt `#e5638c` with `#f28ba8` top band and white stitch
   strokes, pillow `#fff6ea`.
6. Lamp left of teddy: stand stroke `#5d4632` w17 at x520 (y550–760), base
   ellipse, glow `bk-lampglow` (520,470) r215 `url(#teGlow)`, shade
   `bk-shade` trapezoid `#f7b731` with `#e8873a` hem.
7. Round rug (820,812): concentric ellipses rx400/322/238 `#c94f42/#e8873a/
   #f2d8b8`.
8. Actors (soft): teddy, then child. Zzz group `bk-zzz` opacity 0: three
   "Z" texts font 54/72/94, weight 900, Comic Sans stack, fill `#7fb8d9`.
   Dim overlay `bk-dim` full-bleed rect `#16265c` opacity 0 (night falls).
   `bk-fx` on top (particles above the dim).

### Characters
- Teddy `bk-teddy` at (820,600) scale ≈1.02: legs `bk-tlegL/R` stroke
  `#a5764c/#96683a` w62, feet ellipses `#b98a5e/#a5764c` with pads `#e8cfa0`;
  upper group `bk-tupper` (pivot 0,60): arms `bk-tarmL/R` stroke w54
  `#a5764c/#96683a`, paws r34 with `#e8cfa0` pads; body ellipse rx128 ry138
  `#b98a5e`, highlight `#c99a68`, belly ellipse rx80 ry96 `#e8cfa0`; red
  bowtie `#c22e3a` knot `#a32430`; head `bk-thead` (pivot 0,−140): ears r46
  `#b98a5e/#a5764c` inner `#e8cfa0`, head r104 `#c99a68`, highlight
  `#d9ab78`, muzzle `#f2ddba`, nose `#4a2e1b`, mouth strokes `#4a2e1b`,
  eyes `bk-teyes` `#2b1c12` r11 + glints / shut arcs `bk-teyes-shut`,
  cheeks `rgba(244,130,110,.55)`. Shadow (0,206) rx150 ry24.
- Child in pyjamas `bkKid` at (1128,724) scale .8: skin `#d99a68/#c68642`,
  hair `spiky` `#2a1c12/#4a3220`, shirt `#7fb8d9/#5d9bc4` with white
  `stripes`, pants/legs `#3e7cb1/#32648f`, shoes `#f6b93b`.

### Animation timeline — 8 lines acted out
`lineStarts=[0,.12,.25,.374,.496,.614,.741,.862,1]` (≈0, 2.9, 6.1, 9.2, 12.2,
15.1, 18.2, 21.2s of 24.55). Current line = last start ≤ p;
`lineP` = fraction through the line, `actP=ease(lineP)` smoothstep.
`wave=sin(actP·π)` (0→1→0 per line). Pose targets per line (turn around /
touch the ground / jump up high / touch the sky / bend down low / touch your
toes / turn off the light / say goodnight — inferred from motion; code has no
lyric strings):
0. turn: `flip=cos(actP·π·2)` — full 360° turn via x-scale 1→−1→1
   (squash-through flip, applied raw, not damped).
1. bend: bend=wave·.92, armDown=wave.
2. jump: jump=wave, armUp=wave.
3. reach sky: armUp=wave, headTilt=−wave·.28.
4. bend low: bend=wave·.62, armDown=wave·.7.
5. toes: bend=wave·1.05 (deepest), armDown=wave.
6. lights out: armUp=wave·.8, dim=actP (0→1 across line).
7. goodnight: dim=1, sleep=actP, headTilt=actP·.42, bend=actP·.22.
