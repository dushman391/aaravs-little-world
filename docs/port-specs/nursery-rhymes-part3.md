Overrides: p≥.741 → dim target 1; p≥.862 → sleep target
`ease((p-.862)/.138)` (so end state persists at p=1). All pose channels
except flip are `damp(pose,target,7,dt)` — exponential smoothing, rate 7/s,
which softens line-to-line transitions.

Pose → transform: teddy y = 600 − jump·170 + idle bob `sin(t·1.7)·3·(1−sleep)`
+ crouch·40, where crouch (jump line only)
`= sin(clamp(actP·1.15,0,1)·π)·.16` (anticipation squash: scaleY
1.02−crouch·.3); scaleX = flip·1.02. Upper rotate bend·34+sleep·8 about
(0,60) (bend 1.05 ≈ 36° bow). Head rotate −headTilt·57+sleep·16 about
(0,−140). Arms: armOut = 24+armUp·128−armDown·16 (24° rest, 152° up, 8°
down), L rotate +(armOut+`sin(t·2.1)·4`) at (−104,−52), R rotate
−(armOut+waveArm−`sin(t·2.1)·4`) at (104,−52); waveArm on line 7 =
`sin(t·6)·20·(1−sleep)` (goodnight wave fading as he sleeps). Legs splay
∓jump·18°. Eyes shut when sleep>.4. Lamp: glow opacity 1−dim·.92, shade fill
`#f7b731`→`#b98a5e` at dim>.5; dim overlay opacity dim·.42. Zzz opacity =
sleep; each Z at (960+i·62, 330−i·72+`sin(t·1.3+i)·9`) rotate −8 (rising
diagonal, gentle bob — positions fixed, no spawn cycle).

Child: bounce y `724−|sin(t·3.5)|·6·(playing?1:.3)`; claps while playing and
sleep<.4: armL/R 56±`sin(t·7)·16`, head `sin(t·1.8)·4`, laugh on jump line
(act 2) else smile, blink 3.8s; when sleep>.3 waves goodnight instead:
armR `146+sin(t·6)·20`, armL 20, head 8.

Idle p=0: line 0, actP=0 → flip=1, standing, lamp on. End p=1: dim=1,
sleep=1, eyes shut, head tilted, Zzz full, child waving.

```js
var lineStarts=[0,.12,.25,.374,.496,.614,.741,.862,1];
var line=0; for(var i=0;i<8;i++) if(p>=lineStarts[i]) line=i;
var lineP=clamp((p-lineStarts[line])/(lineStarts[line+1]-lineStarts[line]),0,1);
var act=line, actP=ease(lineP);
var target={flip:1,bend:0,jump:0,armUp:0,armDown:0,headTilt:0,dim:0,sleep:0};
var wave=Math.sin(actP*Math.PI);
if(act===0) target.flip=Math.cos(actP*Math.PI*2);
else if(act===1){ target.bend=wave*.92; target.armDown=wave; }
else if(act===2){ target.jump=wave; target.armUp=wave; }
else if(act===3){ target.armUp=wave; target.headTilt=-wave*.28; }
else if(act===4){ target.bend=wave*.62; target.armDown=wave*.7; }
else if(act===5){ target.bend=wave*1.05; target.armDown=wave; }
else if(act===6){ target.armUp=wave*.8; target.dim=actP; }
else if(act===7){ target.dim=1; target.sleep=actP; target.headTilt=actP*.42; target.bend=actP*.22; }
if(p>=.741&&manualAction<0) target.dim=1;
if(p>=.862&&manualAction<0) target.sleep=ease((p-.862)/.138);
Object.keys(pose).forEach(function(k){
  pose[k]=k==='flip'?target[k]:damp(pose[k],target[k],7,dt);
});
var crouch=act===2?Math.sin(clamp(actP*1.15,0,1)*Math.PI)*.16:0;
var ty=600-pose.jump*170+Math.sin(t*1.7)*3*(1-pose.sleep)+crouch*40;
teddy.setAttribute('transform','translate(820 '+ty.toFixed(1)+') scale('+(pose.flip*1.02).toFixed(3)+' '+(1.02-crouch*.3).toFixed(3)+')');
tUpper.setAttribute('transform','rotate('+(pose.bend*34+pose.sleep*8).toFixed(1)+' 0 60)');
tHead.setAttribute('transform','rotate('+(-pose.headTilt*57+pose.sleep*16).toFixed(1)+' 0 -140)');
var armOut=24+pose.armUp*128-pose.armDown*16;
```

### Tap interactions (no voice/sound; song keeps playing)
Hotspots: `[[560,150,520,680],[1010,400,240,420]]`.
- `teddy`: triggers the NEXT action in sequence, cycling 0–7
  (`manualAction=manualCycle%8; manualCycle++`), played over **1.7s**
  (`manualT+=dt/1.7`, actP=ease(manualT)) overriding the song's current line
  (including dim/sleep lines — tapping through to 6/7 dims the room even
  mid-song; the p≥.741/.862 overrides are suppressed while manual). 4 hearts
  at (820,360). This is the only tap in the seven that hijacks the
  choreography; repeated taps walk the whole routine.
- `child` "Child in pyjamas": 5 hearts at (1120,470) only.

---

## 6. The Wheels on the Bus — `bkBus()`, seed 71, sky `['#a8d4ea','#d9edf2','#f2f3da']`, 42.00s

### Scene composition (back → front)
1. Sky `url(#bsSky)`; glow (1450,120) r240; wash 10 white op .22; clouds
   (300,120,1) (1050,90,.8) op .92 (drift).
2. Scrolling street `bk-street`: two copies of a 1720px strip
   (`bk-street-a`, `bk-street-b` offset +1720) for seamless wrap. Strip =
   house(180,`#f2d8b8`,`#c94f42`), tree(430,1), house(660,`#bfe3f2`,`#3e7cb1`),
   tree(920,.9), house(1160,`#fbe3ec`,`#9b59b6`), tree(1420,1.05),
   house(1640,`#d9edc8`,`#57b84b`). House: 190×210 body y430–640, roof
   triangle to y340, windows `#fff3c4`, door `#7a4a2b`. Tree: trunk `#7a4a2b`,
   canopy circles `#57ad3e/#4da338/#6db84e`, apples `#d92b20/#e85d10`,
   base y648.
3. Grass verge y648–742 `#8fbc2c` + grass 90; road y742–1060 `#5d666f`, top
   edge stroke `#e8e2d4` w12; 9 road dashes `bk-dash` 128×20 `#fff3c4` at
   y884, spacing 220 (scroll faster than street, parallax).
4. Rain layer opacity 0: `bkRainLines(rr,110)` (in FRONT of street/road,
   behind bus).
5. Bus `bk-bus` (actors, soft filter), origin at bus centre, placed
   (800,512−bounce): shadow ellipse (0,252) rx560 ry36; body path spanning
   x−582…526, y−302…210 fill `#f7b731` (rounded front right), roof highlight
   `#ffd95e`, orange stripe `#e8873a` at y96–166, red stripe rect
   (−520,150,1020×26) `#c94f42`; three passenger windows (−492/−272/−52,
   −252, 196×196) `#bfe9f7` framed stroke `#d98a1f`; passengers (below)
   clipped visually by a body-colour sill band; windshield path
   (196,−252)→(504,−86) `#bfe9f7` framed `#d98a1f`; driver; steering wheel
   circle (430,66) r46 stroke `#37423c` w15 + spokes; wipers `bk-wiper-a/b`
   (arm stroke `#37423c` w13 length ~112, blade `#1c2028` w16); doors
   `bk-doors` recess (150,−40,150×252) `#8a5a1e`, leaves `bk-door-l`
   `#f2c14e` / `bk-door-r` `#e8a51f` each 75 wide with `#bfe9f7` window;
   headlight (502,96) r30 `#fff3c4` stroke `#d98a1f`; grille strokes
   `#8a5a1e`; wheels `bk-wheel-a/b` at (−340,212) and (330,212): tyre r96
   `#2e3440`, r78 `#3a4250`, hub r44 `#c9d4dc`, 6 lug circles r13 `#8fa3b8`
   at r60, centre r17 `#f7b731`.
