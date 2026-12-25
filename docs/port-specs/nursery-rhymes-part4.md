animals cow 11,64,15,28 / pig 28,66,14,26 / duck 44,68,13,24 /
sheep 58,64,14,27 / horse 72,60,16,30 → each `[x−150,y−260,300,280]`
following the animal’s current spot (featured spot included).

| Tap | Voice/sound | Visual feedback |
|---|---|---|
| **Any animal** | **`sequencedNameAnimal(name,name)`**: song **pauses** → voice names it (“cow”…) → **real recording answers alone** → song resumes exactly where it left off; never overlapping; latest tap wins | double hop H40 (`|sin(taps*π*2)|*40*taps`); note `bkAnimalPose` excited is **not** raised by the tap — hop only |
| Old MacDonald | `playName('macdonald')` (duck, no pause) | single hop H38; while taps>.15 arms-up laugh pose |
| Barn | **no name clip, no sound** | toggles `doorManual` 0/1 (doors slide via damp 4.5); verse-open rule (verseK<.3) overrides target to open regardless |
| Tractor | **no name clip** | 6 stars at (1400,640); double hop H30 |
| Sun | **no name clip** | 8 stars at (160,160); scale +.2·taps, rays spin up to ×4 |

### 2.6 Verbatim motion excerpt (trimmed)

```js
var VERSES=[.0583,.2302,.405,.576,.7579];
var ANSWERS=[.199,.3762,.5527,.7296,.9013];
var SCALES={cow:1.02,pig:.92,duck:.8,sheep:.95,horse:1.08};
var LINEUP=[[300,856],[560,872],[790,880],[1060,872],[1246,856]];
/* …in update… */
var featured=-1, answering=false, verseK=0;
if(playing){
  for(var vi=0;vi<5;vi++){
    var vEnd=vi<4?VERSES[vi+1]:.935;
    if(p>=VERSES[vi]&&p<vEnd){
      featured=vi;
      verseK=(p-VERSES[vi])/(vEnd-VERSES[vi]);
      answering=p>=ANSWERS[vi];
    }
  }
}
var intro=playing&&p<VERSES[0];
var outro=playing&&p>=.935;
var doorTarget=doorManual;
if(featured>=0&&verseK<.3) doorTarget=1;
doorAmt=damp(doorAmt,doorTarget,4.5,dt);
doorL.setAttribute('transform','translate('+(-doorAmt*92).toFixed(1)+' 0)');
doorR.setAttribute('transform','translate('+(doorAmt*92).toFixed(1)+' 0)');
if(featured>=0&&featured!==lastFeatured){
  lastFeatured=featured;
  animalEls[featured].parentNode.appendChild(animalEls[featured]);
}
animalEls.forEach(function(el,i){
  var kind=ORDER[i];
  var tapBounce=Math.abs(Math.sin(taps[kind]*Math.PI*2))*40*taps[kind];
  var x,y,excited=0,visible=true,scale=SCALES[kind];
  if(!playing||outro){
    x=LINEUP[i][0]; y=LINEUP[i][1];
    excited=outro?1:0;
  }else if(intro){
    visible=false; x=280; y=712;
  }else if(i===featured){
    var walkIn=ease(clamp(verseK/.22,0,1));
    x=lerp(300,902,walkIn); y=lerp(712,852,ease(clamp(walkIn*1.7,0,1)));
    scale=SCALES[kind]*1.16;
    excited=answering?1:.35;
    if(answering&&Math.random()<.08) fx.spawn('note',x+90,y-240,1);
  }else{
    x=LINEUP[i][0]; y=LINEUP[i][1];
    excited=.25;
  }
  var dance=(outro||excited>.6)?Math.abs(Math.sin(t*5.4+i*1.3))*20*excited:Math.sin(t*2+i)*3;
  el.setAttribute('opacity',visible?'1':'0');
  bkSet(el,x,y-dance-tapBounce,scale,Math.sin(t*2.2+i)*1.6);
  bkAnimalPose(el,t+i,excited,0);
  spots.push([x-150,y-260,300,280]);
});
/* farmer sings along, points at the featured animal */
var farmerBounce=Math.abs(Math.sin(taps.macdonald*Math.PI))*38*taps.macdonald;
bkSet(farmerCh.el,660,806-farmerBounce-(playing?Math.abs(Math.sin(t*4.4))*8:0),1.02,0);
if(taps.macdonald>.15||outro){
  bkPose(farmerCh,{legL:7,legR:-7,armL:146+Math.sin(t*7)*18,armR:146-Math.sin(t*7)*18,head:-5});
  bkExpr(farmerCh,'laugh',false);
}else if(featured>=0){
  bkPose(farmerCh,{legL:7,legR:-7,armL:24+Math.sin(t*4.4)*14,armR:104+Math.sin(t*2.2)*10,head:5});
  bkExpr(farmerCh,answering?'laugh':'smile',(t%3.9)>.12&&(t%3.9)<.24);
}
```

