# Nursery Rhymes — Porting Spec (Muse version quality bar)

Source: `~/workspace/ts-spaces/kids-ipad-games/index.html` lines 971–997 (CSS),
2240–2247 (HTML), 9226–15260 (JS). This is the reference implementation.
Port faithfully: same scene composition, motion timings, easing, colours,
proportions, tap behaviour and audio sequencing. Adapt to React; keep the
numbers.

## What it is

A listening place: twelve big picture buttons along the bottom; tap one and
the rhyme sings (recorded warm human voice over a soft music-box melody)
while a painted scene above acts out the rhyme, synced to song progress.
He can tap characters while it sings without breaking the song (three tap
modes below). No on-screen text except painted numbers in Buckle My Shoe.
No scores/timers. Leaving stops everything cold — no audio leak, ever.

## Art direction — recreated-original, book language

All scene art is **recreated original vector art** (inline SVG in DOM,
`.jj-book` layer) in the art language of Aarav's physical nursery-rhyme
book: painterly watercolour/gouache feel, brush texture and grain,
saturated colour, expressive elongated faces, big noses/ears, rounded
stone walls/paths, lush oversized leaves, warm light. **Book pages are
never pasted/copied as images** — characters are redrawn so they can
animate. Picker icons (`PICS`) are likewise original inline SVG
(100×100 viewBox), one per rhyme, book-style. The old three.js 3D stage
code still exists in the file but all 12 rhymes are in `BOOK_SCENES`, so
**no WebGL is used**; do not port the 3D engine for this place.

## Layout / picker (verbatim CSS, lines 971–997)

```css
.rhymes{background:linear-gradient(180deg,#101d3d 0%,#1d3260 55%,#2c4a72 100%)}
.rhyme-stage{position:absolute;left:0;right:0;top:0;bottom:var(--rhyme-bar-h,124px);overflow:hidden;touch-action:none}
.rhyme-fallback{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(90% 80% at 50% 35%,#35548c,#14264d 75%)}
.rhyme-fallback svg{width:min(46vh,70vw);height:min(46vh,70vw);filter:drop-shadow(0 24px 30px rgba(0,0,0,.45))}
.jj-book{position:absolute;inset:0;z-index:3;overflow:hidden;background:#d9edf2}
.jj-book svg{display:block;width:100%;height:100%}
.rhyme-hotspot{position:absolute;z-index:6;border-radius:28px;background:transparent;-webkit-tap-highlight-color:transparent}
.rhyme-hotspot:focus-visible{outline:4px solid #FFD93D;outline-offset:-4px}
.rhyme-bar{position:absolute;left:0;right:0;bottom:0;height:var(--rhyme-bar-h,124px);display:grid;grid-template-columns:repeat(12,minmax(0,1fr));align-items:center;gap:9px;padding:10px max(14px,env(safe-area-inset-right,0px)) calc(10px + env(safe-area-inset-bottom,0px)) max(14px,env(safe-area-inset-left,0px));box-sizing:border-box;background:linear-gradient(180deg,rgba(10,18,40,0),rgba(8,14,34,.55) 38%,rgba(8,14,34,.82))}
.rhyme-btn{width:min(88px,100%);aspect-ratio:1;justify-self:center;border-radius:26px;background:linear-gradient(160deg,rgba(255,255,255,.97),rgba(226,234,248,.92));box-shadow:0 6px 0 rgba(5,10,28,.45),0 14px 24px rgba(0,0,0,.28),inset 0 2px 0 #FFF;display:grid;place-items:center;transition:transform .25s,box-shadow .25s,background .25s}
.rhyme-btn svg{width:82%;height:82%;pointer-events:none;filter:drop-shadow(0 5px 6px rgba(30,45,80,.28))}
.rhyme-btn.playing{background:linear-gradient(160deg,#FFF3C4,#FFE29A);box-shadow:0 0 0 5px #F6B93B,0 6px 0 rgba(5,10,28,.45),0 18px 30px rgba(0,0,0,.32);transform:translateY(-7px) scale(1.04)}
.rhyme-btn:active{transform:scale(.95)}
.rhyme-vol{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));right:calc(76px + env(safe-area-inset-right,0px));width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.92);font-size:24px;display:grid;place-items:center;z-index:9;box-shadow:0 4px 0 rgba(10,16,40,.35),0 10px 20px rgba(0,0,0,.25)}
@media (max-width:900px){
  .rhymes{--rhyme-bar-h:186px}
  .rhyme-bar{grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;padding-top:8px}
  .rhyme-btn{width:min(78px,100%);border-radius:20px}
  .rhyme-vol{right:calc(70px + env(safe-area-inset-right,0px));width:48px;height:48px}
}
@media (max-height:520px){
  .rhymes{--rhyme-bar-h:96px}
  .rhyme-bar{grid-template-columns:repeat(12,minmax(0,1fr))}
  .rhyme-btn{width:min(76px,100%)}
}
```

- Stage fills everything above the picker bar (`--rhyme-bar-h` 124px
  default, 186px ≤900px wide with 6×2 grid, 96px short screens).
- Picker: 12 square picture buttons in one row (landscape), gap 9px,
  white rounded-26px tiles, icon SVG at 82%. Playing tile: warm yellow
  gradient, 5px `#F6B93B` ring, lifts `translateY(-7px) scale(1.04)`,
  .25s transitions. Press: `scale(.95)`.
- Volume toggle top-right (52px circle, 🔊/🔉): full volume default,
  softer = 0.75 opt-in, never near-silent. Not persisted.
- Default scene on entry: Twinkle (built, not singing).
- Tap playing rhyme's button = stop (scene freezes at final progress).
  Tap another = stop first, start new. Song end: scene settles at
  progress 1, playing ring clears. No auto-advance, no loop.

## Audio architecture

Two `<audio>` elements on the **same sprite** `assets/voice/rhymes.mp3`
(private content pack; ~4.94MB): `audio` = song, `nameAudio` = tap name
clips. Plus shared real-animal sprite `assets/sfx/animals.mp3` via the
global `animalSound(name,onDone)` sequencer. Asset deps by name only —
voice/animal files ship as private R2 content, never in the public repo.

Song offsets in sprite (seconds, verbatim `RHYMES`):

| id | label | start | dur |
|---|---|---|---|
| twinkle | Twinkle, Twinkle, Little Star | 0.00 | 16.68 |
| humpty | Humpty Dumpty | 17.58 | 13.08 |
| jackjill | Jack and Jill | 31.55 | 11.48 |
| buckle | One, Two, Buckle My Shoe | 43.93 | 13.68 |
| spider | Itsy-Bitsy Spider | 58.51 | 16.93 |
| teddy | Teddy Bear, Teddy Bear, Turn Around | 76.76 | 24.55 |
| bus | The Wheels on the Bus | 102.21 | 42.00 |
| headshoulders | Head, Shoulders, Knees and Toes | 145.11 | 29.00 |
| mary | Mary Had a Little Lamb | 188.79 | 45.05 |
| macdonald | Old MacDonald Had a Farm | 234.74 | 90.96 |
| johnny | Johnny Johnny Yes Papa | 345.12 | 36.10 |
| rain | Rain, Rain, Go Away | 390.54 | 17.75 |