6. `bk-fx`.

### Characters (heads/torsos in windows; `bkFace`+`bkHair` at scale .62, torso blob)
- Passenger 1 x−394: skin `#f2c29b`, hair `bun` `#5d3a24`, shirt `#e5638c`.
- Passenger 2 x−174: skin `#8a5a3c`, hair `curly` `#181008`, shirt `#57b84b`.
- Passenger 3 x46: skin `#f6d3ae`, hair `flame` `#c94a08`, shirt `#3e7cb1`.
  (Face skinD passed = skin itself, so ears/nose shading is same-tone.)
- Driver at (300,−66) scale .78 head: skin `#c68642`, hair `cap`
  `#241812/#3a2a20`, mustache `#241812`, face shade `#a86a34`, shirt blob
  `#3e7cb1`, blue cap `#2c5a9e` brim `#234a82`; arm `bk-driverarm` stroke
  `#c68642` w27 reaching to wheel/horn.

### Animation timeline — 4 verses, continuous driving
`verseStarts=[0,.252,.527,.768,1]` (≈0, 10.6, 22.1, 32.3s of 42). Verse =
last start ≤ p, or −1 when not playing. Verses: 0 wheels, 1 wipers,
2 doors, 3 horn (from code behaviour).
Always-on driving (even idle, slower): street scroll speed 230px/s playing,
26 idle; `scroll=(scroll+dt·speed·(1+tapWheels·1.6))%1720`, strips at
−scroll and 1720−scroll; dashes x = ((i·220−scroll·1.7) mod 1980)−220
(1.7× parallax); wheels rotate 260°/s playing, 30 idle,
×(1+tapWheels·2.4); bus bounce y 512−|sin(t·6.4)|·7 playing (idle
512−sin(t·1.8)·2.5); passengers bob y −66+sin(t·6.4+i·1.4)·6·(playing?1:.3)
in phase with bounce; clouds drift like Humpty's (speeds 7/10).
- Verse 1 wipers: `wiperAmt = verse===1 || tapWipers>0`; swing
  `sin(t·4.4)·46°`; wiper A at (300,−44) rotate −24+swing, B at (452,−40)
  rotate −24−swing (opposed swish); rain layer opacity .85 while active,
  rain lines scroll `((t·680)%180)−180`. Rain appears ONLY in wiper verse
  (or wiper tap) — step on/off, no fade.
- Verse 2 doors: `doorTarget = (verse===2 && sin(t·1.9)>-.15) || tapDoors>0`
  — doors cycle open/shut on a ~3.3s period (open ≈62% of cycle);
  `doorAmt=damp(doorAmt,doorTarget,5,dt)` eases leaves ±64px apart
  (L −64·amt, R +64·amt), revealing dark recess.
- Verse 3 horn: driver arm rotate `−118+sin(t·8)·16°` about (38,44)
  (pressing horn repeatedly); bus x shake `sin(t·30)·3`; note particles at
  (1380,520) prob .07/frame. Otherwise arm rests `sin(t·6.4)·5°`.
  Horn shake also while tapHorn>0 in any verse.

```js
var verseStarts=[0,.252,.527,.768,1];
var verse=0; for(var i=0;i<4;i++) if(p>=verseStarts[i]) verse=i;
if(!playing) verse=-1;
var speed=playing?230:26;
scroll=(scroll+dt*speed*(1+tapAction.wheels*1.6))%1720;
streetA.setAttribute('transform','translate('+(-scroll).toFixed(0)+' 0)');
streetB.setAttribute('transform','translate('+(1720-scroll).toFixed(0)+' 0)');
wheelRot+=dt*(playing?260:30)*(1+tapAction.wheels*2.4);
var bounce=playing?Math.abs(Math.sin(t*6.4))*7:Math.sin(t*1.8)*2.5;
var hornShake=tapAction.horn>0||verse===3?Math.sin(t*30)*3:0;
bus.setAttribute('transform','translate('+(800+hornShake).toFixed(1)+' '+(512-bounce).toFixed(1)+')');
wheelA.setAttribute('transform','translate(-340 212) rotate('+(wheelRot%360).toFixed(1)+')');
wheelB.setAttribute('transform','translate(330 212) rotate('+(wheelRot%360).toFixed(1)+')');
var wiperAmt=verse===1||tapAction.wipers>0?1:0;
var wiperSwing=wiperAmt?Math.sin(t*4.4)*46:0;
wiperA.setAttribute('transform','translate(300 -44) rotate('+(-24+wiperSwing).toFixed(1)+')');
wiperB.setAttribute('transform','translate(452 -40) rotate('+(-24-wiperSwing).toFixed(1)+')');
rainLayer.setAttribute('opacity',(wiperAmt*.85).toFixed(2));
var doorTarget=(verse===2&&Math.sin(t*1.9)>-.15)||tapAction.doors>0?1:0;
doorAmt=damp(doorAmt,doorTarget,5,dt);
doorL.setAttribute('transform','translate('+(-doorAmt*64).toFixed(1)+' 0)');
doorR.setAttribute('transform','translate('+(doorAmt*64).toFixed(1)+' 0)');
if(verse===3||tapAction.horn>0){
  driverArm.setAttribute('transform','rotate('+(-118+Math.sin(t*8)*16).toFixed(1)+' 38 44)');
  if(Math.random()<.07) fx.spawn('note',1380,520,1);
}
```

### Tap interactions (no voice/sound — horn tap makes NO horn noise; song keeps playing)
All tap scalars decay `dt*.8` (≈1.25s). Hotspots fixed:
`[[280,640,1040,270],[1080,180,360,340],[920,440,190,300],[1300,540,190,200]]`
(wheels band across bottom, wipers front-top, doors, horn front).
- `wheels` "Bus wheels": scroll speed ×(1+1.6·tap), wheel spin ×(1+2.4·tap)
  (bus surges); 6 stars at (800,800).
- `wipers` "Bus wipers": wipers + rain on while tap>0 (any verse); 8 drops
  at (1230,330).
- `doors` "Bus doors": doors forced open (damped) while tap>0; 5 hearts at
  (1050,520).
- `horn` "Bus horn": bus shake + driver arm pressing + note particles
  (probabilistic, as verse 3); 6 notes at (1420,560) on tap.

---

## 7. Head, Shoulders, Knees and Toes — `bkHeadShoulders()`, seed 83, sky `['#a8d4ea','#d9edf2','#fdf3d8']`, 29.00s

### Scene composition (back → front)
1. Sky `url(#hsSky)`; sun (1420,150) static: glow r220, face r66 `#ffd93d` /
   r53 `#ffe08a`, eyes/smile `#8a5a1e`; wash 10 white op .22; clouds
   (330,120,1) (920,84,.75) op .92 (drift speeds 7/10, wrap as before).