Tap dispatch verbatim:

```js
tap:function(name){
  if(taps[name]!==undefined) taps[name]=1;
  if(ORDER.indexOf(name)>=0) sequencedNameAnimal(name,name);
  else if(name==='macdonald') playName('macdonald');
  else if(name==='barn') doorManual=doorManual>0?0:1;
  else if(name==='tractor') fx.spawn('star',1400,640,6);
  else if(name==='sun') fx.spawn('star',160,160,8);
},
```

Sequencer contract (shared code, paraphrased exactly): pause song →
play name clip → after `clipDur+0.22 s` play real animal recording →
on its completion resume song at pause point; token-guarded,
latest tap wins, stop cancels pending resume.

---

## 3. Johnny Johnny Yes Papa — `bkJohnny()` (14769–14925)

Song 36.10 s. Warm painterly kitchen; Johnny caught with the sugar
spoon, Papa asking the questions. **Two distinct voices in the song
track, call and response: Papa low/warm, Johnny bright/little**,
over a soft music-box tune. Animation is beat-locked to the two
voices (§3.3). Tap answers use the pause→name→resume sequencer.

### 3.1 Scene composition / layers (back → front)

1. Wall gradient `#f7e3c2 → #f2d8b8 → #eecfa8`; 24 warm washes
   (`#fbeed6 #f2d8b8 #f7e3c2`, op ≤.45) y0–640.
2. Floor: y720–1060 `#c99a68`, top edge stroke `#96683a` w16;
   16 floor washes (`#d9ab78 #b98a5e`) y740–930.
3. **Window** `.bk-window` (left): (120,170) 330×360 rx20 sky
   `#bfe9f7`, sun (390,240) r42 `#ffd93d`, hill `#7fae2e`;
   frame stroke `#8a5a34` w22, muntins w13; pink curtains
   `#e5638c` both sides; curtain rod stroke `#7a4a2b` w15.
4. **Shelves** `.bk-shelf` (right): boards (1080,300) and (1080,452),
   400×22 rx8 `#8a5a34`. Six jars with lids, exact pairs
   (body/lid): `#f2a7bb/#d6336c`, `#bfe9f7/#3e7cb1`,
   `#f7d154/#e8873a`, `#b8e0b0/#57b84b` (top shelf);
   `#e8d4f2/#9b59b6`, `#ffd9c2/#e4573d` (bottom shelf).
   Two hanging pans `.bk-pan` (animated sway, pivot y330):
   (1360,424) r42 `#8fa3b8`/`#b6bec7`, (1456,416) r36
   `#c98a5a`/`#e0aa78`, handles stroke `#5d666f` w13.
5. **Clock** `.bk-clock`: (800,238) r86 face `#fff6ea`, rim
   `#8a5a34` w16; fixed hands `#37423c` w11 (to 182 / to 842,258);
   animated minute hand `.bk-clockmin` `#c94f42` w7 rotating
   `(t*24)%360` about (800,238) — one revolution per 15 s.
6. **Bunting**: string `M150 104 Q800 196 1450 104` stroke `#8a5a34`
   w7; 11 triangle flags `.bk-bunt`, x=180+i*124,
   y=118+sin(i/10*π)*54, colours cycling
   `#e4573d #f6b93b #57b84b #3e7cb1 #e5638c #9b59b6`; each sways
   `rotate(sin(t*1.6+i*.7)*4, 208+i*124, 120)`.
7. **Table** `.bk-table` (centre, in front of wall, behind actors):
   shadow ellipse (800,866) 430×34; top `M470 640 h660 l-34 44
   h-592z` `#96683a`, edge `#b98a5e`; legs stroke `#7a4a2b` w34;
   cloth `#fbf7ec` with pink `#e5638c` band.
   **Sugar jar** `.bk-jar` on table: body (716,512) 168×140 rx26
   glass `#eaf6fc` op .92, sugar fill `#ffffff` from y576 with wavy
   top `#f2f8fc`, outline `#bde0f5` w9, dots `#f2a7bb`/`#f7b731`/
   `#7fb8d9`; lid `.bk-jarlid` (706,484) 188×34 rx16 `#e4573d`,
   knob (800,478) r17 `#c7432a` (animated pop, §3.3).
   Three sugar cubes `.bk-cubes`: white, stroke `#d8e6f0`, rotated
   −12°/14°/20°, at (640,612) 38², (920,616) 34², (676,626) 30².