Sprite composition notes (from code comments): Mary and Old MacDonald
appended in same warm voice/music-box; **real animal recordings are
baked into the gaps after each MacDonald verse and at the end of Mary**,
so the animal always answers alone, never over singing. Johnny:
call-and-response, Papa's warm voice + Johnny's little voice, 1.2s
intro, sixteen 1.95s lines, closing line. Rain: book's five lines incl.
"go to Spain", 2.5s intro, five 2.65s lines, outro.

Name clips (`NAME_CLIPS`, start/dur s): head 175.01/0.73, shoulders
176.09/1.24, knees 177.68/1.33, toes 179.36/1.39, eyes 181.10/2.00,
ears 183.45/1.02, mouth 184.82/1.03, nose 186.20/1.34, mary
326.60/1.07, lamb 328.42/1.66, school 330.84/0.83, children
332.42/0.97, cow 334.14/0.75, pig 335.64/0.89, duck 337.28/0.82,
sheep 338.85/0.73, horse 340.33/0.91, macdonald 341.99/1.48, johnny
382.12/0.94, papa 383.63/0.97, sugar 385.16/1.00, yum 386.73/1.74,
cat 409.19/0.53, rain 410.32/0.75.

### Three tap-audio modes (exact behaviour)

1. **`playName(part)` — duck, don't pause** (Head Shoulders body parts,
   Rain cat/rain, etc.): name clip at volume 1 on `nameAudio`; song
   ducks to `baseVol()*0.35`; after `clip.dur+0.15`s name pauses, song
   volume restores. Latest tap wins via `nameToken`.