2. Apple tree left: trunk `#7a4a2b` (base 150,680), canopy circles
   `#57ad3e/#4da338/#6db84e`, apples `#d92b20/#e85d10`.
3. Cream picket fence (soft): pickets every 118px, tops y≈446–470, fill
   `#f4ead2`, rails `#e3d3ae` at y508/y592.
4. Ground rough `#a9c62e` (crest ≈y620–730); wash 26 greens op .4; grass 180;
   dance patch ellipse (800,856) rx560 ry52 `#e3c493` op .75; flowers
   (240,900,1.1,`#e91e8c`) (1360,905,1.1,`#f06292`) (1180,870,.8,`#ff8a3d`)
   (420,875,.8,`#ffffff`).
5. Actors (soft) in order left, right, main (main in front), plus highlight
   circle `bk-highlight` r60 `url(#hsGlow)` opacity 0. `bk-fx`; foreground
   leaves (−24,1030,1,−16°) (1624,1020,1.2,16°) `#3e8a2e/#2c6b20`.

### Characters (three `bkKid`s dancing)
- Main (800,742) scale 1.12: skin `#f2c29b/#e5a878`, hair `cap`
  `#3a2417/#5d3a24`, shirt `#e4573d/#c7432a`, pants/legs `#2c5a9e/#234a82`,
  shoes `#f6b93b`.
- Left friend (430,756) scale .94: skin `#8a5a3c/#74482c`, hair `curly`
  `#181008/#33241a`, shirt `#57b84b/#44963a`, pants/legs `#7a4a8e/#633a73`,
  shoes `#ffffff`.
- Right friend (1170,756) scale .94: skin `#f6d3ae/#eec39a`, hair `pigtails`
  `#c94a08/#e8873a`, `dress:true` shirt `#35a3ae/#2e8b96`, trim `#bfe9f7`,
  `socks:true`, shoes `#e91e8c/#c2185b`.

### Animation timeline — beat sequence ×2 rounds
The song is treated as **two identical rounds**: `roundP=(p*2)%1`;
`beat=clamp(floor(roundP*22),0,21)` — 22 beats per round, each beat
p=1/44 ≈ 0.66s, round = 14.5s. Sequence (verbatim):
`head, shoulders, knees, toes, knees, toes, head, shoulders, knees, toes,
knees, toes, eyes, ears, mouth, nose, head, shoulders, knees, toes, knees,
toes`. Idle (not playing): part=`idle`.
Poses (armL/armR degrees out from hanging, bend, head — verbatim):
idle {14,14,0,0}; head {158,158,−3,−6} (both hands on head);
shoulders {−52,−52,3,0} (arms crossed in to shoulders); knees {28,28,22,10};
toes {22,22,37,16} (deep bow); eyes {18,128,−2,−4} (right hand to eye);
ears {132,132,−2,0}; mouth {18,96,2,4}; nose {18,104,2,3}.
Main child's current pose `cur` chases target with `damp(cur,target,9,dt)`
per channel (rate 9/s — snappy but smooth, no overshoot; this damping IS the
easing between beats). Bounce: playing `|sin(t·4.6)|·12` (0 if reduced →
idle `sin(t·1.8)·3`); y = 742−bounce+bend·.36 (bendY·.4, bendY=bend·.9);
legs splay 11+bend·.22. Face laugh on toes, else smile; blink 3.7s.
Highlight glow follows the sung part on main child: spotOf head [800,300,120],
shoulders [800,430,190], knees [800,700,150], toes [800,820,170],
eyes [800,290,90], ears [800,300,190], mouth [806,372,80], nose [806,336,70]
[x,y,r]; cy adjusted +bendY·.4−bounce, r pulses `·(1+sin(t·7)·.08)`,
opacity .95; hidden when idle.
Friends mirror **one beat behind** — actually `mirrorBeat` uses
`((roundP+1/22)%1)` i.e. the NEXT beat's pose (comment says "a beat behind";
code is +1 beat — port the code): they take poses[mPart] **raw, undamped**
(step changes each beat, unlike main), legs fixed ±11, bounce
`|sin(t·4.6+1.2)|·11` left / `|sin(t·4.6+2.4)|·11·(playing?1:.25)` right,
y 756−bounce+bend·.36, smile, blinks 4.1s/4.4s.

```js
var seq=['head','shoulders','knees','toes','knees','toes',
         'head','shoulders','knees','toes','knees','toes',
         'eyes','ears','mouth','nose',
         'head','shoulders','knees','toes','knees','toes'];
var poses={
  idle:{armL:14,armR:14,bend:0,head:0},
  head:{armL:158,armR:158,bend:-3,head:-6},
  shoulders:{armL:-52,armR:-52,bend:3,head:0},
  knees:{armL:28,armR:28,bend:22,head:10},
  toes:{armL:22,armR:22,bend:37,head:16},
  eyes:{armL:18,armR:128,bend:-2,head:-4},
  ears:{armL:132,armR:132,bend:-2,head:0},
  mouth:{armL:18,armR:96,bend:2,head:4},
  nose:{armL:18,armR:104,bend:2,head:3}
};
var roundP=(p*2)%1;
var beat=clamp(Math.floor(roundP*22),0,21);
var part=playing?seq[beat]:'idle';
if(tapPart){ tapT+=dt/1.55; if(tapT>=1) tapPart=null; else part=tapPart; }
var target=poses[part]||poses.idle;
['armL','armR','bend','head'].forEach(function(k){
  cur[k]=damp(cur[k],target[k]||0,9,dt);
});
var bounce=playing&&!reduced?Math.abs(Math.sin(t*4.6))*12:Math.sin(t*1.8)*3;
var bendY=cur.bend*.9;
bkSet(mainCh.el,800,742-bounce+bendY*.4,1.12,0);
bkPose(mainCh,{legL:11+cur.bend*.22,legR:-11-cur.bend*.22,
  armL:cur.armL,armR:cur.armR,bend:cur.bend,head:cur.head});
var mirrorBeat=clamp(Math.floor(((roundP+1/22)%1)*22),0,21);
var mPart=playing?seq[mirrorBeat]:'idle';
var mPose=poses[mPart]||poses.idle;
```

### Tap interactions — THE audio exception in this fragment
8 hotspots on the MAIN child only, rects per frame:
`[[670,90,260,230],[580,330,440,150],[640,610,320,150],[610,760,380,130],
[590,150,420,110],[720,170,160,110],[740,300,130,90],[760,250,95,85]]`
for head/shoulders/knees/toes/ears/eyes/mouth/nose (note order: ears before
eyes/mouth/nose in hotspot list; small face targets overlap head/ears —
later DOM = on top, so nose/mouth/eyes win over ears/head where they overlap).
On tap: `tapPart=name; tapT=0; playName(name);` + 5 star particles at
spotOf[name]. Effects:
- Visual: main child adopts that part's pose for **1.55s** (tapT += dt/1.55),
  overriding the song beat (damped chase as usual, highlight moves too);
  friends keep mirroring the song. Works idle or playing.
- Voice: `playName(name)` plays the name clip (`head|shoulders|knees|toes|
  eyes|ears|mouth|nose`) from the `rhymes.mp3` sprite on the separate name
  Audio element at full volume while **ducking the song to 35%**
  (`audio.volume=baseVol()*0.35`) for clip duration +0.15s, then restoring.
  Song does NOT pause. Latest tap wins (token guard); no-op if sound off.
  Clip names only here — timings live in the sprite table outside this range.

---

## Cross-cutting porting notes