8. Actors (`*Soft`): spoon, Johnny, Papa (paint order — spoon behind
   Johnny’s body, characters in front of table).
   **Spoon** `.bk-spoon`: handle stroke `#b6bec7` w13 from (0,0) to
   (64,−58); bowl ellipse (82,−72) 30×21 `#dde5ec` rot −42, sugar
   heap (82,−76) 21×13 `#ffffff`. Not parented to the hand —
   choreographed positions per beat (§3.3).
9. `.bk-fx`. (No foreground flowers/leaf in this scene.)

### 3.2 Characters (exact colours)

| Who | Skin/shade | Hair | Outfit | Shoes | Placement |
|---|---|---|---|---|---|
| Johnny | `#d99a68`/`#c68642` | spiky `#2a1c12`/`#4a3220` | shirt `#f6b93b`/`#d98a1f`, pants/legs `#2c5a9e`/`#234a82` | `#d92b20` | (470,800) s.98, left of table |
| Papa | `#c68642`/`#a86a34` | cap `#241812`/`#3a2a20`, moustache `#241812` | shirt `#4e7a5a`/`#3e6349` + cream buttons, pants/legs `#5d4c3e`/`#4a3c30` | `#37423c` | (1130,812) s**1.14** (tall), right |

Legs always 12/−12 both. Johnny default pose: armL 18, armR 64
(spoon hand half-raised), expr smile, blink t%3.8 (suppressed while
laughing). Papa default: arms 18/18, head sin(t*1.6)*3, blink t%4.1.

### 3.3 Beat timeline — two voices, exact sync

```js
var SONG_DUR=36.1, INTRO=1.2, SLOT=1.95;
var sec=playing?p*SONG_DUR:-1;
var line=playing?Math.floor((sec-INTRO)/SLOT):-1;
var linePhase=playing?clamp(((sec-INTRO)-line*SLOT)/SLOT,0,1):0;
var inVerse=playing&&line>=0&&line<16;
var beat=inVerse?line%8:-1; /* 0 papa call,1 yes,2 eating?,3 no,4 lies?,5 no,6 open,7 ha ha */
var closing=playing&&sec>=INTRO+16*SLOT;
var laugh=(beat===7||closing)?1:0;
```

Structure: **1.2 s intro, sixteen 1.95 s lines (two identical
8-beat verses), closing line from 32.4 s** to 36.1 s. Line starts:
beat 0 at 1.20/16.80 s, 1 at 3.15/18.75, 2 at 5.10/20.70,
3 at 7.05/22.65, 4 at 9.00/24.60, 5 at 10.95/26.55,
6 at 12.90/28.50, 7 at 14.85/30.45; closing 32.40–36.10.
`papaLine = beat∈{0,2,4,6}` (Papa’s low voice), Johnny answers on
{1,3,5}, both laugh on 7 + closing. No easing between beats —
poses switch discretely at slot boundaries; within-beat motion is
sine-based (head shakes etc.), so the switch is masked by motion.

| Beat | Voice/line | Johnny pose/expr | Papa pose/expr | Spoon | Jar lid |
|---|---|---|---|---|---|
| 0 | Papa calls “Johnny Johnny” | head 7 (looks up), armR −38 (spoon hand behind back) | armL `96+sin(t*3.2)*10` pointing/asking, bend 7, head 6 | hidden (368,676) behind back | on |
| 1 | Johnny bright “Yes Papa” | head nod `sin(linePhase*π*4)*13` (2 full nods per slot), armL `140+sin(t*8)*16` waved up | arms 44/44 listening | out front (584,596) | on |
| 2 | Papa “Eating sugar?” | head sin(t*6)*8, armR −38 hidden | asking pose as beat 0 | hidden (368,676) | on |
| 3 | Johnny “No Papa” | head shake `sin(t*10.5)*15`, arms 124/124 up, expr `o` | arms 44/44 | hidden | on |
| 4 | Papa “Telling lies?” | as beat 2 | asking pose | hidden | on |
| 5 | Johnny “No Papa” | as beat 3 | arms 44/44 | hidden | on |
| 6 | Papa “Open your mouth” | head −9, expr `o` (mouth open), armR 64 default | asking pose, expr `o` | **raised to mouth (566,540)**; stars spawn (800,520) prob .12/frame | **pops off**: translate(−64,−44) rotate(−24) |
| 7 | both “Ha ha ha” | laugh: arms 140/140, bend −6, bounce `|sin(t*6)|*20` | laugh: arms 138/138, bend −6, bounce `|sin(t*6+1)|*18` | waved high (606, 372−|sin(t*6)|*36), rot sin(t*7)*26 | off |
| closing | closing line (≥32.4 s) | laugh as beat 7 | laugh; **walks toward Johnny**: x `lerp(1130,1010,ease(clamp((sec−32.4)/1.6,0,1)))` | waved high | off (beat 7 rule) / on in closing* |