2. **`sequencedNameAnimal(part, animal)` — pause → name → real animal
   alone → resume** (Mary's lamb, MacDonald farm animals): song pauses;
   name clip plays; after `clip.dur+0.22`s, `animalSound(animal,resume)`
   plays the real recording alone; only its completion resumes the song
   exactly where it left off. If no recording, resume immediately.
3. **`sequencedName(part)` — pause → answer → resume** (Johnny/Papa/
   sugar jar/spoon): same pause/resume, answer clip only, `+0.22`s pad.

All three: no-op when sound off; stop global voice + animal sound first;
token guards (`nameToken`, `animalTapToken`) make latest tap win and let
`stopRhyme()` cancel any pending resume — a stale resume can never fire.

### Stop / no-leak rules (contract)

`stopRhyme()`: clears end-check interval + name timer, bumps both
tokens, `stopAnimalSound()`, pauses both audio elements, restores song
volume, clears `current`, removes `.playing` from all buttons.
Called on: leaving the place (navigation hook also `stopLoop()`),
global mute toggle, sleep lock, entering a silent game, sound check,
tapping the playing button, tapping another rhyme (via `playRhyme`),
song end. `playRhyme` also stops global voice/SFX/globe voice first.
Render loop runs only while place is open and not sleep-locked; one bad
frame never stops the place (try/catch per frame).

### Progress-driven animation

Scenes animate from `progress()` =
`clamp((audio.currentTime - current.start)/current.dur, 0, 1)`, fed to
`api.update(elapsed, dt, progress, isPlaying)` every rAF frame
(`dt` capped 0.05s). Pausing the song (tap modes 2/3) freezes scene
progress; ambient idle motion uses `elapsed`. End detection: 200ms
interval, `currentTime >= start+dur-0.05` → `finalP=1`, stop.
Hotspots: transparent absolutely-positioned buttons (`.rhyme-hotspot`,
z-6, % coordinates per scene) over the painted SVG; click → `api.tap(name)`.

Verbatim core JS (audio sequencers + stop) is lines 9308–9411 of the
source; port token logic exactly. Key excerpts:

```js
function progress(){
  if(!current) return finalP;
  return Math.max(0,Math.min(1,(audio.currentTime-current.start)/current.dur));
}
function playName(part){ /* duck mode */
  var clip=NAME_CLIPS[part]; if(!clip) return;
  if(typeof soundOn!=='undefined' && !soundOn) return;
  nameToken++; var token=nameToken;
  if(nameTimer){ clearTimeout(nameTimer); nameTimer=null; }
  if(!current && typeof stopVoice==='function') stopVoice();
  nameAudio.volume=1; nameAudio.muted=false; audio.volume=baseVol()*0.35;
  try{ nameAudio.pause(); nameAudio.currentTime=clip.start; }catch(e){}
  var pr=nameAudio.play(); if(pr&&pr.catch) pr.catch(function(){});
  nameTimer=setTimeout(function(){
    if(token!==nameToken) return;
    try{ nameAudio.pause(); }catch(e){}
    audio.volume=baseVol(); nameTimer=null;
  },(clip.dur+0.15)*1000);
}
function stopRhyme(){
  if(timer){ clearInterval(timer); timer=null; }
  if(nameTimer){ clearTimeout(nameTimer); nameTimer=null; }
  nameToken++; animalTapToken++;
  if(typeof stopAnimalSound==='function') stopAnimalSound();
  try{ audio.pause(); }catch(e){}
  try{ nameAudio.pause(); }catch(e){}
  audio.volume=baseVol(); current=null;
  bar.querySelectorAll('.rhyme-btn').forEach(function(b){ b.classList.remove('playing'); });
}
```

## Picker icons (PICS) — recreated-original SVG, key colours

Each icon is a 100×100 inline SVG mini-scene (full markup lines
9284–9306; port verbatim or redraw to match). Signature elements:
Twinkle — stone arched window `#9a8468`, warm `#f7c948` light, boy,
white dog, owl on branch, gold star `#f6b93b` with face, navy `#243a75`.
Humpty — egg `#f7d774`, red bowtie `#d92b20`, colourful stone wall
(`#c94f42 #3e7cb1 #f6b93b #9b59b6 #57b84b #e5638c #d9b87e`), flying hat.
Jack & Jill — green hill `#a9c62e`, stone path `#e3c493`, red-roof well,
Jill red hair `#e85d10`/teal dress `#35a3ae`, pink pail `#d81b74`.
Buckle — cowboy-hat girl, overalls `#2c5a9e`, giant red shoe `#d92b20`,
white chicken, painted 1/2, pink fence `#e5638c`. Spider — round brown
spider `#6d4c41` big eyes, grey waterspout `#9aa3ad`, red stone wall,
puddle `#7fd4f7`, rain streaks. Teddy — brown bear `#b98a5e`, cream
belly `#e8cfa0`, red bowtie, rug, "Z". Bus — yellow bus `#f7b731`,
kids in windows, wipers, door. Head Shoulders — boy arms up, red shirt
`#e4573d`, sun, grass. Mary — blue dress `#3e7cb1`, fluffy lamb, stone
path, schoolhouse red roof. MacDonald — red barn `#c94f42`, cow, farmer
straw hat. Johnny — Papa moustache/green shirt `#4e7a5a`, Johnny yellow
`#f6b93b`, sugar jar, spoon, bunting. Rain — Johnny yellow shirt
`#f2c41c`, pink railing `#f06292`, orange tabby `#f49b42`, stone wall,
red roof `#c22e3a`, banana leaves `#57ad3e`, rain streaks `#eaf6fc`.

## Asset dependencies (by name only)

- `assets/voice/rhymes.mp3` — all singing + name clips (private pack).
- `assets/sfx/animals.mp3` — real animal recordings via `animalSound`
  (private pack; licences checked before any redistribution).
- No images: every scene + icon is code-drawn SVG. No family photos,
  no book page scans, no child data.

---
# Nursery Rhymes port-spec fragment A — shared painted-scene toolkit + Jack and Jill (book edition)

Source: `~/workspace/ts-spaces/kids-ipad-games/index.html` lines 9964–12882 + 12883–13246.
Note on range: `buildJackJill()` itself is only the first ~500 lines of that range (9964 to just before `buildBuckle()`); the remainder of 9964–12882 is legacy Three.js builders for other rhymes (Buckle/Spider/Teddy/Bus/HeadShoulders/Mary/MacDonald/Johnny helpers), superseded for those rhymes by the `bk*` book builders that follow the toolkit. This fragment covers the toolkit (12883–13246) and Jack and Jill fully, per assignment. A few load-bearing facts just outside the range (CSS, song sprite timing, easing primitives, hotspot DOM creation) are included and marked as such, because the port cannot be faithful without them.

**Art provenance (must preserve):** all artwork is recreated-original SVG drawn in code in the *art language* of Aarav's physical nursery-rhyme book (painterly watercolour/gouache, visible brush texture, saturated colour, elongated expressive faces with big noses and ears, rounded stone walls/paths, oversized leaves, warm light). It is **never pasted book pages/images**. Manoj approved the Jack and Jill prototype ("Lgtm, apply it for others"), after which every rhyme got a book-edition scene via the `bk*` builders. No voice files, family photos, or book images are reproduced here; assets are named only.

---

## 1. Shared painted-scene toolkit (`bk*`, lines 12883–13246)

### 1.1 How scenes render: DOM + inline SVG, no canvas/WebGL

- Each book scene is a plain DOM `<div class="jj-book bk-book">` appended to the rhyme `stage`, containing **one inline SVG** built as a string (`innerHTML`). Book scenes need no WebGL (`scene:null` returned; the host skips the Three.js renderer for `BOOK_SCENES` ids — outside-range host code).
- Coordinate system is fixed **1600×900** for every scene: `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">` — i.e. cover-fit/crop, never letterbox; artwork deliberately bleeds past the edges (sky rect at −220,−160 sized 2040×1220, foreground leaves at y≈1030) so cropping on other aspect ratios still looks painted.
- Structure emitted by `bkScene(pfx,label,sky,inner)`:
  1. `<defs>` from `bkDefs` (below),
  2. `<g class="bk-world">…inner…</g>` — the whole painted world, so a per-frame camera transform can be applied to this one group,
  3. a full-frame **grain rect** (`filter:url(#<pfx>Grain)`, opacity .16, `pointer-events:none`),
  4. a full-frame **vignette/frame rect**: no fill, `stroke:rgba(120,80,40,.18)`, `stroke-width:26`, pointer-events none.
- `aria-label="<label>, painted like the book"` on the wrap; SVG itself `aria-hidden="true"` (the tappable buttons carry the labels, §1.5).
- CSS (outside range, lines 977–980, verbatim — this is all the CSS the book scenes use; **there are no CSS keyframe animations anywhere in the book edition**, all motion is JS-driven per frame, §1.4):

```css
.jj-book{position:absolute;inset:0;z-index:3;overflow:hidden;background:#d9edf2}
.jj-book svg{display:block;width:100%;height:100%}
.rhyme-hotspot{position:absolute;z-index:6;border-radius:28px;background:transparent;-webkit-tap-highlight-color:transparent}
.rhyme-hotspot:focus-visible{outline:4px solid #FFD93D;outline-offset:-4px}
```

(The stage itself sits above a bottom rhyme-picker bar: `.rhyme-stage{position:absolute;left:0;right:0;top:0;bottom:var(--rhyme-bar-h,124px);overflow:hidden;touch-action:none}`.)

- Builder contract (same for Jack and every `bk*` rhyme): a builder returns `{scene:null, hotspots:[{name,label,x,y,w,h}…], tap:function(name){…}, update:function(t,dt,p,playing){…}}` where `t` = seconds elapsed in the place (monotonic, keeps running when not singing — idle life), `dt` = frame delta clamped to ≤0.05s, `p` = song progress 0..1 derived from the audio element's `currentTime` (not from a JS clock — see §3.1), `playing` = a song is currently sounding. Host loop is `requestAnimationFrame`, only while the Rhymes place is open and not sleep-locked; one bad frame is caught and never stops the place.

### 1.2 Painterly techniques (the "book look", in order of importance)

1. **Displacement "rough edge" filters** — the single biggest contributor. Every large shape group gets `filter="url(#<pfx>Rough)"` (or `Soft` for actors) so straight vector edges wobble like a loaded brush:

```js
// bkDefs(pfx,sky) — verbatim essentials
'<linearGradient id="'+pfx+'Sky" x1="0" y1="0" x2="0" y2="1">' +
  '<stop offset="0" stop-color="'+sky[0]+'"/><stop offset=".55" stop-color="'+sky[1]+
  '"/><stop offset="1" stop-color="'+sky[2]+'"/></linearGradient>' +
'<radialGradient id="'+pfx+'Glow" cx=".5" cy=".5" r=".5">' +
  '<stop offset="0" stop-color="#fff6cf" stop-opacity=".95"/>' +
  '<stop offset=".55" stop-color="#ffedb0" stop-opacity=".45"/>' +
  '<stop offset="1" stop-color="#ffedb0" stop-opacity="0"/></radialGradient>' +
'<filter id="'+pfx+'Rough" x="-5%" y="-5%" width="110%" height="110%">' +
  '<feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="11" result="n"/>' +
  '<feDisplacementMap in="SourceGraphic" in2="n" scale="13"/></filter>' +
'<filter id="'+pfx+'Soft" x="-5%" y="-5%" width="110%" height="110%">' +
  '<feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="4" result="n"/>' +
  '<feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>' +
'<filter id="'+pfx+'Grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="8"/>' +
  '<feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.18  0 0 0 0 0.08  0 0 0 0.55 0"/></filter>'
```

   `Rough` = displacement scale 13 (hills, walls, paths); `Soft` = scale 5 (characters/actors, so faces stay readable); `Grain` = high-frequency fractal noise tinted warm brown (0.25/0.18/0.08) at .16 opacity over *everything* including characters — the paper/gouache tooth. Each scene passes a unique `pfx` so gradient/filter IDs never collide.
2. **Brush-wash strokes** (`bkWash`): dozens of long, thick, round-capped, semi-transparent horizontal-ish quadratic strokes in 3–4 neighbouring hues laid over flat fills (sky, hill). Length 60–190, width caller-chosen (sky 22–52 @ op .22; hill 14–34 @ op .4), opacity jittered `op*rr(.5,1)`. This is what stops fills looking like flat vector.
3. **Grass strokes** (`bkGrass`): 90–370 short curved tapered strokes per scene, len 16–46, width 3–6, opacity .35–.85, palette default `['#7fae2e','#93c23a','#6d9c26','#a9cf4a','#5d8a20']`, leaning randomly ±12.
4. **Rounded stones with a painted highlight** (`bkStoneWall`, and Jack's path `stones`): every stone is an ellipse (rx jittered .42–.52 of cell, ry .4–.5) in a warm grey/brown palette plus a short `rgba(255,244,220,.5)` arc stroke across its top — read as gouache highlight, not outline. Rows offset by half a stone on alternate rows. **There are essentially no dark outlines anywhere**; form comes from saturated flat shapes + one lighter highlight stroke + one darker shade shape.
5. **Deterministic seeded scatter**: `bkRng(seed)` is a Lehmer LCG, `s=(s*16807)%2147483647`, returning `rr(a,b)` in [a,b). Every scene seeds it (Jack: seed 7) so the painting is identical on every open/device — port must keep seeded RNG, not `Math.random`, for all static scatter (particles are the only `Math.random` users).
6. **Warm light**: sky is always a 3-stop vertical gradient ending in a warm cream; a big soft radial `Glow` sun disc (r≈270) sits behind clouds; shadows under characters/props are soft dark-green ellipses `rgba(50,60,30,.32)`, never grey/black.
7. **Saturated, slightly non-naturalistic colour**: purple pines, lime hill, magenta pail, teal dress, flame-orange hair. Colour is specified as literal hex throughout (no CSS variables in scenes).

### 1.3 Toolkit helpers (complete inventory, 12883–13246)

| Helper | Signature | What it emits / does |
|---|---|---|
| `bkRng` | `bkRng(seed) → rr(a,b)` | Seeded LCG (above). |
| `bkSeg` | `bkSeg(p,a,b)` | Eased segment of song progress: `ease(clamp((p-a)/(b-a),0,1))`. The backbone of every timeline. |
| `bkDefs` | `bkDefs(pfx,sky[3])` | Sky gradient, glow, Rough/Soft/Grain filters (verbatim above). |
| `bkScene` | `bkScene(pfx,label,sky,inner) → wrap div` | Assembles + appends scene (§1.1). |
| `bkWash` | `bkWash(rr,n,x0,x1,y0,y1,cols,wMin,wMax,op)` | Brush-wash strokes (§1.2.2). |
| `bkGrass` | `bkGrass(rr,n,x0,x1,y0,y1,cols?)` | Grass strokes (§1.2.3). |
| `bkPine` | `bkPine(x,y,s,colA,colB)` | 4-tier pine: trunk `M-7 0 L0 -120 L8 0 Z` fill `#5d4632`; tiers `[cy,halfW,h]` = `[-95,58,120],[-165,46,105],[-228,33,92],[-282,20,72]`, alternating colA/colB, each tier a scalloped quadratic blob + `rgba(255,255,255,.28)` width-6 highlight sweep. Total height ≈354·s. |
| `bkFlower` | `bkFlower(x,y,s,petal)` | Stem curve to −58, one leaf, 5 petals (ellipse rx19 ry15 at radius 21 around (0,−64), rotated), centre `#f7b731` r11 + `#ffe08a` glint. |
| `bkLeaf` | `bkLeaf(x,y,s,rot,colA,colB)` | Oversized foreground leaf ~300 tall, centre vein + 3 side veins in colB, white .35 highlight. Used cropped at frame corners. |
| `bkCloud` | `bkCloud(x,y,s,fill,cls)` | 4 overlapping ellipses (120×36 main + offsets), class `bk-cloud` default so update() can drift them. |
| `bkStarPath` | `bkStarPath(r)` | 5-point star path, inner radius .48r, starting at top. |
| `bkStoneWall` | `bkStoneWall(rr,x,y,w,h,cols,sw,sh)` | Backing rect in last palette colour + jittered highlighted ellipse stones (§1.2.4). |
| `bkRainLines` | `bkRainLines(rr,n,cls)` | n slanted rain strokes `#cfe8f7`, len 46–92, dx=−.28·len, width 3–5.5, op .35–.8, scattered x −100..1700, y −260..900 (overscan for falling wrap). |
| `bkFace` | `bkFace(skinD,opts?)` | The book face (§1.4). `opts.mustache` colour adds a moustache. |
| `bkHair` | `bkHair(style,col,colD)` | Styles: `flame` (Jill's), `pigtails` (+red bobbles `#d92b20`), `bun`, `spiky`, `curly` (7 circles), `long`, default `cap` (Jack's swoop). All drawn in head space, top ≈ −285 (flame ≈ −360). |
| `bkKid` | `bkKid(o)` | Full rigged child (§1.4). Options: `cls, skin, skinD, dress, shirt, shirtD, trim, pants, pantsD, stripes, check, overall, patch, buttons, bowtie, socks, shoes, shoesD, sleeve, sleeveD, legCol, legColD, hairStyle, hair, hairD, hat, mustache`. |
| `bkRig` | `bkRig(el) → ch` | Caches sub-groups (upper/legL/legR/armL/armR/head/eyes/eyesShut/smile/sad/mouthO/laugh/shadow/hair), applies neutral pose. |
| `bkPose` | `bkPose(ch,{legL,legR,armL,armR,bend,head})` | Sets limb rotations in degrees (verbatim §1.4). |
| `bkExpr` | `bkExpr(ch,mode,blink)` | mode ∈ `smile/sad/o/laugh`; laugh or blink ⇒ shut eyes. |
| `bkSet` | `bkSet(el,x,y,scale,rot,flip)` | `translate/rotate/scale(±scale,scale)` on a character/prop group. |
| `bkParticles` | `bkParticles(fx) → {spawn(kind,x,y,n), step(dt)}` | SVG particle pool (§1.4). Kinds: `heart, star, note, drop` (default). |
| `bkSyncHotspots` | `bkSyncHotspots(spots)` | Repositions DOM hotspot buttons from 1600×900 coords (§1.5). |
| `bkWalkPose` | `bkWalkPose(ch,t,amount,inner)` | Standard walk cycle (§1.4). |

Jack predates the toolkit and defines local equivalents (`faceSVG`, `jackSVG`, `jillSVG`, `rig`, `limbs`, `expression`, `setChar`, `spawn`, `seg`, `stones`, `grassStrokes`, `brushWash`, `pine`, `flower`, `bigLeaf`) with identical geometry/palettes; the toolkit is those helpers generalised (plus `bkCloud/bkStarPath/bkStoneWall/bkRainLines/bkHair/bkKid` options). A port may implement Jack on the toolkit, but must match Jack's exact numbers in §2 where they differ (noted inline: e.g. Jack's rig has no `.bk-upper` bend group and no sad mouth; arm/leg pivots differ by a few px).

### 1.4 Character rig, face, pose, particles (verbatim motion essentials)

**Face** (`bkFace`/`faceSVG`, head space; head shape itself is `M-44 -196 q-4 -66 44 -72 q50 4 48 66 q-2 44 -26 60 q-22 14 -44 0 q-20 -16 -22 -54z` — elongated, ~92 wide × ~126 tall): big ear ellipse at (47,−196) rx15 ry21 in skinD (+ inner-ear arc; toolkit adds a smaller far ear at (−46,−194) rx11 ry17 — Jack's original has only the near ear); eyes two vertical ellipses (±17,−212) rx5.5 ry10 fill `#2b1c12`; shut-eyes = two `q9 -9 18 0` arcs width 5; brows width-5 `rgba(70,40,25,.75)` arcs at y≈−233; **big nose**: `M2 -208 q14 16 6 30 q-6 9 -18 5` stroke `rgba(160,90,55,.8)` width 6, no fill; cheek blush ellipses `rgba(244,130,110,.55/.5)` at (−34,−182)/(36,−184); mouths (exactly one visible, toggled by `display`): smile `M-16 -162 q17 15 36 2` stroke `#8a3b2e` w6; sad (toolkit only) `M-14 -154 q16 -13 34 -2`; "o" ellipse (2,−158) rx13 ry17 fill `#7e2a2a` + tongue `#e06a7a`; laugh open mouth `#7e2a2a` with tongue + `#fff8ee` teeth band. Laugh forces shut (happy) eyes.

**Body** (`bkKid`): origin at the hips; shadow ellipse (0,112) rx72 ry15; legs drawn 0→+112 (thick round-cap strokes width 27, shoe blob + `#fff3e2` sole line + white laces), arms 0→+92 (width 24, sleeve blob, hand circle r15); torso either dress (trapezoid −160→−22, hem trim, fold strokes) or shirt+pants (−158→−30 shirt, −34→+10 pants) with optional stripes/check/overall/buttons/bowtie. Draw order: shadow, legL, legR, then `.bk-upper` group containing armL, armR, torso, head — so `bend` rotates arms+torso+head together about (0,−94). After `bkPose` pivots are applied, feet land ≈ +18 and head top ≈ −285 (flame hair ≈ −360) in character space; scenes place/scale accordingly (typical scale .7–1.15).

```js
function bkPose(ch,o){           // angles: degrees out from hanging down
  o=o||{};
  ch.legL.setAttribute('transform','translate(-19 -94) rotate('+(o.legL||0).toFixed(1)+')');
  ch.legR.setAttribute('transform','translate(19 -94) rotate('+(o.legR||0).toFixed(1)+')');
  ch.armL.setAttribute('transform','translate(-42 -146) rotate('+(o.armL||0).toFixed(1)+')');
  ch.armR.setAttribute('transform','translate(42 -146) rotate('+(-(o.armR||0)).toFixed(1)+')');
  if(ch.upper) ch.upper.setAttribute('transform','rotate('+(o.bend||0).toFixed(1)+' 0 -94)');
  if(ch.head) ch.head.setAttribute('transform','rotate('+(o.head||0).toFixed(1)+' 0 -190)');
}
function bkExpr(ch,mode,blink){
  ch.smile.style.display=mode==='smile'?'':'none';
  ch.sad.style.display=mode==='sad'?'':'none';
  ch.mouthO.style.display=mode==='o'?'':'none';
  ch.laugh.style.display=mode==='laugh'?'':'none';
  var shut=mode==='laugh'||blink;
  ch.eyes.style.display=shut?'none':''; ch.eyesShut.style.display=shut?'':'none';
}
function bkSet(el,x,y,scale,rot,flip){
  el.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+(rot||0).toFixed(1)+
    ') scale('+((flip?-1:1)*scale).toFixed(3)+' '+scale.toFixed(3)+')');
}
function bkWalkPose(ch,t,amount,inner){   // inner = {side,deg} pins the carrying arm
  var s=Math.sin(t*7.2)*30*amount;
  bkPose(ch,{legL:s,legR:-s,
    armL:inner&&inner.side<0?inner.deg:-Math.sin(t*7.2)*24*amount,
    armR:inner&&inner.side>0?inner.deg: Math.sin(t*7.2)*24*amount,
    head:Math.sin(t*1.8)*2.5});
}
```

Note the arm sign convention: `bkPose` negates `armR`, so positive arm angles swing both arms *outward/up* symmetrically (142 ≈ arms up in celebration, 52 ≈ reaching sideways to carry, 118 ≈ reaching up/forward to fetch). Walk cycle: legs ±30°·amount, free arm ∓24°, frequency 7.2 rad/s (≈1.15 Hz), head sway ±2.5° at 1.8 rad/s. Characters are **never flipped** to face travel direction in Jack (front-facing book style throughout); `flip` exists for other rhymes.

**Easing primitives** (host, lines 9418–9421, verbatim — every timeline depends on these exact curves):

```js
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function lerp(a,b,t){ return a+(b-a)*t; }
function ease(t){ t=clamp(t,0,1); return t*t*(3-2*t); }   // smoothstep
function damp(cur,target,rate,dt){ return lerp(cur,target,1-Math.exp(-rate*dt)); }
function bkSeg(p,a,b){ return ease(clamp((p-a)/(b-a),0,1)); }
```

So every `seg/bkSeg` phase eases in *and* out with smoothstep; positions are `lerp` between keyframe values by eased segment progress. There is no other easing (no bounce/spring) except sinusoidal idle/walk/flail terms layered on top. `reduced` = `matchMedia('(prefers-reduced-motion: reduce)')` — in Jack it only zeroes the parallax sway; walk/tumble still play (preserve or improve deliberately, but note current behaviour).

**Particles** (`bkParticles`, Jack's `spawn` is the same minus star/note shapes): kinds `heart` (path `M0 10 C-16 -8 -34 4 0 30 C34 4 16 -8 0 10Z`, fill alternating `#f06292/#e91e8c`), `star` (`bkStarPath(15)`, `#f7b731`), `note` (quaver path, `#7a4a8e/#e4573d`), else `drop` (circle r 5–11, `#4fc3f7`). Spawn jitter x ±40, y −15..+15; velocity vx ±70, vy −(90..240); life .9–1.6s; scale .7–1.5; rotation ±25° + 40°/s. Gravity: hearts/notes float up (−60 px/s²), drops/stars fall (+520 px/s²). Opacity fades linearly `1−life/max`; element removed at end of life. Particles live in a dedicated `<g class="jj-fx">`/fx group above actors, below foreground.

### 1.5 Hotspot system

- Hotspots are **real DOM `<button class="rhyme-hotspot">`** elements overlaid on the stage (z-index 6, above the SVG z-3), transparent, 28px radius, `aria-label` = hotspot label, gold focus ring. They are created by the host from the builder's `hotspots` array (initial x/y/w/h in **percent** of stage) and each `click` calls `api.tap(name)`. No text is shown on screen (standing rule); labels are for assistive tech only.
- Because characters move, `update()` **re-glues the buttons to the actors every frame** from 1600×900 scene coordinates: `left = x/16 %`, `top = y/9 %`, `width = w/16 %`, `height = h/9 %` (i.e. ÷16, ÷9 because 1600/100=16, 900/100=9). Toolkit version:

```js
function bkSyncHotspots(spots){   // spots: [[x,y,w,h],…] in 1600×900 coords, same order as hotspots[]
  var btns=stage.querySelectorAll('.rhyme-hotspot');
  for(var b=0;b<btns.length&&b<spots.length;b++){
    if(!spots[b]) continue;
    btns[b].style.left=(spots[b][0]/16)+'%';  btns[b].style.top=(spots[b][1]/9)+'%';
    btns[b].style.width=(spots[b][2]/16)+'%'; btns[b].style.height=(spots[b][3]/9)+'%';
  }
}
```

  Order coupling is load-bearing: `spots[i]` must correspond to `hotspots[i]`; `null` leaves a button where it was. Targets are deliberately huge (Jack: ~190×310 scene px ≈ 12%×34% of stage) for toddler fingers.
- Tap feedback pattern (all rhymes): `tap(name)` sets `taps[name]=1` and spawns particles immediately; `update()` decays `taps[k] -= dt*1.4` (clamped ≥0, so ~0.71s of feedback) and converts it to motion via `|sin(taps·π)|·amplitude·taps` hops/waves. Tapping never interrupts the song. Where a rhyme has recorded name clips, the builder's `tap` also calls the host's `playName/sequencedName/sequencedNameAnimal` (song ducks to 35% or pauses, name plays, then animal recording alone, then song resumes — name/animal/singing never overlap). **Jack and Jill has no name clips** (§2.5).

---

## 2. Jack and Jill — full spec (`buildJackJill`, prototype book scene)

### 2.1 Song sync facts

- Rhyme id `jackjill`, label "Jack and Jill". Song is a segment of the single sprite asset **`assets/voice/rhymes.mp3`** (named only): `start:31.55, dur:11.48` (host table, outside range). Warm recorded human singing voice over soft music-box melody; no background/ambient music beyond the song itself.
- `p = clamp((audio.currentTime − 31.55)/11.48, 0, 1)` while playing; when stopped mid-song `p` freezes at the stop point (`finalP`); at natural end `p=1` (final laughing tableau holds); before first play / after reset `p=0` and `playing=false` (idle tableau, §2.4.0). The in-code comment rounds this to "synced to the singing (11.5s)". All segment boundaries below are given as `p` and as seconds into the 11.48s song (`p×11.48`).
- Leaving the place, muting, sleep, or tapping another rhyme stops the song and loop completely (no audio leak); tapping the Jack-and-Jill picture button again stops it. Characters remain tappable while it sings without interrupting.

### 2.2 Scene composition / layers (back → front, 1600×900)

Local helpers are Jack's originals (seed 7): `rnd/rr`, `pathPoint`, `stones`, `grassStrokes`, `brushWash`, `pine`, `flower`, `bigLeaf`, `faceSVG`, `jackSVG`, `jillSVG`, `pailSVG`, `wellSVG`. Defs use prefix `jj`: `jjSky` (#a8d4ea → #d9edf2 @.45 → #f2f3da), `jjHill` (diagonal #c4d93e → #a9c62e @.5 → #7fae2e), `jjHillFar` (#9dbf6a → #759c4e), `jjSun` glow, `jjRough` (scale 13), `jjRoughSoft` (scale 5), `jjGrain` — same filter parameters as toolkit §1.2.

1. **Sky**: overscan rect (−220,−160, 2040×1220) `url(#jjSky)`; sun glow circle (250,120) r270; `brushWash(12, x −80..1500, y 20..300, ['#ffffff','#e6f2f4','#f4f6e8'], w 22..52, op .22)`.
2. **`.jj-layer-far`** (`filter:jjRough`, parallax ×0.5): far hill silhouette `M-220 620 Q120 380 430 470 Q700 545 900 430 Q1250 250 1820 470 L1820 1060 L-220 1060 Z` fill `url(#jjHillFar)` opacity .8; six purple pines: (120,560,1.15,#6d5a8f/#584a7d), (225,600,.9,#7a669e/#63518a), (1330,540,1.25,…), (1465,590,1,…), (1215,500,.8,#584a7d/#4a3d6b), (60,640,.85,#63518a/#524276).
3. **`.jj-clouds`** (white, opacity .92): three 4-ellipse clouds, bases (330,130,s1), (1240,105,s.85), (820,74,s.6, op .8); drift in update (§2.4).
4. **`.jj-layer-hill`** (the steep lime hill + path):
   - Main hill (`jjRough`): `M-220 1060 L-220 760 Q180 700 380 585 Q560 478 700 360 Q830 250 960 205 Q1120 155 1280 300 Q1460 460 1560 700 L1820 820 L1820 1060 Z` fill `url(#jjHill)` — crest at ≈(960,205) where the well sits.
   - Shaded right flank (`jjRough`, `#8fbc2c` op .55): `M960 205 Q1120 155 1280 300 Q1460 460 1560 700 L1820 820 L1820 1060 L1180 1060 Q1160 640 1080 420 Q1010 270 960 205Z`.
   - `brushWash(30, 60..1500, 300..880, ['#cfe35a','#9cc733','#b7d63f','#86b52b'], 14..34, .4)`.
   - **Winding stone path**: polyline through `PTS = [[250,845],[430,760],[545,650],[600,540],[700,455],[815,385],[895,300],[955,238]]` (bottom-left → well), stroked twice round-cap/join with `jjRough`: width 168 `#e3c493`, then width 128 `#d9b87e` op .8. Then, in a `jjRoughSoft` group, `stones(120, spread 58, r 14..34)` + `stones(80, spread 42, r 9..20)`: each stone placed at a random path parameter k with perpendicular-ish offset `(rnd*2−1)·spread·(1−.35k)`, y-offset .32× that ±8, rx shrunk by `(1−.3k)` toward the top (perspective), ry = rx·(.55–.75), palette `['#c49a63','#b98a56','#d3ab72','#a87c4c','#e0bc85','#b0824f']`, opacity .75–1, plus cream highlight arc. (200 stones total.)
   - `grassStrokes(210, 0..1600, 360..920)`; four mid pines (1185,470,1.05), (340,520,.95), (1420,650,1.2), (150,720,1.05) in the purple palette; flowers (760,800,.8,#f06292), (980,860,1,#ff8a3d), (1180,760,.75,#e91e8c), (860,700,.65,#ffffff); `grassStrokes(160, 620..1600, 420..920)`; foreground flowers (180,880,1.25,#e91e8c), (300,905,.95,#f06292), (1240,885,1.15,#e91e8c), (1380,910,.9,#ff8a3d), (1120,845,.8,#f06292), (470,860,.75,#ff8a3d). Pink flowers are a book signature — keep.
5. **`.jj-well-wrap`** at `translate(1035 240) scale(.88)` — the well (§2.3), static except tap bounce / rope dip.
6. **`.jj-actors`** (`filter:jjRoughSoft`): `jillSVG() + jackSVG() + pailSVG()` in that DOM order (Jill behind Jack, pail in front of both).
7. **`.jj-fx`**: particle layer.
8. **`.jj-layer-fore`** (parallax ×−1, i.e. counter-sway): four oversized leaves cropped by the frame corners — bigLeaf(−30,1030,1.2,−18°,#3e8a2e/#2c6b20), (150,1030,1.05,12°,#4da338/#357a26), (1620,1015,1.5,18°,…), (1470,1035,1,−14°,#57ad3e/#3c852c); flowers (90,915,1.35,#e91e8c), (1520,920,1.3,#f06292); `grassStrokes(90, −40..1640, 820..940)`.
9. Grain rect (op .16) + brown frame stroke (26, rgba(120,80,40,.18)) over everything.

**Path maths** (characters and pail travel this curve; Catmull-Rom through PTS):

```js
var PTS=[[250,845],[430,760],[545,650],[600,540],[700,455],[815,385],[895,300],[955,238]];
function pathPoint(k){
  k=clamp(k,0,1)*(PTS.length-1);
  var i=Math.min(PTS.length-2,Math.floor(k)), f=k-i;
  var p0=PTS[Math.max(0,i-1)],p1=PTS[i],p2=PTS[i+1],p3=PTS[Math.min(PTS.length-1,i+2)];
  function cr(a,b,c,d){ return .5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f*f*f); }
  return {x:cr(p0[0],p1[0],p2[0],p3[0]),y:cr(p0[1],p1[1],p2[1],p3[1])};
}
```

### 2.3 Characters & props (appearance / colours)

Both children use the book face (§1.4; Jack version: single near ear, mouths smile/o/laugh only). Character space: shadow at cy+6, feet ≈+16 after rig pivots, head top ≈−285 (Jill's flame hair ≈−360). Rig pivots (Jack-specific, set once then every frame by `limbs`): Jack arms (±42,−148), legs (±20,−96); Jill arms (±36,−146), legs (±19,−92). No upper-body bend group; head rotates about (0,−190).

- **Jack** (`.jj-jack`): skin `#f6c391`, shade `#eaa878`. Hair: dark red-brown cap swoop `#6e2418` with highlight strokes `#9c4630` (w9) and `#b45a3c` (w6, op .8). Shirt: off-white `#f4f6f8` with 5 horizontal stripes `#5b7fa6` w7 op .8, collar shade `#dfe7ee`, sleeves `#eef2f5/#e2e9ef`. Shorts/pants navy `#3c4a7a`, waistband `#2f3a63`, stitch lines rgba white .25. Legs bare skin; **red trainers** `#d92b20` (far foot `#c22418`), cream sole `#fff3e2` w8, white laces. Shadow ellipse rx72 ry15 `rgba(60,80,20,.35)`.
- **Jill** (`.jj-jill`): skin `#f8cfa5`, shade `#efb98a`. **Flame hair** (`.jj-flame`, separately animated): outer flame `#e85d10`, inner `#f5821f`, highlight stroke `#ffb347` w9, shade stroke `#c94a08` w7 op .8 — tall flickering teardrop rising ~170 above the head. Dress teal `#35a3ae`, yoke/sleeves `#2e8b96` (far sleeve `#277985`), hem trim `#7fd4d9`, fold strokes `rgba(20,90,100,.45)` w7, two gold buttons `#f7b731` r8. White socks `#fff6ea`; black shoes `#33302e` (far `#26231f`). Shadow rx68 ry14.
- **Pink pail** (`.jj-pail`): body magenta `#d81b74`, lit side `#f06292`, shade side `#ad1457`, rim ellipse `#f48fb1`, handle arc + lugs `#880e4f` w8, white sheen stroke op .4; water (`.jj-pail-water`, opacity animated) ellipse `#29b6f6` + wave stroke `#b3e5fc`. ~104 wide × ~125 tall incl. handle; ground shadow rx58.
- **Well** (`.jj-well`, local space, placed 1035,240 scale .88): stone drum — base `#8a7a62`, 4 rows × 5 offset ellipse stones rx21 ry15 palette `['#a89a86','#97876f','#b7a892','#8a7a62']` with cream highlights; mouth ellipse `#6d5f4b`, water `#17384a` with `#2e6b8a` sheen + `#9fd8ef` ripple strokes; two posts `#7a4a2b` w17 (highlight `#96683a`); crank group (`.jj-crank`): axle `#8a5a34` w15, drum `#a5763f` w19, handle to (121,−66) knob `#7a4a2b`; rope bucket group (`.jj-rope-bucket`): rope `#d9c39a` w6, wooden bucket `#96683a/#b98a56`, water `.jj-well-water` `#29b6f6`; **red roof** `#d92b20` with shade `#b71c12`, highlight strokes `rgba(255,180,150,.65)`, eave stroke `#8f130b`, gold finial `#f7b731` r13 + glint. Shadow rx128.

### 2.4 Animation timeline (synced to song progress p; dur 11.48s)

Segment definitions (verbatim) — all smoothstep-eased via `seg`:

```js
function seg(p,a,b){ return ease(clamp((p-a)/(b-a),0,1)); }
var up=seg(p,0,.30), fetchK=seg(p,.30,.48), down=seg(p,.48,.58),
    jackFall=seg(p,.58,.78), jillFall=seg(p,.70,.92), sit=seg(p,.90,1);
```

| Phase | p | seconds | Action |
|---|---|---|---|
| 0. Idle (not playing, p=0) | — | — | Tableau at path bottom; Jill waves; gentle bob/blink (§2.4.0). |
| 1. Up the hill | 0 → .30 | 0 → 3.44 | Both walk up the path carrying the pail between them. |
| 2. Fetch the water | .30 → .48 | 3.44 → 5.51 | At the well: reach, pail dips into the well, rope bucket dips, crank turns, splash drops; pail fills. |
| 3. Start down | .48 → .58 | 5.51 → 6.66 | Turn and walk back down carrying the full pail (drips). |
| 4. Jack tumbles | .58 → .78 | 6.66 → 8.95 | Jack somersaults down the path (−720°, two full turns), flailing, "o" mouth; pail spills from p=.62. Jill keeps walking down to p=.70. |
| 5. Jill tumbles after | .70 → .92 | 8.04 → 10.56 | Jill somersaults after him (−720°), flame hair trailing; pail bounces/spills down to p=.92. |
| 6. Sit up laughing | .90 → 1 | 10.33 → 11.48 | Both land seated at the bottom, laughing (shut happy eyes), bouncing, hearts + stars; empty pail on its side beside them. Holds at p=1. |

**Positions along path** (k = path parameter; Jack offset (−44,+16) from path point, Jill (+62,+6) — i.e. Jack left/lower, Jill right/upper, pail between):

```js
if(p<.48){ kJack=lerp(.02,.9,up)+fetchK*.06; kJill=lerp(.05,.93,up)+fetchK*.05; }
else if(p<.58){ kJack=lerp(.96,.84,down); kJill=lerp(.98,.87,down); }
else{
  kJack=lerp(.84,.10,jackFall);
  kJill=p<.70?lerp(.87,.80,seg(p,.58,.70)):lerp(.80,.16,jillFall);
}
if(!playing&&p===0){ kJack=.02; kJill=.05; }
```

So they climb k .02/.05 → .90/.93, shuffle to .96/.98 at the well during fetch, descend to .84/.87, Jack tumbles .84→.10, Jill walks .87→.80 then tumbles .80→.16. **Perspective scale**: `scaleJ=lerp(1.02,.74,kJack)`, `scaleI=lerp(.98,.71,kJill)` (smaller at the top), lerping back to 1.04/1.0 as `sit`→1. **Seated landing**: as `sit` 0→1, Jack lerps to (300,838), Jill to (500,830), +26 y settle, rotation to −4°/+4°.

**Rotation / tumble**: `rotJ = −jackFall*720` while 0<jackFall<1 (likewise Jill) — two full backward somersaults, smoothstep-paced (slow-fast-slow), ending upright; then lerped to ∓4° seated tilt. During fetch, slight sway `rotJ+=sin(t*3)*2`, `rotI+=cos(t*3)*2`. Shadow opacity drops to .35 mid-tumble.

**Limbs** (verbatim `limbs` — note Jack's sign convention differs from `bkPose`: raw rotation degrees, inner carrying arm passed explicitly):

```js
function limbs(ch,legSwing,armSwing,innerArm,innerSide,sit,flail,t){
  var ls=sit?0:legSwing, as=sit?0:armSwing;
  ch.legL.setAttribute('transform','translate('+(ch===jack?-20:-19)+' '+(ch===jack?-96:-92)+') rotate('+(sit?-58:ls+flail*Math.sin(t*11)*38).toFixed(1)+')');
  ch.legR.setAttribute('transform','translate('+(ch===jack?20:19)+' '+(ch===jack?-96:-92)+') rotate('+(sit?58:-ls+flail*Math.cos(t*10)*38).toFixed(1)+')');
  var aL=sit?34:(-as+flail*Math.sin(t*12)*55), aR=sit?-34:(as+flail*Math.cos(t*11)*55);
  if(innerArm!==null&&!sit&&flail<.3){ if(innerSide<0) aL=innerArm; else aR=innerArm; }
  ch.armL.setAttribute('transform','translate('+(ch===jack?-42:-36)+' '+(ch===jack?-148:-146)+') rotate('+aL.toFixed(1)+')');
  ch.armR.setAttribute('transform','translate('+(ch===jack?42:36)+' '+(ch===jack?-148:-146)+') rotate('+aR.toFixed(1)+')');
}
```

- Walking (playing and (p<.30 or .48≤p<.70)): `legSwing=sin(t*7.2)*30` (Jill phase +π, antiphase), `armSwing=sin(t*7.2)*24`; bob `|sin(t*7.2)|*9` (Jill `|cos|*9`). Not playing at p=0: swings ×.12, bob `sin(t*2)*3`/`cos(t*2.2)*3`.
- Carrying (p<.30 or .48≤p<.62): inner arms pinned toward the pail — Jack armR −52°, Jill armL +52°. Reaching/fetching (.30≤p<.48): Jack armR −118°, Jill armL +118° (arms up to the well). Otherwise inner arm swings free.
- Flail (mid-tumble): `flail=sin(fall*π)` (0→1→0); legs add `flail*sin(t*11)*38` / `flail*cos(t*10)*38`, arms `flail*sin(t*12)*55` / `flail*cos(t*11)*55`; inner-arm pin releases when flail≥.3.
- Seated (sit>.5): legs splayed ∓58°, arms ±34° (hands down beside them), plus laugh bounce `sit*|sin(t*5.2)|*13` (Jill phase +1).

**Faces/head/hair**: expression = laugh if sit>.4, else "o" if flail>.25, else smile. Blink: Jack shut when `t%3.7 ∈ (.12,.24)`, Jill when `t%4.3 ∈ (.10,.22)` (~0.12s blinks, offset periods). Head tilt `sin(t*1.8)*2.5°` (Jill cos 1.9), laughing `sin/cos(t*5.2)*5°`. Jill's flame: `rotate(sin(t*3.1)*4 − flailI*16, about 0 −230)` — flickers ±4°, streams back 16° mid-tumble.

**Pail choreography** (position/rotation/scale/water):
- Carried up (p<.30 or idle): midpoint between children, y = max(jy,iy)−118 + `sin(walkPh*2)*4` while playing; sway `sin(t*2.4)*5°`; scale lerp .95→.78 with kJack. Water opacity .25 (nearly empty going up).
- Fetch (.30≤p<.48): lerps from hands to well mouth (1035, 238+`sin(fetchK·π)*36`) — dips 36px into the well at mid-fetch and back out; rock `sin(fetchK·2π)*9°`; scale .8; splash `spawn('drop',1035,215,2)` with prob .5/frame while fetchK∈(.42,.58). Water → 1 (full) from p=.30.
- Carried down (.48≤p<.62): between children at −118, rock `sin(t*5)*8°`, scale .85, drip `spawn('drop',px,py−40,1)` prob .25/frame. Water 1.
- Spill/tumble (.62≤p<.92): `spill=seg(p,.62,.92)`; follows path k .8→.2 offset (+30,−30), bouncing `−|sin(spill·3π)|·(1−spill)·70` (three decaying bounces), rotating `spill*300°`, scale .9; spray `spawn('drop',px,py−30,2)` prob .65/frame; water opacity `1−spill` → 0.