- Reduced motion (`prefers-reduced-motion`) affects only: Twinkle star
  twinkle/pulse/shooting star, Humpty wobble (→0; fall still happens),
  Spider sway (→0) and sun-ray speed (13→3°/s), Head-Shoulders main bounce.
  Everything else (falls, driving, dancing, flips) runs regardless.
- Randomness is seeded (`bkRng`) per scene for washes/grass/stones/leaves/
  stars, so layouts are deterministic; particle spawn and the probabilistic
  heart/note/star emitters use `Math.random()`.
- Blink idiom everywhere: eyes shut when `(t%period)` in a ~0.12s window
  (periods 3.6–4.4s per character, listed above); `laugh` also shuts eyes.
- End-of-song pose = p=1 pose held indefinitely with ambient t-motion;
  tapping the same rhyme picture stops and freezes p mid-song (scene holds
  that pose); leaving the place stops audio + loop (no leak) — audio rules
  are outside this range but the p/finalP behaviour above depends on them.
- Asset dependencies (names only): `assets/voice/rhymes.mp3` (7 song segments
  + 8 Head-Shoulders name clips). No images, no family photos, no book-page
  scans, no other audio. All art is recreated-original inline SVG as
  described; fonts are system stacks.
# Nursery Rhymes port-spec fragment C — Mary / Old MacDonald / Johnny / Rain

Source: `~/workspace/ts-spaces/kids-ipad-games/index.html` lines 14413–15082
(`bkMary` 14413, `bkMacDonald` 14576, `bkJohnny` 14769, `bkRain` 14926;
builder map ends 15082). Shared helpers / audio sequencers outside that range
are summarised only where these four builders depend on them.

**Art provenance (porting rule):** all artwork is **recreated-original SVG**
in a painterly watercolour/gouache “book edition” style — characters and
scenes redrawn as rigged vector shapes, **never pasted book pages/images**.
No family photos, no voice files, and no book images are dependencies of
this fragment. Asset dependencies are named only (see §0.4).

---

## 0. Shared contract for all four scenes

### 0.1 Canvas, layers, painterly treatment

- Every scene is one inline SVG, `viewBox="0 0 1600 900"`,
  `preserveAspectRatio="xMidYMid slice"` (full-screen landscape, cropped
  not letterboxed). All coordinates below are in that 1600×900 space.
  No on-screen text in any scene (labels are aria/hotspot names only).
- `bkScene(prefix,label,skyStops,inner)` wraps the scene layers in
  `.bk-world`, then overlays, in order: (1) a fractal-noise **grain**
  rect over the whole canvas at opacity `.16`, (2) a soft inner
  vignette/border rect `stroke:rgba(120,80,40,.18)`, width 26.
- Sky = vertical linear gradient, stops `0 / .55 / 1` from the three
  colours each builder passes. Sun glow = radial gradient
  `#fff6cf` (.95) → `#ffedb0` (.45 @ .55) → transparent.
- Two displacement filters give the hand-painted wobble:
  `*Rough` = feTurbulence `baseFrequency 0.012 0.02`, 2 octaves,
  seed 11, displacement scale **13** (hills, path);
  `*Soft` = `0.02 0.02`, seed 4, scale **5** (actors, stonework, fence,
  railing). Prefixes: Mary `ma`, MacDonald `md`, Johnny `jo`, Rain `rn`.
- Deterministic scatter: `bkRng(seed)` is a Park–Miller LCG
  (`s=(s*16807)%2147483647`); seeds Mary **91**, MacDonald **101**,
  Johnny **111**, Rain **121**. Same seed ⇒ identical stones/grass/
  washes/rain every load. Port must keep seed + call order to match.
- Painterly helpers (name-only deps, behaviour): `bkWash` = n short
  horizontal brush strokes (len 60–190, round caps, opacity jitter);
  `bkGrass` = n curved blades (default greens
  `#7fae2e #93c23a #6d9c26 #a9cf4a #5d8a20`, len 16–46);
  `bkCloud(x,y,s,fill=#ffffff)` = 4 overlapping ellipses
  (120×36 core, side/top lobes); `bkStoneWall` = offset rows of
  ellipses with a pale top highlight arc; `bkPine` = 4 tiered
  scalloped triangles + trunk `#5d4632`; `bkFlower` = 5 petals +
  `#f7b731` centre on a `#4e7a1e` stem; `bkLeaf` = big banana leaf
  with centre vein + side veins + white sheen; `bkRainLines` =
  slanted streaks `#cfe8f7`, len 46–92, dx = −0.28·len.

### 0.2 Character rig (`bkKid` / `bkRig` / `bkPose` / `bkExpr`)

- One rigged child/adult figure, origin at the **hips**, feet ≈ **+112**,
  head top ≈ **−285** (before per-character scale). Parts: ground shadow
  ellipse (72×15, `rgba(50,60,30,.32)`), two legs, upper body group
  (arms + torso + head). Elongated book face: big nose, big ear
  (skin-dark), tall oval eyes `#2b1c12`, brows, pink cheek blush
  `rgba(244,130,110,.5–.55)`, optional moustache.
- Hair styles used here: `bun` (top knot r24), `pigtails` (side bunches +
  `#d92b20` ties), `spiky`, `curly` (7 circles), `cap` (smooth swoop —
  the default book-boy hair). Optional `hat` SVG is injected over hair.
- Torso variants: `dress` (A-line dress, darker yoke, trim band at hem,
  fold strokes, skin legs, optional white `#fff6ea` socks) or
  shirt+pants (optional `check` plaid, `overall` bib + straps +
  `#f7b731` buttons, `buttons` = 3 cream `#fff6ea` buttons).
  Shoes have a cream `#fff3e2` sole stripe + white lace ticks.
  **Leg colour:** dress ⇒ skin; otherwise `legCol/legColD`, defaulting
  to skin if omitted (Rain’s Johnny relies on this — see §4).
- `bkPose(ch,{legL,legR,armL,armR,bend,head})`: angles in degrees,
  arms measured **out from hanging down** (≈15–20 idle, ≈64 clapping
  forward/up, ≈124–150 arms thrown up, negative = behind back).
  Pivots: legs `(∓19,−94)`, arms `(∓42,−146)` (right arm negated),
  upper-body `bend` about `(0,−94)`, head about `(0,−190)`.
  No tweening inside `bkPose` — smoothness comes from the per-frame
  sine formulas in each `update`.
- `bkWalkPose(ch,t,amount)`: `legL=−legR=sin(t*7.2)*30*amount`,
  arms counter-swing `∓sin(t*7.2)*24*amount`, head `sin(t*1.8)*2.5`.
- `bkExpr(ch,mode,blink)`: modes `smile | sad | o | laugh` swap mouth
  paths; eyes shut when laughing or blinking (blink windows are
  per-character, typically `(t%3.8–4.2)` in a ~0.12 s slice).
- `bkSet(el,x,y,scale,rot)`: `translate(x y) rotate(rot) scale(s s)`.

### 0.3 Animation clock, easing, particles, hotspots

- Each builder returns `{scene:null, hotspots:[…], tap(name),
  update(t,dt,p,playing)}`. `t` = elapsed seconds in the place,
  `dt` = frame delta (clamped ≤ .05), **`p` = song progress 0–1**
  (`(audio.currentTime−start)/dur`, clamped), `playing` = song active.
  All song-synced motion is a pure function of `p`; ambient motion is a
  function of `t`. Leaving the place stops song + loop (no audio leak).