\* Lid rule is literally `(beat===6||beat===7||taps.sugar>.1)`;
in closing beat=−1 so lid returns unless tapped. Hearts spawn
(800,400) prob .07/frame whenever `laugh`. Spoon rotation otherwise
`sin(t*2.4)*7`. Idle/not playing: beat −1, default poses, spoon
(584,596), lid on, Papa at 1130. Intro (sec<1.2): line −1, same
idle poses while music plays.

Ambient: clock hand, bunting sway, pan sway
`rotate(sin(t*1.3+i*1.9)*3, x, 330)` — all run regardless of song.

### 3.4 Tap interactions + voice sequencing

Hotspots (initial % → synced rect): `johnny` 16,30,19,52 →
`[330,420,290,450]`; `sugar` “Sugar jar” 42,48,16,28 →
`[660,460,280,220]`; `papa` 66,22,21,60 → `[990,300,300,540]`;
`yum` “Spoon of sugar” 36,34,14,22 → `[560,380,220,200]`.
Tap decay here is `dt*0.9` (slower than other scenes’ 1.1).

**All four taps** use `sequencedName(name)`: song **pauses** →
spoken name clip (`johnny`/`papa`/`sugar`/`yum` — “yum” is the
spoon’s clip, 1.74 s) → song resumes exactly where it left off,
never overlapping; latest tap wins; stop cancels pending resume.
(This is the only rhyme where person/object taps pause the song;
Mary/MacDonald person taps merely duck it.)

| Tap | Visual feedback |
|---|---|
| Johnny | single hop H36; while taps>.15 armL `146+sin(t*9)*20`, expr laugh (overrides beat pose) |
| Papa | single hop H34; while taps>.15 armR `148+sin(t*9)*20`, expr laugh |
| Sugar jar | lid pops (as beat 6) + extra lift `|sin(taps.sugar*π)|*30*taps.sugar`; jar body dips `|sin(taps.sugar*π)|*16*taps.sugar` |
| Spoon (yum) | spoon jumps to (566, 500−|sin(taps.yum*π)|*60) while taps.yum>.1 |

### 3.5 Verbatim motion excerpt (trimmed)

```js
var jBounce=(laugh?Math.abs(Math.sin(t*6))*20:0)+Math.abs(Math.sin(taps.johnny*Math.PI))*36*taps.johnny;
bkSet(johnnyCh.el,470,800-jBounce,.98,0);
var jHead=0, jArmL=18, jArmR=64, jBend=0, jExpr='smile';
if(beat===1){ jHead=Math.sin(linePhase*Math.PI*4)*13; jArmL=140+Math.sin(t*8)*16; }
else if(beat===3||beat===5){ jHead=Math.sin(t*10.5)*15; jArmL=124; jArmR=124; jExpr='o'; }
else if(beat===2||beat===4){ jHead=Math.sin(t*6)*8; jArmR=-38; }
else if(beat===6){ jHead=-9; jExpr='o'; }
else if(laugh){ jExpr='laugh'; jArmL=140; jArmR=140; jBend=-6; }
else if(beat===0){ jHead=7; jArmR=-38; }
if(taps.johnny>.15){ jArmL=146+Math.sin(t*9)*20; jExpr='laugh'; }
bkPose(johnnyCh,{legL:12,legR:-12,armL:jArmL,armR:jArmR,bend:jBend,head:jHead});
bkExpr(johnnyCh,jExpr,(t%3.8)>.12&&(t%3.8)<.24&&!laugh);
/* the spoon: hidden behind his back, then caught, then waved */
var spoonPos;
if(beat===6) spoonPos=[566,540];
else if(laugh) spoonPos=[606,372-Math.abs(Math.sin(t*6))*36];
else if(beat===2||beat===3||beat===4||beat===5||beat===0) spoonPos=[368,676];
else spoonPos=[584,596];
if(taps.yum>.1) spoonPos=[566,500-Math.abs(Math.sin(taps.yum*Math.PI))*60];
spoon.setAttribute('transform','translate('+spoonPos[0]+' '+spoonPos[1]+') rotate('+
  (laugh?Math.sin(t*7)*26:Math.sin(t*2.4)*7).toFixed(1)+')');
if(beat===6&&Math.random()<.12) fx.spawn('star',800,520,1);
/* Papa, tall on the right, asking the questions */
var papaX=closing?lerp(1130,1010,ease(clamp((sec-(INTRO+16*SLOT))/1.6,0,1))):1130;
var papaLine=(beat===0||beat===2||beat===4||beat===6);
var pBounce=(laugh?Math.abs(Math.sin(t*6+1))*18:0)+Math.abs(Math.sin(taps.papa*Math.PI))*34*taps.papa;
bkSet(papaCh.el,papaX,812-pBounce,1.14,0);
var pArmL=18, pArmR=18, pBend=0, pHead=Math.sin(t*1.6)*3, pExpr='smile';
if(papaLine){ pArmL=96+Math.sin(t*3.2)*10; pBend=7; pHead=6; pExpr=beat===6?'o':'smile'; }
else if(laugh){ pArmL=138; pArmR=138; pBend=-6; pExpr='laugh'; }
else if(beat===1||beat===3||beat===5){ pArmL=44; pArmR=44; }
if(taps.papa>.15){ pArmR=148+Math.sin(t*9)*20; pExpr='laugh'; }
bkPose(papaCh,{legL:12,legR:-12,armL:pArmL,armR:pArmR,bend:pBend,head:pHead});
bkExpr(papaCh,pExpr,(t%4.1)>.1&&(t%4.1)<.22&&!laugh);
/* sugar jar lid pops when caught */
var lidPop=(beat===6||beat===7||taps.sugar>.1)?1:0;
jarLid.setAttribute('transform','translate('+(lidPop?-64:0)+' '+((lidPop?-44:0)-Math.abs(Math.sin(taps.sugar*Math.PI))*30*taps.sugar).toFixed(1)+
  ') rotate('+(lidPop?-24:0)+')');
jar.setAttribute('transform','translate(0 '+(Math.abs(Math.sin(taps.sugar*Math.PI))*16*taps.sugar).toFixed(1)+')');
```