- `ease(u)=clamp(u,0,1)` smoothstep `u*u*(3−2u)`;
  **`bkSeg(p,a,b)=ease((p−a)/(b−a))`** — every song segment below is
  smoothstep-eased between its two `p` bounds unless stated linear.
  `lerp(a,b,u)=a+(b−a)*u`; `damp(cur,target,rate,dt)=
  lerp(cur,target,1−exp(−rate*dt))` (barn doors only).
- Tap feedback state: `taps[name]` set to **1** on tap, decays linearly
  `max(0, taps−dt*1.1)` per frame (Johnny: `dt*0.9`). Bounces are
  `|sin(taps*π)|*H*taps` (single hop) or `|sin(taps*π*2)|*H*taps`
  (double hop, animals/cat) — height H given per character.
- Particles (`bkParticles`, `.bk-fx` layer): `star` `#f7b731`,
  `heart` `#f06292/#e91e8c`, `note` `#7a4a8e/#e4573d`,
  `drop` `#4fc3f7` circles. Spawn jitter ±40 x / −15..+15 y,
  vx ±70, vy −90..−250; hearts/notes float up (vy −= 60·dt),
  stars/drops fall (vy += 520·dt); life 0.9–1.6 s, fade + rotate.
  Ambient spawns are probabilistic per frame (`Math.random()<.05–.08`)
  — port as rate-equivalent, not exact sequence.
- Hotspots: initial `{name,label,x,y,w,h}` in **percent** of stage,
  then **every frame** `bkSyncHotspots([[x,y,w,h],…])` repositions the
  buttons from 1600×900 coords (`left=x/16%`, `top=y/9%`, etc.), in
  the same order as the `hotspots` array. Initial % values therefore
  only matter for the first frame; the synced rects are the real
  tap targets and are listed per rhyme.

### 0.4 Audio sequencing primitives + asset deps (by name only)

Dependencies, named only: **rhymes song sprite** (one sung track per
rhyme, warm voice over soft music-box melody), **tap name clips**
(one spoken word/phrase per hotspot name), **real animal recordings**
(cow, pig, duck, sheep, horse — real recordings, never synth/TTS).
No other audio. Three tap behaviours, used exactly as noted per rhyme:

1. **`playName(part)`** — song keeps playing, ducked to **35%** of base
   volume; name clip plays at full volume on a second channel;
   volume restored after `clipDur+0.15 s`. Latest tap wins (token).
   If no song is playing, other voice is stopped first.
2. **`sequencedNameAnimal(part,animal)`** — **song pauses** → voice
   names it → **real animal recording answers alone** → song resumes
   from the exact pause point. Name-to-animal gap: timer
   `clipDur+0.22 s`; resume is the animal recording’s completion
   callback (immediate if no recording available). Name, animal and
   singing **never overlap**. Latest tap wins; stopping the rhyme
   cancels a pending resume.
3. **`sequencedName(part)`** — same pause → name → resume, no animal
   step (Johnny only).

Song durations (for converting `p` → seconds): Mary **45.05 s**,
Old MacDonald **90.96 s**, Johnny **36.10 s**, Rain **17.75 s**.
Name-clip durations (s): mary 1.07, lamb 1.66, school 0.83,
children 0.97, cow 0.75, pig 0.89, duck 0.82, sheep 0.73, horse 0.91,
macdonald 1.48, johnny 0.94, papa 0.97, sugar 1.00, yum 1.74,
cat 0.53, rain 0.75. (Johnny’s `johnny` clip is shared by Rain.)

In-song animal answers (Mary ending, every MacDonald verse) are
**baked into the song track’s gaps** — the builders only mark the
`answering` window visually; they do not trigger playback. Tap-animal
answers are the separate live sequencer above.

### 0.5 Shared animal art (`bkAnimal(kind,cls)` + `bkAnimalPose`)

Side-on animals, origin at ground centre, shadow ellipse 118×16.
Head group `.bk-ahead`, tail `.bk-atail` (duck also `.bk-awing`,
not separately animated). `bkAnimalPose(el,t,excited,walk)`:
head `rotate(sin(t*2.4)*5 − excited*|sin(t*6)|*13, pivot 90 −120)`
(head dips/bobs harder when excited/answering);
tail `rotate(sin(t*(excited?9:3.2))*16*(1+excited), pivot −104 −130)`.
The `walk` argument is accepted but unused — leg motion is faked by
whole-body bobbing in the builders. Exact colours:

| Animal | Body | Markings / head | Legs |
|---|---|---|---|
| lamb/sheep | wool circles `#fbf7ec`, inner `#f0e6d2` | face `#6d5a4a`, ears `#8a7a68`, muzzle `#5d4c3e`, bell `#f7b731`/`#e8873a` | `#8a7a68`/`#7a6a58`, hooves `#5d4632` |
| cow | `#fbf7ec` | patches `#8a5a34`, `#a5764c`; muzzle `#f2a7bb`, nostrils `#c97a92`; inner ears `#f2c9d4`; horns `#e8dcc2`; bell collar `#f7b731`, bell `#e8873a` | `#f4efe4`/`#e8e2d4` |
| pig | `#f7b8c8`, highlight `#f9cbd8` | snout `#f28ba8`, nostrils `#c95f82`, ears/tail `#e893ac`, cheek `rgba(232,93,120,.55)` | `#f2a7bb`/`#e893ac` |
| duck | `#ffd93d` | wing/tail `#f7b731`, bill/legs/feet `#e8873a`, bill line `#c96a1e` | orange, webbed feet |
| horse | `#b98a5e`, highlight `#c99a68` | mane/tail `#5d4037`, muzzle `#e8cfa0`, nostrils `#8a6a55`, bridle `#c22e3a` | `#a5764c`/`#96683a` |

All animal eyes `#2b1c12` (sheep: white sclera + dark pupil).

---

## 1. Mary Had a Little Lamb — `bkMary()` (14413–14575)

Song 45.05 s. Story beat: Mary walks the winding stone path to the
schoolhouse, lamb following everywhere; teacher waves, children run
out laughing and a ball appears at the end. Real sheep recording
answers alone at the end of the song track (baked in).

### 1.1 Scene composition / layers (back → front)

1. Sky rect (oversized −220,−160, 2040×1220) gradient
   `#a8d4ea → #d9edf2 → #fdf3d8`; sun-glow circle (220,120) r240
   (glow only, no sun face); 12 white sky washes
   (`#ffffff #e6f2f4 #f4f6e8`, opacity ≤.22).
2. Clouds `.bk-clouds` opacity .92: (520,110) s.9, (1180,86) s.75 —
   drift right and wrap (see timeline).
3. Hill (`*Rough` filter): `M-220 1060 L-220 640 Q420 540 900 630
   Q1350 715 1820 620 L1820 1060 Z` fill `#a9c62e`; 28 grass-green
   washes (`#cfe35a #9cc733 #b7d63f`, op ≤.4) over y600–900.
4. Two **purple pines**: (120,600) s.95 `#6d5a8f/#584a7d`;
   (300,560) s.75 `#7a669e/#63518a`.
5. **Winding stone path**: Catmull-Rom through
   `PTS=[[270,830],[480,772],[620,702],[740,624],[870,562],[990,522],
   [1100,542]]`, drawn as two round-capped strokes along the polyline:
   `#e3c493` width 150 (`*Rough`), then `#d9b87e` width 112 opacity .8.
   **110 seeded stones** (`*Soft`): ellipses rx13–30 ry8–18 scattered
   ±52·(1−.3k) around the curve, colours cycling
   `#c49a63 #b98a56 #d3ab72 #a87c4c #e0bc85`, opacity .9.
6. 170 grass blades, x0–1600, y620–940.
7. **Schoolhouse** `.bk-school` (right side, detail §1.2).
8. Actors (`*Soft`): teacher, 4 children, lamb, Mary, ball — in that
   paint order (Mary/lamb in front of teacher/children).
9. `.bk-fx` particles.
10. Foreground: flowers (160,905) s1.15 `#e91e8c`, (1460,915) s1.05
    `#f06292`, (640,880) s.8 `#ff8a3d`; big leaf (−24,1030) rot −16
    `#3e8a2e/#2c6b20`.

### 1.2 Schoolhouse detail (exact geometry/colours)

- Stone wall: `bkStoneWall(rr,1130,380,400,330, stones 76×58)` colours
  `#e8dcc4 #d9cba8 #f2e8d2 #cbb894` (`*Soft`).
- Roof: polygon `M1090 400 L1330 250 L1570 400 L1520 436 L1330 318
  L1140 436Z` fill `#c94f42`; ridge highlight stroke `#e8876a` w13
  `M1130 392 L1330 272 L1530 392`.
- Bell tower: rect (1286,150) 88×130 rx10 `#e8dcc4`; cap
  `M1270 162 L1330 96 L1390 162Z` `#c94f42`.
- Bell `.bk-bell` (animated, pivot 1330,176): hanger stroke `#5d4632`
  w9; bell body `M1306 240 q0-38 24-38 q24 0 24 38 l8 14 h-64z`
  `#f7b731`; clapper circle (1330,262) r9 `#e8873a`.
- Flagpole `M1330 96 v-64` stroke `#5d4632` w8; flag `.bk-flag`
  `M1330 34 q44-14 84 2 q-40 16-84 8z` `#e4573d` (animated, pivot
  1330,38).
- Two windows: (1180,440) and (1400,440), each 84×96 rx12, fill
  `#fff3c4`, frame stroke `#8a5a34` w10, cross muntins w8.
- Door `.bk-schooldoor`: (1282,520) 96×190 rx14 `#7a4a2b`; inset
  window (1298,540) 64×70 rx10 `#fff3c4`; knob (1358,636) r9
  `#f7b731`. **The door never opens** — no update code touches it;
  children start in front of it (faithful quirk, §1.5).
- Step: `M1240 710 h180` stroke `#c49a63` w20 round cap.

### 1.3 Characters (exact colours)

| Who | Skin / shade | Hair | Outfit | Shoes |
|---|---|---|---|---|
| Mary | `#f2c29b`/`#e5a878` | bun `#5d3a24`/`#7a4a2b` + big pink bow: two ellipses `#e5638c` rot ∓24 at (±30,−266), knot `#d6336c` r10 | dress `#3e7cb1`/`#32648f`, trim `#bfe9f7`, socks | `#c7432a`/`#a83a24` |
| Teacher | `#c68642`/`#a86a34` | bun `#241812`/`#3a2a20` | dress `#7a4a8e`/`#633a73`, trim `#e8d4f2`, socks | `#37423c` |
| Kid 0 | `#d99a68`/`#c68642` | spiky `#2a1c12`/`#4a3220` | shirt `#e4573d`/`#c7432a`, pants/legs `#2c5a9e`/`#234a82` | `#f6b93b` |
| Kid 1 | `#f2c29b`/`#e5a878` | pigtails `#8a5a34`/`#a5764c` | dress `#57b84b`/`#44963a`, trim `#d9edc8`, socks | `#e5638c`/`#d6336c` |
| Kid 2 | `#8a5a3c`/`#74482c` | curly `#181008`/`#33241a` | shirt `#f6b93b`/`#d98a1f`, pants/legs `#37423c`/`#2a332e` | `#3e7cb1` |
| Kid 3 | `#f6d3ae`/`#eec39a` | bun `#3a2a20`/`#5d4632` | dress `#e5638c`/`#d6336c`, trim `#fbe3ec`, socks | `#ffffff`/`#e8e2d4` |
| Lamb | `bkAnimal('lamb')` — §0.5 sheep colours | — | bell `#f7b731` | — |
| Ball | r34 `#e4573d`, seams `#fffaf0` w9 | | | |

### 1.4 Animation timeline (p of 45.05 s; seconds ≈ p×45.05)

| p | ≈s | Motion |
|---|---|---|
| idle / not playing | — | `walkK=0`: Mary at path start (270,856) scale 1.04, gentle idle pose (arms 16±sin(t*2)*6, head sin(t*1.7)*3, bob sin(t*1.8)*2); lamb behind-left of her; teacher/kids at school; ball scale/opacity 0 |
| .02–.72 | 0.90–32.44 | **Mary walks the path**: `walkK=bkSeg(p,.02,.72)` (smoothstep), position = Catmull-Rom `pathPoint(walkK)` +26 y, scale lerps 1.04→.86 (receding), walk bob `|sin(t*6.2)|*8`, `bkWalkPose(t,1)`. `walking` only while 0<walkK<1 |
| same | | **Lamb follows everywhere**: `lambK=max(0,walkK−.045)` (trails by 4.5% of path), pos = `pathPoint(lambK)` offset (−138,+40), scale .92→.76, trot bob `|sin(t*7.4+1)|*9` while walking, body rock sin(t*2.2)*2°, `bkAnimalPose(t, taps.lamb, walking?1:0)` |
| p<.30 | <13.51 | Sparkle stars spawn at lamb head (lx+30, ly−150), prob .05/frame |
| always | | Clouds: `x=base+((t*(8+i*3))%1900)−200`, wrap −1900 if >1750; bell `rotate(sin(t*2.6)*9 + taps.school*sin(t*14)*16, 1330 176)`; flag `rotate(sin(t*3.2)*5, 1330 38)` |
| always | | Teacher fixed (1218,700) s.96, idle sway arms 20±sin(t*2.1)*6 |
| >.66 | >29.73 | Teacher waves: armR `140+sin(t*6)*18` (armL keeps swaying) |
| .74–.86 | 33.34–38.74 | **Children run out**: `outK=bkSeg(p,.74,.86)`; each kid lerps from door line `(1318+i*56, 706)` to ring `(1060+cos(i/4*2π+.6)*210, 742+sin(…)*44)`, s.8, run bob `|sin(t*7+i)|*9` + `bkWalkPose(t+i,1)` while 0<outK<1 |
| outK=1 | ≥38.74 | Kids laugh in ring: bounce `|sin(t*5.2+i*1.3)|*13`, arms `138±sin(t*5.2+i)*20`, head sin(t*3.4+i)*5, expr `laugh` |
| >.80 | >36.04 | Mary (arrived, walkK=1) claps: arms `64±sin(t*7)*18` anti-phase, legs 11/−11 |
| >.82 | >36.94 | Mary + teacher expr `laugh` (else `smile`); blink Mary t%3.9, teacher t%4.2, kids t%3.8+i |
| .84–.92 | 37.84–41.45 | **Ball appears**: `ballAmt=bkSeg(p,.84,.92)` scales/fades 0→1; pos `(1060+sin(t*1.7)*150*ballAmt, 700−|sin(t*3.4)|*110*ballAmt)`, rotate t*90 |
| >.85 | >38.29 | Hearts spawn (1060,520), prob .05/frame |

Note the overlaps: children start running (.74) just after Mary
arrives (.72); ball/hearts/laugh all stack in the last ~15%.

### 1.5 Tap interactions + voice sequencing