Tap dispatch verbatim:

```js
tap:function(name){
  if(taps[name]!==undefined) taps[name]=1;
  if(name==='johnny'||name==='papa'||name==='sugar'||name==='yum')
    sequencedName(name);
},
```

---

## 4. Rain, Rain, Go Away — `bkRain()` (14926–15077)

Song 17.75 s, the book’s five lines including “go to Spain”.
Little Johnny in his yellow shirt leans on the pink balcony railing,
orange tabby beside him, stone wall, red tile roof, banana leaves,
rain streaking down — until the last stretch, when the rain goes,
clouds part, sun + rainbow come out, cat shakes the rain off.

### 4.1 Scene composition / layers (back → front)

1. Sky gradient (grey) `#9db2c6 → #c3d2de → #e8e4d2`.
2. **Sun** `.bk-sun` (1360,170), opacity 0 initially: glow r250,
   disc r72 `#ffd93d`, inner r58 `#ffe08a`, face eyes/smile
   `#8a5a1e` (no rays, no blush — differs from MacDonald sun).
3. **Rainbow** `.bk-rainbow` opacity 0: 4 arcs centred (880,780),
   radii 700/652/604/556, stroke w30: `#e4573d`, `#f7b731`,
   `#57b84b`, `#3e7cb1`.
4. Grey wash `.bk-greywash`: 18 washes (`#8fa3b8 #aebfd0 #7d93ab`,
   op ≤.4) y0–420 — fades as sun comes out.
5. **Grey clouds** `.bk-clouds` op .95: (420,120) s1.35 `#8fa3b8`,
   (1050,90) s1.15 `#7d93ab`, (760,160) s1 `#9db2c6`.
6. **Stone house wall** (`*Soft`): `bkStoneWall(rr,560,120,1100,760,
   stones 128×104)` colours `#c9a877 #b98f5e #d9bc8e #a87c4c
   #8f6a3e` (right two-thirds of frame).
7. **Dark doorway**: arch `M1150 880 V330 q0-40 44-40 h210 q44 0
   44 40 v550z` fill `#26324a`, outline stroke `#3e7cb1` w20,
   knob (1396,600) r13 `#f7b731`.
8. **Red tile roof** `.bk-roof`: slab `M520 150 L1680 60 L1680 170
   L520 268Z` `#c22e3a`; scalloped tile edge stroke `#8f1d28` w15
   (repeated q30,-44 62,-6 arcs along the eave); highlight stroke
   `#e4573d` w13 `M540 196 L1670 104`.
9. **Banana leaves** `.bk-banana` (left): (240,880) s1.7 rot−24
   `#57ad3e/#3c852c`; (90,900) s1.45 rot8 `#4da338/#357a26`;
   (420,920) s1.3 rot−40 `#6db84e/#478f33`; (560,940) s1.05 rot−58
   `#57ad3e/#3c852c`.
10. Balcony floor: y856–1060 `#f2c41c` (same yellow as Johnny’s
    shirt), top edge stroke `#d9a80e` w14.
11. **Puddle** `.bk-puddle` ellipse (880,920) rx330 ry40 `#7fd4f7`
    op .5 + `.bk-ripples`: 4 expanding ripple ellipses (animated).
12. Actors (`*Soft`): Johnny, cat, ball.
13. **Pink railing** (`*Soft`, **in front of actors** — Johnny leans
    behind it, lower body occluded): balusters x=60..<1560 step 86,
    26×300 rx12 `#e91e8c` from y560; top rail (20,536) 1560×40 rx20
    `#f06292` with highlight strip `#f8bbd0` h15; bottom rail
    (20,806) 1560×30 rx15 `#d81b74`.