Hotspots (initial % → synced 1600×900 rect each frame):
`mary` 26,34,17,44 → `[mx−130,my−330,260,430]`;
`lamb` “Little lamb” 40,52,19,30 → `[lx−150,ly−210,300,240]`;
`school` 66,8,30,52 → `[1080,40,500,690]`;
`children` 52,42,20,38 → `[820,470,480,380]`.

| Tap | Voice/sound | Visual feedback |
|---|---|---|
| Mary | `playName('mary')` — duck song, name over it | single hop H34; while taps.mary>.15: armR `148+sin(t*9)*20` wave, head −4 (overrides walk/clap pose) |
| Lamb | **`sequencedNameAnimal('lamb','sheep')`** — pause song → “lamb” clip → **real sheep recording alone** → resume | double hop H44; `bkAnimalPose` excited=taps.lamb (head dip + fast tail) |
| School | `playName('school')` | bell swing amplified: +`taps.school*sin(t*14)*16°` |
| Children | `playName('children')` | all 4 kids single-hop H30 together |

Quirks to preserve: children are visible standing at the door from
the start (they “run out” from in front of the closed door, ring
centre 1060,742 is left of the school); Mary’s tap-wave pose
overrides even mid-walk; lamb tap bounce uses π*2 (double hop).

### 1.6 Verbatim motion excerpt (trimmed)

```js
var walkK=playing?bkSeg(p,.02,.72):0;
var pos=pathPoint(walkK), ahead=pathPoint(Math.min(1,walkK+.012));
var walking=playing&&walkK>0&&walkK<1;
var maryBounce=Math.abs(Math.sin(taps.mary*Math.PI))*34*taps.mary;
var mx=pos.x, my=pos.y+26-maryBounce-(walking?Math.abs(Math.sin(t*6.2))*8:Math.sin(t*1.8)*2);
var mScale=lerp(1.04,.86,walkK);
bkSet(maryCh.el,mx,my,mScale,0);
if(walking){ bkWalkPose(maryCh,t,1); }
else if(p>.8){
  var clap=Math.sin(t*7)*18;
  bkPose(maryCh,{legL:11,legR:-11,armL:64+clap,armR:64-clap,head:Math.sin(t*3.5)*4});
}else{
  bkPose(maryCh,{legL:11,legR:-11,armL:16+Math.sin(t*2)*6,armR:16-Math.sin(t*2)*6,head:Math.sin(t*1.7)*3});
}
if(taps.mary>.15) bkPose(maryCh,{legL:11,legR:-11,armL:20,armR:148+Math.sin(t*9)*20,head:-4});
bkExpr(maryCh,p>.82?'laugh':'smile',(t%3.9)>.12&&(t%3.9)<.24);
var lambK=Math.max(0,walkK-.045);
var lpos=pathPoint(lambK);
var lambBounce=Math.abs(Math.sin(taps.lamb*Math.PI*2))*44*taps.lamb;
var lx=lpos.x-138, ly=lpos.y+40-lambBounce-(walking?Math.abs(Math.sin(t*7.4+1))*9:0);
bkSet(lamb,lx,ly,lerp(.92,.76,walkK),Math.sin(t*2.2)*2);
bkAnimalPose(lamb,t,taps.lamb,walking?1:0);
if(p<.3&&Math.random()<.05) fx.spawn('star',lx+30,ly-150,1);
/* …teacher wave p>.66… */
var outK=bkSeg(p,.74,.86);
kidChs.forEach(function(ch,i){
  var homeX=1318+i*56, homeY=706;
  var ringA=i/4*Math.PI*2+.6;
  var ringX=1060+Math.cos(ringA)*210, ringY=742+Math.sin(ringA)*44;
  var kx=lerp(homeX,ringX,outK), ky=lerp(homeY,ringY,outK);
  var running=outK>0&&outK<1;
  var laugh=outK>=1?Math.abs(Math.sin(t*5.2+i*1.3))*13:0;
  var tapB=Math.abs(Math.sin(taps.children*Math.PI))*30*taps.children;
  bkSet(ch.el,kx,ky-laugh-tapB-(running?Math.abs(Math.sin(t*7+i))*9:0),.8,0);
  if(running) bkWalkPose(ch,t+i,1);
  else if(outK>=1){
    bkPose(ch,{legL:12,legR:-12,armL:138+Math.sin(t*5.2+i)*20,armR:138-Math.sin(t*5.2+i)*20,head:Math.sin(t*3.4+i)*5});
  }else{
    bkPose(ch,{legL:11,legR:-11,armL:15+Math.sin(t*2+i)*6,armR:15-Math.sin(t*2+i)*6,head:Math.sin(t*1.8+i)*3});
  }
  bkExpr(ch,outK>=1?'laugh':'smile',(t%3.8+i)>.12&&(t%3.8+i)<.24);
});
var ballAmt=bkSeg(p,.84,.92);
ball.setAttribute('transform','translate('+(1060+Math.sin(t*1.7)*150*ballAmt).toFixed(0)+' '+
  (700-Math.abs(Math.sin(t*3.4))*110*ballAmt).toFixed(0)+') rotate('+(t*90).toFixed(0)+') scale('+ballAmt.toFixed(2)+')');
ball.setAttribute('opacity',ballAmt.toFixed(2));
```

Tap dispatch verbatim:

```js
tap:function(name){
  if(taps[name]!==undefined) taps[name]=1;
  if(name==='lamb') sequencedNameAnimal('lamb','sheep');
  else if(name==='mary') playName('mary');
  else if(name==='school') playName('school');
  else if(name==='children') playName('children');
},
```

---

## 2. Old MacDonald Had a Farm — `bkMacDonald()` (14576–14768)

Song 90.96 s, **five verses** in fixed order
`ORDER=['cow','pig','duck','sheep','horse']`. Each verse: barn doors
open, the featured animal walks out to centre stage enlarged, sings
along, then **the real recording answers alone** in the baked-in gap
after the verse (never over the singing) while it dances and music
notes float. Finale: all five dance in a line, farmer arms up.

### 2.1 Scene composition / layers (back → front)

1. Sky gradient `#a8d4ea → #d9edf2 → #fdf3d8`; **smiling sun**
   `.bk-sun` at (160,160): glow r225, 8 rays (r90→124, stroke
   `#f7b731` w13, group `.bk-sunrays` rotates), disc r70 `#ffd93d`,
   inner r56 `#ffe08a`, eyes `#8a5a1e`, smile, blush
   `rgba(244,130,110,.6)`. 10 sky washes; clouds (760,105) s.9,
   (1300,80) s.75, opacity .92, same drift/wrap as Mary.
2. Hill (`*Rough`) `M-220 1060 L-220 660 Q500 580 1000 660 Q1450 730
   1820 650 L1820 1060 Z` `#a9c62e`; 26 green washes y620–900.
3. **Silo** `.bk-silo`: body x470–594, y230–660, `#c9d1d9` with
   `#dde5ec` highlight strip, band lines `#9aa3ad` w10 at
   y380/470/560, conical cap `#c94f42` apex ≈(532,210).
4. **Red barn** `.bk-barn`: walls `M60 700 V380 L280 250 L500 380
   V700Z` `#c94f42`, left shade `#b8432f`; roof `M36 396 L280 236
   L524 396 L478 432 L280 300 L82 432Z` `#7a4a3a`, ridge stroke
   `#96683a` w13; loft window (226,330) 108×96 `#fff3c4`, frame
   `#fff6ea` w10, muntins `#8a5a34` w8; doorway dark `#5d3226`
   (176,500) 208×200; **two sliding doors** `.bk-barndoor-l/r`:
   left (176,500) 104×200 `#a83a2a`, right (280,500) 104×200
   `#b8432f`, each with white `#fff6ea` X-brace + frame w11/9;
   hay wisps stroke `#e8c96a` w17 at both door feet.
5. **Picket fence** (`*Soft`): pickets x=520..<1660 step 104,
   `M x 660 v-150 q5-20 24-20 q19 0 24 20 v150z` `#f4ead2`;
   rails (500,548) and (500,612), 1180×24, `#e3d3ae`.
6. 170 grass blades y680–940; dirt patch ellipse (860,862)
   rx620 ry48 `#e3c493` opacity .7 (the animals’ stage).
7. **Tractor** `.bk-tractor` (animated §2.4): shadow ellipse;
   body `#57b84b`, stripe `#44963a`; cab `#44963a`, window
   `#bfe9f7`; exhaust stack `#37423c`, smoke puff circle r17
   `#e8e2d4` op .8 (static in tractor space — no puff cycle);
   rear wheel `.bk-twheel-a` r72 at (−86,0), front `.bk-twheel-b`
   r46 at (96,26): tyres `#2e3440`, hubs `#f7b731`, centres
   `#37423c`; hitch stroke `#37423c`.
8. Actors (`*Soft`): five animals in ORDER, then farmer (farmer in
   front). Featured animal is re-appended to front on verse change.
9. `.bk-fx`; foreground flower (150,915) s1.05 `#e91e8c`, leaf
   (1624,1020) s1.2 rot 16 `#3e8a2e/#2c6b20`.

### 2.2 Characters (exact colours)

- **Farmer (Old MacDonald)**: skin `#f2b98a`/`#e5a878`; hair `cap`
  style `#e8e2d4`/`#c9c2b2` (white/grey) under a **straw hat**:
  brim `#e8c96a`, crown `#f2d98a`, band `#c94f42`; white moustache
  `#e8e2d4`; red check shirt `#c94f42`/`#a83a2a`, check lines
  `#7e2a2a`; blue overalls + pants/legs `#2c5a9e`/`#234a82`,
  overall buttons `#f7b731`; shoes `#5d4632`/`#4a3826`.
  Placed (660,806) scale 1.02.
- **Animals**: §0.5 colours. Base scales
  `SCALES={cow:1.02, pig:.92, duck:.8, sheep:.95, horse:1.08}`;
  featured scale = base×**1.16**. Lineup spots
  `LINEUP=[[300,856],[560,872],[790,880],[1060,872],[1246,856]]`
  (cow, pig, duck, sheep, horse left→right).

### 2.3 Verse structure (exact p bounds; seconds = p×90.96)

```js
var VERSES=[.0583,.2302,.405,.576,.7579];
var ANSWERS=[.199,.3762,.5527,.7296,.9013];
```

| Verse | Animal | Verse p (start→next) | ≈s | Answer p→verse end | ≈s (real recording alone) |
|---|---|---|---|---|---|
| intro | — | 0–.0583 | 0–5.30 | — | animals hidden in barn |
| 1 | cow | .0583–.2302 | 5.30–20.94 | .199–.2302 | 18.10–20.94 (2.84 s) |
| 2 | pig | .2302–.405 | 20.94–36.84 | .3762–.405 | 34.22–36.84 (2.62 s) |
| 3 | duck | .405–.576 | 36.84–52.39 | .5527–.576 | 50.27–52.39 (2.12 s) |
| 4 | sheep | .576–.7579 | 52.39–68.94 | .7296–.7579 | 66.36–68.94 (2.57 s) |
| 5 | horse | .7579–.935 | 68.94–85.05 | .9013–.935 | 81.98–85.05 (3.07 s) |
| outro | all | .935–1 | 85.05–90.96 | — | finale dance |

`featured` = verse index containing p (only while playing);
`verseK=(p−VERSES[vi])/(vEnd−VERSES[vi])` linear 0–1 across the
verse; **`answering = p>=ANSWERS[vi]`** (stays true to verse end).
The answer windows are the gaps where the baked-in real recording
plays alone; the builder’s job in that window is purely visual
(excited dance + notes + farmer laugh).

### 2.4 Animation timeline

- **Intro** (playing, p<.0583): all animals `visible=false` at
  (280,712) inside barn. **Not playing / outro**: all in LINEUP,
  visible; outro `excited=1`, idle `excited=0`.
- **Featured animal**: walks in during first 22% of verse:
  `walkIn=ease(clamp(verseK/.22,0,1))`,
  `x=lerp(300,902,walkIn)`, `y=lerp(712,852,ease(clamp(walkIn*1.7,0,1)))`
  (y settles faster than x — comes down-stage early), scale ×1.16,
  `excited = answering?1:.35`. While answering: music-note particles
  at (x+90,y−240), prob .08/frame.
- **Non-featured animals** (during a verse): stay in LINEUP spots,
  `excited=.25` — including animals whose verse hasn’t happened yet.
  There is **no walk-back**: when the verse changes, the previous
  featured animal snaps instantly to its lineup spot and the new one
  snaps to the barn door (300,712) then walks in. Preserve or
  consciously fix; do not silently tween.
- **Dance/bob** (all animals): if outro or excited>.6:
  `|sin(t*5.4+i*1.3)|*20*excited`; else gentle `sin(t*2+i)*3`.
  Body rock `sin(t*2.2+i)*1.6°`; `bkAnimalPose(el,t+i,excited,0)`.
  Featured-change also re-appends that animal to paint front.
- **Barn doors**: target open (1) while `featured>=0 && verseK<.3`
  (first 30% of each verse), else `doorManual` (tap toggle, §2.5).
  `doorAmt=damp(doorAmt,target,4.5,dt)`; doors **slide sideways**
  ∓92·doorAmt px (not swing), revealing the dark doorway.
- **Farmer**: (660,806−bounce), bounce `|sin(t*4.4)|*8` while
  playing. During a verse: **points at featured animal** —
  armL `24+sin(t*4.4)*14`, armR `104+sin(t*2.2)*10`, head 5,
  expr `laugh` while answering else `smile` (blink t%3.9).
  Outro or tap: both arms `146±sin(t*7)*18`, head −5, `laugh`.
  Idle: arms 18±sin(t*2)*7. Legs always 7/−7.
- **Tractor**: (1408, 742−tapBounce+sin(t*9)*2·(playing?1:.3)),
  scale .92, rock sin(t*9)*1.2·(playing?1:.3) — engine idle shudder,
  stronger while playing. Wheels rotate **always** (even idle):
  rear `(t*40)%360`, front `(t*64)%360`.
- **Sun**: rays `rotate(t*(reduced?3:11)*(1+taps.sun*3))`
  (11°/s, 3°/s if prefers-reduced-motion, up to ×4 on tap);
  scale `1+taps.sun*.2+sin(t*2)*.015`.
- **Outro** (p≥.935): hearts at (800,470) prob .06/frame; all
  animals dance excited=1 in lineup; farmer arms-up laugh.

### 2.5 Tap interactions + voice sequencing

Hotspots (initial % → synced rect): `macdonald` 30,36,15,42 →
`[540,430,240,420]`; `barn` 4,24,28,54 → `[60,230,460,490]`;
`tractor` 76,48,22,34 → `[1210,500,400,320]`;
`sun` 2,2,18,26 → `[20,10,290,270]`;