14. **Rain layer** `.bk-rainlayer` (front of railing):
    `bkRainLines(rr,150)` — 150 streaks `#cfe8f7` (§0.1), group
    opacity + translate animated.
15. `.bk-fx` particles (frontmost).

### 4.2 Characters (exact colours)

- **Little Johnny**: skin `#f2c29b`/`#e5a878`; hair `cap`
  `#2a1c12`/`#4a3220`; shirt `#f2c41c`/`#d9a80e` (bright yellow);
  pants `#2c3a8e`/`#22306e`; shoes `#d92b20`/`#c22418`.
  **No `legCol` passed** ⇒ legs render skin-coloured below the
  pants block (faithful quirk). Placed (800,738) scale **1.14**,
  legs 12/−12 — torso/head above the top rail (y536), leaning.
- **Orange tabby cat** `.bk-cat` (hand-built SVG, not `bkAnimal`):
  body ellipse 84×54 `#f49b42`, stripes stroke `#d97c26` w10;
  tail `.bk-cattail` stroke `#e8873a` w24 curving up-right, stripe
  ticks `#c96a1e`; front legs stroke `#f49b42` w23, paws
  `#fbf7ec`; head `.bk-cathead` circle r50 at (−84,−38) `#f49b42`,
  ears `#e8873a` with inner `#f8bbd0`, forehead stripes `#d97c26`,
  muzzle `#fbe3c8`, eyes `#2b1c12` r7, nose `#e5638c`, mouth
  stroke `#a85b43`, whiskers `#fff6ea` w4.5; shadow
  `rgba(90,40,60,.3)`. Placed (1120,486) scale .98 — sitting **on**
  the top rail, head left toward Johnny.
- **Ball**: r40 `#e4573d`, seams `#fffaf0` w10, at x606 (left of
  Johnny, behind railing).

### 4.3 Animation timeline (p of 17.75 s)

Track shape (source comment): **2.5 s intro, five 2.65 s lines,
outro**. Code: `line=clamp(floor((p−.141)/.149),−1,5)` while
playing (−1 idle/intro): line 0 at p.141 (2.50 s), 1 at .290
(5.15 s), 2 at .439 (7.79 s), 3 at .588 (10.44 s), 4 at .737
(13.08 s), 5 (outro) at .886 (15.73 s). Lines: 0–1 “rain rain go
away / come again another day” (sad lean), 2 “little Johnny wants
to play” (points at ball), 3 “rain rain go to Spain” (waves it
away, rain blows sideways), 4 final line as rain fades, 5 outro.

| p | ≈s | Motion |
|---|---|---|
| idle | — | `rainAmt=.85` (rain already falling before song), Johnny sad lean, sun/rainbow 0, clouds centred |
| playing, p<.78 | <13.85 | `rainAmt=1`; rain layer opacity `rainAmt*.92`; streaks fall: group translate y `((t*720)%190)−190` (fast loop, 190 px cycle ≈.26 s), x 0 |
| line 3 (.588–.737) | 10.44–13.08 | Rain **blows sideways** (“go to Spain”): x translate `(p*900)%300` added |
| .78–.90 | 13.85–15.97 | **Rain goes**: `rainAmt=1−bkSeg(p,.78,.9)` smoothstep to 0; ripples fade with it |
| .86–1 | 15.27–17.75 | **Sun comes out**: `sunAmt=bkSeg(p,.86,1)`; sun opacity = sunAmt; rainbow opacity `sunAmt*.45`; grey wash opacity `1−sunAmt*.85`; clouds drift apart `drift=sunAmt*(i odd?+520:−520)` + sway sin(t*.4+i)*14, opacity `1−sunAmt*.55` |
| always | | Ripples: 4 ellipses phase `k=(t*.55+i*.25)%1`, rx 60→320, ry 11→41, opacity `rainAmt*(1−k)*.6` |
| lines −1,0,1,4 (default) | | Johnny **sad lean**: arms `44±sin(t*1.8)*5` (forearms on rail), head `13+sin(t*1.5)*3` bowed, bend 9, expr `sad`, blink t%4.2 |
| line 2 | 7.79–10.44 | **Points at his ball**: armL `96+sin(t*3.4)*10`, armR 52, head 8, bend 6, expr smile; ball full-size bounce |
| line 3 | 10.44–13.08 | **Waves rain away**: armR `150+sin(t*8)*24`, armL 36, head −4, bend 2, expr smile |
| sunAmt>.45 | p≳.92 | **Sunny laugh**: arms `142±sin(t*7)*18`, head −6, bend −4, expr laugh; bounce `|sin(t*5.4)|*16*sunAmt` once sunAmt>.5 |
| always | | Ball: `ballAmt=1` if line 2 or sunAmt>.4 else .35 (shrinks); pos (606, 826−|sin(t*3.2)|*54*ballAmt), rotate t*70, scale ballAmt |
| always | | Cat: head `rotate(sin(t*1.7)*8+shake*2, −84 −38)`, tail `rotate(sin(t*2.6)*14, 62 18)` |
| sunAmt .3–.8 | p≈.90–.96 | **Cat shakes rain off**: whole-body rot `shake=sin(t*26)*5°`, head adds shake*2 |
| sunAmt>.6 | | Hearts spawn (900,420) prob .06/frame |

Note the deliberate overlap: rain fades (.78–.90) *before* the sun
fully arrives (.86–1) and before the outro line (.886) — sky clears
during the last sung line, sun/rainbow peak at song end. Johnny’s
laugh pose (sunAmt>.45) also pre-empts the line-4 sad pose.
Tap-rain can push `rainAmt` back up: `if(taps.rain>0)
rainAmt=min(1,rainAmt+taps.rain)` — even in sunshine.

### 4.4 Tap interactions + voice/sound sequencing (cat/rain clips)

Hotspots (initial % → synced rect): `johnny` “Little Johnny”
38,26,20,56 → `[640,400,320,470]`; `cat` “Cat” 62,44,20,32 →
`[980,380,320,260]`; `rain` “Rain” 8,4,34,30 → `[120,20,560,280]`
(top-left sky/clouds).

All three taps use **`playName`** (duck song to 35%, name clip over
it, restore after clip+0.15 s) — **no pause, and no real cat or
rain recording is triggered by this builder**: the cat clip is the
spoken word “cat” (0.53 s), the rain clip the spoken word “rain”
(0.75 s). This differs from MacDonald/Mary animal taps
(pause→name→real recording→resume) — preserve the distinction.
Rain sound in-song, if any, is part of the song track; the visual
rain is the streak layer + ripples + drop particles.

| Tap | Clip | Visual feedback |
|---|---|---|
| Johnny | `playName('johnny')` (shared clip, 0.94 s) | single hop H38; while taps>.15 sunny laugh pose (arms 142±sin(t*7)*18) even in rain; 5 hearts at (800,380) |
| Cat | `playName('cat')` (0.53 s) | double hop H40 (`|sin(taps.cat*π*2)|*40*taps.cat`) off the railing; 5 hearts at (1120,500); head/tail sway continues |
| Rain | `playName('rain')` (0.75 s) | 12 drop particles at (700,240); `rainAmt` boosted by taps.rain (decays 1.1/s) — rain visibly thickens, can temporarily undo the sunny fade |

`tap()` here sets `taps[name]=1` unconditionally (no undefined
guard — only the three names exist).

### 4.5 Verbatim motion excerpt (trimmed)

```js
/* track: 2.5s intro, five 2.65s lines, outro — p fractions */
var line=playing?clamp(Math.floor((p-.141)/.149),-1,5):-1;
var sunAmt=bkSeg(p,.86,1);
var rainAmt=playing?(1-bkSeg(p,.78,.9)):0.85;
if(taps.rain>0) rainAmt=Math.min(1,rainAmt+taps.rain);
rainLayer.setAttribute('opacity',(rainAmt*.92).toFixed(2));
rainLines.setAttribute('transform','translate('+((line===3)?((p*900)%300):0).toFixed(0)+' '+(((t*720)%190)-190).toFixed(0)+')');
grey.setAttribute('opacity',(1-sunAmt*.85).toFixed(2));
clouds.forEach(function(c,i){
  var base=[420,1050,760][i], drift=sunAmt*(i%2?520:-520);
  c.setAttribute('transform','translate('+(base+drift+Math.sin(t*.4+i)*14).toFixed(0)+' '+[120,90,160][i]+') scale('+[1.35,1.15,1][i]+')');
  c.setAttribute('opacity',(1-sunAmt*.55).toFixed(2));
});
sun.setAttribute('opacity',sunAmt.toFixed(2));
rainbow.setAttribute('opacity',(sunAmt*.45).toFixed(2));
rippleEls.forEach(function(el,i){
  var k=(t*.55+i*.25)%1;
  el.setAttribute('rx',(60+k*260).toFixed(0));
  el.setAttribute('ry',(11+k*30).toFixed(0));
  el.setAttribute('opacity',(rainAmt*(1-k)*.6).toFixed(2));
});
/* Johnny leans on the railing, sad, then hopeful, then sunny */
var jBounce=Math.abs(Math.sin(taps.johnny*Math.PI))*38*taps.johnny+
  (sunAmt>.5?Math.abs(Math.sin(t*5.4))*16*sunAmt:0);
bkSet(johnnyCh.el,800,738-jBounce,1.14,0);
if(sunAmt>.45||taps.johnny>.15){
  bkPose(johnnyCh,{legL:12,legR:-12,armL:142+Math.sin(t*7)*18,armR:142-Math.sin(t*7)*18,head:-6,bend:-4});
  bkExpr(johnnyCh,'laugh',false);
}else if(line===2){
  /* little Johnny wants to play — points at his ball */
  bkPose(johnnyCh,{legL:12,legR:-12,armL:96+Math.sin(t*3.4)*10,armR:52,head:8,bend:6});
  bkExpr(johnnyCh,'smile',(t%3.8)>.12&&(t%3.8)<.24);
}else if(line===3){
  /* rain, rain, go to Spain — waves it away */
  bkPose(johnnyCh,{legL:12,legR:-12,armL:36,armR:150+Math.sin(t*8)*24,head:-4,bend:2});
  bkExpr(johnnyCh,'smile',(t%3.8)>.12&&(t%3.8)<.24);
}else{
  bkPose(johnnyCh,{legL:12,legR:-12,armL:44+Math.sin(t*1.8)*5,armR:44-Math.sin(t*1.8)*5,head:13+Math.sin(t*1.5)*3,bend:9});
  bkExpr(johnnyCh,'sad',(t%4.2)>.12&&(t%4.2)<.26);
}
var ballAmt=line===2||sunAmt>.4?1:.35;
ball.setAttribute('transform','translate(606 '+(826-Math.abs(Math.sin(t*3.2))*54*ballAmt).toFixed(0)+
  ') rotate('+(t*70).toFixed(0)+') scale('+ballAmt.toFixed(2)+')');
/* cat sits on the railing, shakes the rain off at the end */
var catBounce=Math.abs(Math.sin(taps.cat*Math.PI*2))*40*taps.cat;
var shake=sunAmt>.3&&sunAmt<.8?Math.sin(t*26)*5:0;
bkSet(cat,1120,486-catBounce,.98,shake);
catHead.setAttribute('transform','rotate('+(Math.sin(t*1.7)*8+shake*2).toFixed(1)+' -84 -38)');
catTail.setAttribute('transform','rotate('+(Math.sin(t*2.6)*14).toFixed(1)+' 62 18)');
if(sunAmt>.6&&Math.random()<.06) fx.spawn('heart',900,420,1);
```

Tap dispatch verbatim:

```js
tap:function(name){
  taps[name]=1;
  if(name==='johnny') playName('johnny');
  else if(name==='cat') playName('cat');
  else if(name==='rain'){ playName('rain'); fx.spawn('drop',700,240,12); }
  if(name==='johnny') fx.spawn('heart',800,380,5);
  if(name==='cat') fx.spawn('heart',1120,500,5);
},
```

---

## 5. Cross-rhyme porting checklist (faithful-port traps)

1. **Easing**: all `bkSeg` segments are smoothstep; verse/line
   indices and beat poses switch discretely. Johnny has no pose
   tweening between beats.
2. **Audio rules differ per tap type** — do not unify:
   animal taps (Mary lamb, MacDonald five) pause→name→**real
   recording alone**→resume; Johnny’s four taps pause→name→resume;
   person/object taps in Mary/MacDonald/Rain duck to 35% and name
   over the song; MacDonald barn/tractor/sun are silent visual taps;
   Rain cat/rain are spoken-word clips only, no real cat/rain sound.
3. **In-song answers are baked into the track** (MacDonald verse
   gaps §2.3, Mary ending); builders only animate the window.
   Johnny’s Papa-low/Johnny-bright voices are likewise in-track;
   the builder syncs poses to the 1.2 + n×1.95 s grid.
4. **Snaps, not tweens**: MacDonald featured/non-featured swap,
   Johnny spoon repositioning, Rain ball scale .35↔1, Mary kids’
   door-line start. Keep unless deliberately redesigning.
5. **Layer-order jokes**: Rain railing + rain in front of actors;
   Johnny spoon behind Johnny, table behind both characters;
   MacDonald farmer in front of animals, featured animal re-fronted
   per verse; Mary ball in actors layer, flowers/leaf in front.
6. **Deterministic scatter seeds** 91/101/111/121 with identical
   helper call order, or stones/grass/rain placement will differ.
7. **Hotspots move every frame** via `bkSyncHotspots` (1600×900 →
   %); initial % rects are first-frame only.
8. **Idle states are animated** (clouds, bell/flag, sun rays,
   tractor wheels/shudder, clock/bunting/pans, rain at .85,
   ripples, cat tail) — scenes are alive before the song starts,
   and `p` poses reset to idle when not playing (Mary walkK=0,
   MacDonald lineup, Johnny beat −1, Rain line −1 but rain on).
9. Reduced-motion: only MacDonald sun-ray speed checks it
   (11→3 °/s) in these four builders.
