# Go Fishing — porting spec (Muse reference, quality bar)
Source: CSS ~1131-1168, HTML ~2374-2438, JS ~17563-17981. This is the place Manoj called substandard in P1 — port motion faithfully, do not simplify.

## Purpose / feel
Detailed pond, 9 fish swimming at depths, tap/drag lowers hook, fish drift toward hook and get caught, carried up and flown into bucket, voice counts 1-10, banner+confetti at 10, wave/bucket tap releases fish arcing back into pond. Physics-feel via rAF exponential easing + clamped velocities, layered parallax depth (size/opacity/blur/z by depth), ripples, bubbles, sparkles.

## Scene composition / layers
- Scene gradient sky->water: #8fd0ee 0%,#cdeef8 22%,#7fc8e8 24%,#3e8fc4 55%,#256b9e 100%; touch-action none. Waterline at 24% height (waterTop=h*.24), hook home y=h*.195, rod tip (w*.30,h*.075).
- Background SVG viewBox 1000x700 preserveAspectRatio none (verbatim below): sky gradient #7cc7ec->#dff4fb to y178; sun (878,66) r40 #FFD93D + halo r62 .22; clouds; two green hill bands #8cc084/#6da862; 3 trees (trunks #7a4a2b, canopies #3f7d5a/#4c9268); water rect y168 gradient #8fd4ee->#4fa8d8 18%->#2e7cb6 60%->#1f5e8c; 3 diagonal light shafts white .13; 4 surface wave strokes white .4; sand bed y~648 gradient #e8cf96->#c9a45e .92 + 4 pebbles #b8a888; 5 seaweed strokes #2e8b6e w9 .85; 3 lily pads #3f9d63/#4cb374 + pink flower; side reeds #4c9268 + cattails #8A6552; wooden dock bottom-left planks #9a6a44/#7a4a2b + post.
- Fish layer z3 (far) / z5 (near, depth>.55); bubbles z5; ripples z6; rod/line SVG z6; hook z7; hint z8; caught fish z8; bucket/release z9; banner/sparkles z10.
- Rod: line base (-2%w,30%h) to tip, stroke #7a4a2b w9 round + highlight #a9744a w3.5 offset y-3; reel circle r17 #37423C at 34% along rod +12y, hub r7 #FFD93D. Hook line: white .92 w3 dasharray '1 7' round (dotted) tip->hook(x,y+2).
- Hook 54x64 margin -6/-27 drop-shadow(0 4px 5px rgba(10,40,70,.35)): bobber circle (27,12) r11 #E4573D white top half, hook path stroke #5b6b7a w5.5, barb, eye dot #37423C (verbatim SVG).
- Hint (until first catch): 74px circle at (64%w,54%h), border 4px rgba(255,217,61,.95), glow shadows, 👆 34px center, fishHint scale .88<->1.1 opacity .75<->1, 1.6s ease-in-out infinite. Hides on first pointerdown/catch.
- Bucket button left14 bottom12 118px (92 mobile): red bucket SVG (verbatim; body #E4573D, rim band #C93B2E, water ellipse #7fc8e8, handle #5b6b7a, white wave, gold dot) + dynamic fish tails group (up to 5 tails x=34+i*13 rot -24+i*12deg, colors cycle) + count badge right-8 top-6 min52x52 pill #FFD93D Fredoka700 30px #5b4a1f shadow 0 4px 0 rgba(150,100,0,.55); .pop countPop .5s cubic-bezier(.34,1.56,.64,1): scale1->1.45 rotate(-6deg)@45%->1 (retrigger via reflow).
- Release 🌊 left146 bottom22 72px circle gradient #BDEBFF->#5FB4D9 shadow 0 6px 0 #3E7CB1, opacity .55; .ready (count=10) opacity1 + nextPulse 1.1s alternate; :active scale .93; transition .25s. Bucket tap also releases.
- Banner '10!' left50% top13% Fredoka700 clamp(52px,10vw,108px) white, text-shadow 0 4px 0 #E4573D,0 9px 0 rgba(160,50,30,.55),0 18px 34px; .show goalBanner 2.1s cubic-bezier(.2,1.4,.4,1) forwards: 0% op0 scale.5 rot-7; 18% op1 scale1.12 rot2; 30% scale1 rot-1; 78% op1; 100% op0 translateY-64% scale1.02.

## Fish: exact generation/art
9 fish maintained. depth=rand0-1; scale=.62+depth*.55; width=(92+rand30)*scale px; opacity .72+depth*.28; z depth>.55?5:3; depth<.3 blur(.7px) saturate(.9). y=h*(.36+depth*.46)+rand*h*.05. vx=dir*(16+rand22)*(.7+depth*.5) px/s. phase rand2π.
Colours (body,accent) cycle random: #F28C3C/#D96C1E, #2A9D8F/#1D7A6E, #F28BA8/#D95F8E, #57B84B/#3E9440, #E4573D/#C93B2E, #8E6BC8/#6F4FA8, #F6B93B/#E09A26, #3E7CB1/#2A5C8A, #E86AA8/#C44A86, #35AC9D/#248578.
fishSVG viewBox 120x80 (verbatim): tail group .fish-tail path M30 40L7 17Q15 40 7 63Z accent, transform-box fill-box origin 92% 50%, tailWag rotate -9<->9deg .55s ease-in-out infinite alternate; dorsal fin; body path M24 40Q48 12 84 16Q112 20 116 40Q112 60 84 64Q48 68 24 40Z; clipped deco pattern 0 stripes / 1 spots / 2 white belly .45 + top highlight ellipse white .28; pectoral fin; gill arc; eye white r6.5 pupil r3.6 highlight r1.3; smile; cheek #F9A8BC .75 r4.6.
Whole-fish bob: svg fishBob translateY(-3px)rotate(-1.6deg)<->(4px,1.6deg) 2.8s ease-in-out infinite alternate. Caught: fishWiggle rotate -7<->7deg .32s alternate.
Draw: el transform translate(x-w/2, y-w*.33) scale(flyScale); inner flip scaleX(vx<0?-1:1). will-change transform.

## Swim / attraction physics (rAF, dt clamp .05)
- Free fish: if hook drag/dip and below waterline and 26<dist(hook,fish)<190: vx += sign(dx)*46*dt*(1-dist/190); y += sign(dy)*26*dt*(1-dist/190) (fish come to hook — core delight).
- Speed clamp |vx| 14..58 preserving sign; x+=vx*dt; y+=sin(t/900+phase)*7*dt; y clamp h*.32..h*.9; wrap x beyond ±(w+16) to opposite side.
- Bubbles: every 700-1600ms random free fish: bit 5-13px at mouth (x+.34w*dir, y-8), WAAPI rise to waterline-6 (min30) drift x ±8, opacity .9->0, 1500-2400ms ease-out. Style border2 white.75 bg white.16.
- Ripples on hook entering/leaving water (not carry exit) + catch + release landing: ellipse w16 (big26) h.42w, border2.5 white.85, WAAPI scale.5 op.95 -> scale3 (big4.4) op0, 800ms (big1100) cubic-bezier(.2,.7,.3,1).

## Hook interaction / state machine (exact)
Modes idle|drag|dip|rise|carry|bucket.
- pointerdown (ignore buttons, count>=10, carry/bucket): capture pointer, dragging, pressAt/pressY; target tx clamp x .14w-.94w, ty clamp max(y,waterTop+26).. .9h; mode drag; hide hint; preventDefault.
- pointermove dragging: tx same clamp, ty clamp waterTop+20...9h.
- pointerup/cancel: if press <380ms and hook.y<ty-12 => dip (tap dips itself, no hold needed) else rise.
- drag/dip motion: x exponential toward tx rate dt*7 (min1); y velocity clamp dy to -260..+300 px/s. Dip arrival |dy|<8: pause 320ms then rise.
- Catch check drag/dip when hook.y>waterTop+8: nearest free fish to (hook.x,hook.y+34) within 86px => catch: caught class (wiggle), z8 opacity1 filter clear, mode carry, big ripple at max(hook.y,waterTop+4).
- rise: y-=330dt to homeY -> idle. carry: y-=300dt, fish pinned (hook.x, hook.y+52) facing right; at homeY -> bucket.
- bucket: fish exponential toward (bucketCx, bucketCy-14) rate dt*5.2, flyScale shrink dt*1.5 min.42; within 16px both axes => land.
- idle: y exponential to homeY rate dt*4; x sway sin(t/1400)*4*dt.
- Land: remove fish, count=min(10,+1), update bucket tails/badge, badge pop, sparkle 8 ✨💧⭐ at bucket y-24; voice say num-<count>, or at 10 banner+confetti(w/2,.3h)+queue[num-10,read-welldone]; respawn replacement +700ms if running and fish<9.
- Release (count0: bucket wiggle WAAPI rotate ±4deg 420ms, nothing else): spawn min(6,count) decorative fish 74px at bucket scale.5 rot-14, arc via midpoint (mid x, min(y)-.22h) scale.9 rot8 offset.55 to target x .34-.86w y .44-.74h scale.85, duration 950+i*90 delay i*110 cubic-bezier(.3,.7,.4,1) forwards, landing big ripple+remove; count=0 update, say bye-seeyou. (Real pond fish untouched.)
- Enter: build once (hook x .56w homeY, 9 fish anywhere, bucket, draw), start rAF. Leave: cancel rAF, half-caught fish restored uncaught flyScale1 y=.5h, hook idle home. Resize: clamp hook/fish, redraw.
- Reduced motion: fish bob/tail, hint, release pulse animations none (JS swim continues in reference).

## Shared audio sequencing contract (all three places)
- One voice element, sprite packs; `say(key)` cuts previous line instantly (generation counter), never queues stale lines. Unknown key = silent but fires ended after 60ms so chains don't stall. Clip seek start-0.06s / end+0.03s inside surrounding silence to avoid clipping/bleed; end detected by 25ms poll of currentTime>=endAt plus fallback timer (dur+6s).
- `sayQueue(keys)`: clips play strictly sequentially on real 'ended'; a fresh `say()` retires the queue (latest tap wins). onStep fires as each clip starts (picture/word sync).
- `sayAnimal(nameKey, animal)`: voice name finishes -> 80ms pause -> real animal recording alone. Tap during name replaces it (old animal never sounds); tap during recording queues latest-only behind it; plain voice lines never talk over a sequence (queued latest-only). Fallback only well after name due to end (dur+2.8s), never while loading/speaking.
- Leaving place: stopVoice()+stopAllSfx() in navigation; per-place stop functions cancel timers/rAF and reset state. No ambient/background music anywhere. Full volume everywhere (reduced volume was inaudible in cabin).
- Asset dependencies by name only: recorded voice sprite packs (keys cited per place), real-animal recording sprite `assets/sfx/animals.mp3`, flat storybook picture set (`toyImg(kind)` / `.toy3d-img`). No asset files included in this spec; content packs stay private (R2).

## Voice keys
num-1..num-10, read-welldone, bye-seeyou. No splash SFX in reference — ripples/bubbles visual only; voice counts on landing (sync with badge pop+sparkle).
## Verbatim CSS
```css
/* ---------- GO FISHING ---------- */
.fishing-scene{background:linear-gradient(180deg,#8fd0ee 0%,#cdeef8 22%,#7fc8e8 24%,#3e8fc4 55%,#256b9e 100%);touch-action:none}
.fishing-bg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fishing-line{position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none}
.pond-fish{position:absolute;left:0;top:0;z-index:4;pointer-events:none;will-change:transform}
.pond-fish .fish-flip{will-change:transform}
.pond-fish svg{display:block;width:100%;height:auto;overflow:visible;animation:fishBob 2.8s ease-in-out infinite alternate}
@keyframes fishBob{from{transform:translateY(-3px) rotate(-1.6deg)}to{transform:translateY(4px) rotate(1.6deg)}}
.pond-fish .fish-tail{transform-box:fill-box;transform-origin:92% 50%;animation:tailWag .55s ease-in-out infinite alternate}
@keyframes tailWag{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}
.pond-fish.caught svg{animation:fishWiggle .32s ease-in-out infinite alternate}
@keyframes fishWiggle{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}
.fishing-hook{position:absolute;left:0;top:0;width:54px;height:64px;margin:-6px 0 0 -27px;z-index:7;pointer-events:none;filter:drop-shadow(0 4px 5px rgba(10,40,70,.35))}
.fishing-hook svg{width:100%;height:100%;overflow:visible}
.fishing-hint{position:absolute;z-index:8;width:74px;height:74px;margin:-37px 0 0 -37px;border-radius:50%;border:4px solid rgba(255,217,61,.95);box-shadow:0 0 0 3px rgba(180,120,0,.35),0 0 26px rgba(255,217,61,.6);pointer-events:none;animation:fishHint 1.6s ease-in-out infinite}
.fishing-hint::after{content:"👆";position:absolute;inset:0;display:grid;place-items:center;font-size:34px}
@keyframes fishHint{0%,100%{transform:scale(.88);opacity:.75}50%{transform:scale(1.1);opacity:1}}
.fishing-hint.hide{display:none}
.fish-bucket{position:absolute;left:14px;bottom:12px;z-index:9;width:118px;height:118px;display:grid;place-items:end center}
.fish-bucket svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 12px 14px rgba(10,40,70,.35))}
.fish-count{position:absolute;right:-8px;top:-6px;min-width:52px;height:52px;padding:0 8px;border-radius:999px;background:#FFD93D;color:#5b4a1f;font-family:"Fredoka","SF Pro Rounded",ui-rounded,sans-serif;font-weight:700;font-size:30px;display:grid;place-items:center;box-shadow:0 4px 0 rgba(150,100,0,.55),0 10px 20px rgba(0,0,0,.25);z-index:2}
.fish-count.pop{animation:countPop .5s cubic-bezier(.34,1.56,.64,1)}
@keyframes countPop{0%{transform:scale(1)}45%{transform:scale(1.45) rotate(-6deg)}100%{transform:scale(1)}}
.fish-release{position:absolute;left:146px;bottom:22px;z-index:9;width:72px;height:72px;border-radius:50%;background:linear-gradient(160deg,#BDEBFF,#5FB4D9);box-shadow:0 6px 0 #3E7CB1,0 14px 26px rgba(10,40,70,.35);display:grid;place-items:center;font-size:34px;opacity:.55;transition:opacity .25s,transform .25s}
.fish-release.ready{opacity:1;animation:nextPulse 1.1s ease-in-out infinite alternate}
.fish-release:active{transform:scale(.93)}
.fishing-banner{position:absolute;left:50%;top:13%;transform:translate(-50%,-50%) scale(.6) rotate(-4deg);z-index:10;font-family:"Fredoka","SF Pro Rounded",ui-rounded,sans-serif;font-weight:700;font-size:clamp(52px,10vw,108px);color:#FFF;text-shadow:0 4px 0 #E4573D,0 9px 0 rgba(160,50,30,.55),0 18px 34px rgba(0,0,0,.35);opacity:0;pointer-events:none;white-space:nowrap}
.fishing-banner.show{animation:goalBanner 2.1s cubic-bezier(.2,1.4,.4,1) forwards}
.fish-spark{position:absolute;z-index:10;pointer-events:none;border-radius:50%}
.fish-bubble-bit{position:absolute;border-radius:50%;border:2px solid rgba(255,255,255,.75);background:rgba(255,255,255,.16);pointer-events:none;z-index:5}
@media (max-width:700px){
  .fish-bucket{width:92px;height:92px;left:8px;bottom:8px}
  .fish-release{left:108px;bottom:14px;width:62px;height:62px;font-size:29px}
  .fish-count{min-width:44px;height:44px;font-size:25px}
}
@media (prefers-reduced-motion: reduce){
  .pond-fish svg,.pond-fish .fish-tail,.fishing-hint,.memory-next.ready,.fish-release.ready,.mem-card.matched .mem-front .toy3d-img{animation:none}
}
```
## Verbatim HTML
```html
  <!-- GO FISHING -->
  <section id="view-fishing" class="view">
    <div class="scene fishing-scene" id="fishingScene">
      <svg class="fishing-bg" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="pondSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc7ec"/><stop offset="1" stop-color="#dff4fb"/></linearGradient>
          <linearGradient id="pondWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd4ee"/><stop offset=".18" stop-color="#4fa8d8"/><stop offset=".6" stop-color="#2e7cb6"/><stop offset="1" stop-color="#1f5e8c"/></linearGradient>
          <linearGradient id="pondSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8cf96"/><stop offset="1" stop-color="#c9a45e"/></linearGradient>
        </defs>
        <rect width="1000" height="178" fill="url(#pondSky)"/>
        <circle cx="878" cy="66" r="40" fill="#FFD93D"/><circle cx="878" cy="66" r="62" fill="#FFD93D" opacity=".22"/>
        <g fill="#FFF" opacity=".94"><ellipse cx="180" cy="62" rx="92" ry="25"/><ellipse cx="240" cy="46" rx="58" ry="21"/><ellipse cx="600" cy="44" rx="74" ry="20"/><ellipse cx="652" cy="32" rx="44" ry="16"/></g>
        <path d="M0 178Q180 104 400 140T820 128T1000 150V190H0z" fill="#8cc084"/>
        <path d="M0 186Q260 128 560 158T1000 162V196H0z" fill="#6da862"/>
        <g><rect x="66" y="96" width="13" height="62" rx="6" fill="#7a4a2b"/><circle cx="72" cy="82" r="42" fill="#3f7d5a"/><circle cx="40" cy="104" r="27" fill="#4c9268"/><circle cx="106" cy="104" r="27" fill="#4c9268"/>
        <rect x="912" y="104" width="12" height="56" rx="6" fill="#7a4a2b"/><circle cx="918" cy="90" r="37" fill="#3f7d5a"/><circle cx="888" cy="110" r="23" fill="#4c9268"/><circle cx="948" cy="110" r="23" fill="#4c9268"/>
        <rect x="452" y="116" width="10" height="44" rx="5" fill="#7a4a2b"/><circle cx="457" cy="104" r="29" fill="#4c9268"/></g>
        <rect y="168" width="1000" height="532" fill="url(#pondWater)"/>
        <g fill="#FFF" opacity=".13"><path d="M120 168L300 700h90L260 168z"/><path d="M520 168L620 700h80L640 168z"/><path d="M820 168L860 700h70L900 168z"/></g>
        <g fill="none" stroke="#FFF" stroke-width="4" opacity=".4" stroke-linecap="round">
          <path d="M90 220q40-12 80 0"/><path d="M640 206q46-13 92 0"/><path d="M330 252q36-10 72 0"/><path d="M790 286q40-11 80 0"/>
        </g>
        <path d="M0 648Q260 606 540 636T1000 628V700H0z" fill="url(#pondSand)" opacity=".92"/>
        <g fill="#b8a888"><ellipse cx="180" cy="672" rx="30" ry="11"/><ellipse cx="470" cy="684" rx="38" ry="12"/><ellipse cx="760" cy="668" rx="28" ry="10"/><ellipse cx="920" cy="684" rx="34" ry="11"/></g>
        <g stroke="#2e8b6e" stroke-width="9" fill="none" stroke-linecap="round" opacity=".85">
          <path d="M96 660q-12-58 6-104"/><path d="M122 664q8-52-6-92"/><path d="M884 658q-10-54 8-98"/><path d="M912 662q10-48-4-86"/><path d="M560 676q-8-40 4-72"/>
        </g>
        <g><ellipse cx="238" cy="196" rx="46" ry="13" fill="#3f9d63"/><path d="M238 196l40-8a46 13 0 0 1-14 12z" fill="#2e7cb6" opacity=".55"/>
        <circle cx="226" cy="186" r="10" fill="#F9A8BC"/><circle cx="226" cy="186" r="4.5" fill="#FFD93D"/>
        <ellipse cx="812" cy="214" rx="38" ry="11" fill="#3f9d63"/><ellipse cx="700" cy="190" rx="30" ry="9" fill="#4cb374"/></g>
        <g stroke="#4c9268" stroke-width="7" stroke-linecap="round"><path d="M22 196q-6-64 4-108"/><path d="M44 198q4-58-4-96"/><path d="M968 198q6-62-4-104"/><path d="M944 200q-4-54 4-90"/></g>
        <g fill="#8A6552"><ellipse cx="26" cy="86" rx="8" ry="20"/><ellipse cx="972" cy="92" rx="8" ry="20"/></g>
        <g><path d="M0 700V612l238-26 10 30L56 648v52z" fill="#9a6a44"/>
        <path d="M0 636l244-28M6 664l210-24" stroke="#7a4a2b" stroke-width="7"/>
        <path d="M52 620v80M128 612v66M202 604v44" stroke="#7a4a2b" stroke-width="6" opacity=".65"/>
        <rect x="216" y="586" width="18" height="66" rx="7" fill="#7a4a2b"/></g>
      </svg>
      <div id="pondFishLayer"></div>
      <svg class="fishing-line" id="fishingLineSvg" aria-hidden="true">
        <line id="rodLine" x1="0" y1="0" x2="0" y2="0" stroke="#7a4a2b" stroke-width="9" stroke-linecap="round"/>
        <line id="rodLineHi" x1="0" y1="0" x2="0" y2="0" stroke="#a9744a" stroke-width="3.5" stroke-linecap="round"/>
        <circle id="rodReel" r="17" fill="#37423C"/><circle id="rodReelHub" r="7" fill="#FFD93D"/>
        <line id="hookLine" x1="0" y1="0" x2="0" y2="0" stroke="rgba(255,255,255,.92)" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>
      </svg>
      <div class="fishing-hook" id="fishingHook" aria-hidden="true">
        <svg viewBox="0 0 54 64">
          <circle cx="27" cy="12" r="11" fill="#E4573D"/><path d="M16 12a11 11 0 0 1 22 0z" fill="#FFF"/>
          <path d="M27 23v16q0 14-13 14-11 0-11-11 0-8 8-9" fill="none" stroke="#5b6b7a" stroke-width="5.5" stroke-linecap="round"/>
          <path d="M11 37l-6-3 3 8z" fill="#5b6b7a"/>
          <circle cx="27" cy="23" r="3.4" fill="#37423C"/>
        </svg>
      </div>
      <div class="fishing-hint" id="fishingHint" aria-hidden="true"></div>
      <div class="fishing-banner" id="fishingBanner" aria-hidden="true">10!</div>
      <button class="fish-bucket" id="fishBucket" aria-label="Bucket of fish — tap to let them go">
        <span class="fish-count" id="fishCount">0</span>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <g id="bucketFishTails"></g>
          <path d="M18 42h84l-9 66a10 10 0 0 1-10 8H37a10 10 0 0 1-10-8z" fill="#E4573D"/>
          <path d="M18 42h84l-3 22H21z" fill="#C93B2E"/>
          <ellipse cx="60" cy="42" rx="42" ry="9" fill="#7fc8e8"/>
          <ellipse cx="60" cy="40" rx="42" ry="9" fill="none" stroke="#A82E35" stroke-width="5"/>
          <path d="M22 44q38-34 76 0" fill="none" stroke="#5b6b7a" stroke-width="5" stroke-linecap="round"/>
          <path d="M34 76q26 12 52 0" stroke="#FFF" stroke-width="6" fill="none" stroke-linecap="round" opacity=".85"/>
          <circle cx="60" cy="92" r="9" fill="#FFD93D"/>
```
## Verbatim JS
```js
  /* ================= GO FISHING ================= */
  var FISH_COLORS=[
    ['#F28C3C','#D96C1E'],['#2A9D8F','#1D7A6E'],['#F28BA8','#D95F8E'],['#57B84B','#3E9440'],
    ['#E4573D','#C93B2E'],['#8E6BC8','#6F4FA8'],['#F6B93B','#E09A26'],['#3E7CB1','#2A5C8A'],
    ['#E86AA8','#C44A86'],['#35AC9D','#248578']
  ];
  var fishUid=0;
  function fishSVG(c1,c2,pattern){
    var id='fishClip'+(++fishUid);
    var deco='';
    if(pattern===0){
      deco='<path d="M62 14q8 26 0 52M82 16q7 24 0 48M100 22q5 18 0 36" stroke="'+c2+'" stroke-width="7" fill="none" opacity=".55" stroke-linecap="round"/>';
    }else if(pattern===1){
      deco='<g fill="'+c2+'" opacity=".5"><circle cx="64" cy="30" r="6"/><circle cx="84" cy="46" r="7"/><circle cx="56" cy="50" r="5"/><circle cx="98" cy="32" r="5"/></g>';
    }else{
      deco='<path d="M34 52q34 16 74 2-8 12-34 13-28 0-40-15z" fill="#FFFFFF" opacity=".45"/>';
    }
    return '<svg viewBox="0 0 120 80" aria-hidden="true">'
      +'<defs><clipPath id="'+id+'"><path d="M24 40Q48 12 84 16Q112 20 116 40Q112 60 84 64Q48 68 24 40Z"/></clipPath></defs>'
      +'<g class="fish-tail"><path d="M30 40L7 17Q15 40 7 63Z" fill="'+c2+'"/></g>'
      +'<path d="M52 17q12-13 28-9-6 8-16 11z" fill="'+c2+'"/>'
      +'<path d="M24 40Q48 12 84 16Q112 20 116 40Q112 60 84 64Q48 68 24 40Z" fill="'+c1+'"/>'
      +'<g clip-path="url(#'+id+')">'+deco
      +'<ellipse cx="70" cy="10" rx="52" ry="18" fill="#FFFFFF" opacity=".28"/></g>'
      +'<path d="M56 48q14 4 12 16-12 2-18-8z" fill="'+c2+'" opacity=".9"/>'
      +'<path d="M88 22q8 18 0 36" stroke="'+c2+'" stroke-width="4" fill="none" opacity=".65" stroke-linecap="round"/>'
      +'<circle cx="102" cy="34" r="6.5" fill="#FFF"/><circle cx="103.5" cy="34" r="3.6" fill="#23272e"/><circle cx="105" cy="32.4" r="1.3" fill="#FFF"/>'
      +'<path d="M108 46q5 3 8 0" stroke="#7a4a2b" stroke-width="3" fill="none" stroke-linecap="round"/>'
      +'<circle cx="96" cy="46" r="4.6" fill="#F9A8BC" opacity=".75"/>'
      +'</svg>';
  }
  var pond={
    built:false,running:false,raf:0,lastT:0,fish:[],count:0,
    hook:{x:0,y:0,tx:0,ty:0,mode:'idle',fish:null,pauseUntil:0,wasInWater:false},
    dragging:false,pressAt:0,pressY:0,caughtOnce:false,bubbleAt:0
  };
  var pondScene=document.getElementById('fishingScene');
  var pondLayer=document.getElementById('pondFishLayer');
  var hookEl=document.getElementById('fishingHook');
  var hintEl=document.getElementById('fishingHint');
  var countEl=document.getElementById('fishCount');
  var releaseBtn=document.getElementById('fishRelease');
  var bucketBtn=document.getElementById('fishBucket');
  var bannerEl=document.getElementById('fishingBanner');
  function pondSize(){ return {w:pondScene.clientWidth||800,h:pondScene.clientHeight||500}; }
  function waterTop(){ return pondSize().h*0.24; }
  function hookHomeY(){ return pondSize().h*0.195; }
  function rodTip(){ var s=pondSize(); return {x:s.w*0.30,y:s.h*0.075}; }

  function spawnFish(anywhere){
    var s=pondSize();
    var depth=Math.random();
    var scale=0.62+depth*0.55;
    var w=Math.round((92+Math.random()*30)*scale);
    var el=document.createElement('div');
    el.className='pond-fish';
    el.style.width=w+'px';
    el.style.opacity=(0.72+depth*0.28).toFixed(2);
    el.style.zIndex=depth>0.55?5:3;
    if(depth<0.3) el.style.filter='blur(0.7px) saturate(.9)';
    var colors=FISH_COLORS[Math.floor(Math.random()*FISH_COLORS.length)];
    el.innerHTML='<div class="fish-flip">'+fishSVG(colors[0],colors[1],Math.floor(Math.random()*3))+'</div>';
    pondLayer.appendChild(el);
    var dir=Math.random()<0.5?-1:1;
    var f={
      el:el, flip:el.querySelector('.fish-flip'), w:w, depth:depth, scale:scale,
      x:anywhere?Math.random()*s.w:(dir>0?-w-10:s.w+10),
      y:s.h*(0.36+depth*0.46)+Math.random()*s.h*0.05,
      vx:dir*(16+Math.random()*22)*(0.7+depth*0.5),
      phase:Math.random()*Math.PI*2, caught:false, flyScale:1
    };
    pond.fish.push(f);
    drawFish(f);
    return f;
  }
  function drawFish(f){
    f.el.style.transform='translate('+(f.x-f.w/2)+'px,'+(f.y-f.w*0.33)+'px) scale('+f.flyScale+')';
    f.flip.style.transform='scaleX('+(f.vx<0?-1:1)+')';
  }
  function pondRipple(x,y,big){
    var r=document.createElement('div');
    r.className='ripple';
    var size=big?26:16;
    r.style.width=size+'px'; r.style.height=(size*0.42)+'px';
    r.style.left=(x-size/2)+'px'; r.style.top=(y-size*0.21)+'px';
    r.style.zIndex=6;
    pondScene.appendChild(r);
    r.animate([
      {transform:'scale(.5)',opacity:.95},
      {transform:'scale('+(big?4.4:3)+')',opacity:0}
    ],{duration:big?1100:800,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=function(){ r.remove(); };
  }
  function pondBubble(f){
    var b=document.createElement('div');
    b.className='fish-bubble-bit';
    var size=5+Math.random()*8;
    b.style.width=size+'px'; b.style.height=size+'px';
    b.style.left=(f.x+f.w*0.34*(f.vx<0?-1:1))+'px';
    b.style.top=(f.y-8)+'px';
    pondScene.appendChild(b);
    var rise=Math.max(30,f.y-waterTop()-6);
    b.animate([
      {transform:'translate(0,0)',opacity:.9},
      {transform:'translate('+(Math.random()*16-8)+'px,-'+rise+'px)',opacity:0}
    ],{duration:1500+Math.random()*900,easing:'ease-out'}).onfinish=function(){ b.remove(); };
  }
  function drawHook(){
    var s=pondSize(), tip=rodTip(), hook=pond.hook;
    hookEl.style.transform='translate('+hook.x+'px,'+hook.y+'px)';
    var rod=document.getElementById('rodLine'), rodHi=document.getElementById('rodLineHi');
    var line=document.getElementById('hookLine');
    var reel=document.getElementById('rodReel'), hub=document.getElementById('rodReelHub');
    var baseX=-s.w*0.02, baseY=s.h*0.30;
    rod.setAttribute('x1',baseX); rod.setAttribute('y1',baseY);
    rod.setAttribute('x2',tip.x); rod.setAttribute('y2',tip.y);
    rodHi.setAttribute('x1',baseX); rodHi.setAttribute('y1',baseY-3);
    rodHi.setAttribute('x2',tip.x); rodHi.setAttribute('y2',tip.y-3);
    var rx=baseX+(tip.x-baseX)*0.34, ry=baseY+(tip.y-baseY)*0.34+12;
    reel.setAttribute('cx',rx); reel.setAttribute('cy',ry);
    hub.setAttribute('cx',rx); hub.setAttribute('cy',ry);
    line.setAttribute('x1',tip.x); line.setAttribute('y1',tip.y);
    line.setAttribute('x2',hook.x); line.setAttribute('y2',hook.y+2);
    if(hintEl && !pond.caughtOnce){
      hintEl.style.left=(s.w*0.64)+'px';
      hintEl.style.top=(s.h*0.54)+'px';
    }
  }
  function bucketCenter(){
    var r=bucketBtn.getBoundingClientRect(), sr=pondScene.getBoundingClientRect();
    return {x:r.left-sr.left+r.width/2, y:r.top-sr.top+r.height*0.36};
  }
  function updateBucket(){
    countEl.textContent=pond.count;
    releaseBtn.classList.toggle('ready',pond.count>=10);
    var tails=document.getElementById('bucketFishTails');
    if(tails){
      var html='';
      var n=Math.min(5,pond.count);
      for(var i=0;i<n;i++){
        var x=34+i*13, rot=-24+i*12;
        var c=FISH_COLORS[i%FISH_COLORS.length][1];
        html+='<path d="M'+x+' 44l-9-20q9 6 18 0z" fill="'+c+'" transform="rotate('+rot+' '+x+' 44)"/>';
      }
      tails.innerHTML=html;
    }
  }
  function catchFish(f){
    var hook=pond.hook;
    f.caught=true;
    f.el.classList.add('caught');
    f.el.style.zIndex=8;
    f.el.style.opacity=1;
    f.el.style.filter='';
    hook.fish=f;
    hook.mode='carry';
    pond.caughtOnce=true;
    hintEl.classList.add('hide');
    pondRipple(hook.x,Math.max(hook.y,waterTop()+4),true);
  }
  function landInBucket(f){
    var idx=pond.fish.indexOf(f);
    if(idx>=0) pond.fish.splice(idx,1);
    f.el.remove();
    pond.hook.fish=null;
    pond.hook.mode='idle';
    pond.count=Math.min(10,pond.count+1);
    updateBucket();
    countEl.classList.remove('pop');
    void countEl.offsetWidth;
    countEl.classList.add('pop');
    var bc=bucketCenter();
    sparkle(pondScene,bc.x,bc.y-24,['✨','💧','⭐'],8);
    if(pond.count>=10){
      bannerEl.classList.remove('show');
      void bannerEl.offsetWidth;
      bannerEl.classList.add('show');
      var s=pondSize();
      confettiBurst(s.w/2,s.h*0.3,pondScene);
      sayQueue(['num-10','read-welldone']);
    }else{
      say('num-'+pond.count);
    }
    setTimeout(function(){
      if(pond.running && pond.fish.length<9) spawnFish(false);
    },700);
  }
  function releaseFish(){
    if(pond.count===0){
      bucketBtn.animate([
        {transform:'rotate(0)'},{transform:'rotate(-4deg)'},{transform:'rotate(4deg)'},{transform:'rotate(0)'}
      ],{duration:420,easing:'ease-in-out'});
      return;
    }
    var bc=bucketCenter(), s=pondSize();
    var n=Math.min(6,pond.count);
    for(var i=0;i<n;i++){
      (function(i){
        var colors=FISH_COLORS[i%FISH_COLORS.length];
        var el=document.createElement('div');
        el.className='pond-fish';
        el.style.width='74px'; el.style.zIndex=9;
        el.innerHTML='<div class="fish-flip">'+fishSVG(colors[0],colors[1],i%3)+'</div>';
        el.style.transform='translate('+(bc.x-37)+'px,'+(bc.y-24)+'px) scale(.5)';
        pondScene.appendChild(el);
        var tx=s.w*(0.34+Math.random()*0.52), ty=s.h*(0.44+Math.random()*0.3);
        var mx=(bc.x+tx)/2, my=Math.min(bc.y,ty)-s.h*0.22;
        var anim=el.animate([
          {transform:'translate('+(bc.x-37)+'px,'+(bc.y-24)+'px) scale(.5) rotate(-14deg)',opacity:1},
          {transform:'translate('+(mx-37)+'px,'+(my-24)+'px) scale(.9) rotate(8deg)',opacity:1,offset:.55},
          {transform:'translate('+(tx-37)+'px,'+(ty-24)+'px) scale(.85) rotate(0deg)',opacity:.95}
        ],{duration:950+i*90,delay:i*110,easing:'cubic-bezier(.3,.7,.4,1)',fill:'forwards'});
        anim.onfinish=function(){ pondRipple(tx,ty,true); el.remove(); };
      })(i);
    }
    pond.count=0;
    updateBucket();
    say('bye-seeyou');
  }
  if(releaseBtn) releaseBtn.addEventListener('click',releaseFish);
  if(bucketBtn) bucketBtn.addEventListener('click',releaseFish);

  function pondPoint(e){
    var r=pondScene.getBoundingClientRect();
    return {x:e.clientX-r.left, y:e.clientY-r.top};
  }
  pondScene.addEventListener('pointerdown',function(e){
    if(e.target.closest && e.target.closest('button')) return;
    if(pond.count>=10) return;
    var hook=pond.hook;
    if(hook.mode==='carry' || hook.mode==='bucket') return;
    var p=pondPoint(e), s=pondSize();
    pond.dragging=true;
    pond.pressAt=Date.now();
    pond.pressY=p.y;
    hook.tx=clamp(p.x,s.w*0.14,s.w*0.94);
    hook.ty=clamp(Math.max(p.y,waterTop()+26),waterTop()+26,s.h*0.9);
    hook.mode='drag';
    hintEl.classList.add('hide');
    try{ pondScene.setPointerCapture(e.pointerId); }catch(err){}
    e.preventDefault();
  });
  pondScene.addEventListener('pointermove',function(e){
    if(!pond.dragging) return;
    var hook=pond.hook;
    if(hook.mode!=='drag') return;
    var p=pondPoint(e), s=pondSize();
    hook.tx=clamp(p.x,s.w*0.14,s.w*0.94);
    hook.ty=clamp(Math.max(p.y,waterTop()+20),waterTop()+20,s.h*0.9);
  });
  function pondReleasePointer(){
    if(!pond.dragging) return;
    pond.dragging=false;
    var hook=pond.hook;
    if(hook.mode!=='drag') return;
    /* a quick tap still dips the hook to where he tapped, pauses,
       then rises — he does not have to hold his finger down */
    if(Date.now()-pond.pressAt<380 && hook.y<hook.ty-12){
      hook.mode='dip';
    }else{
      hook.mode='rise';
    }
  }
  pondScene.addEventListener('pointerup',pondReleasePointer);
  pondScene.addEventListener('pointercancel',pondReleasePointer);

  function pondTick(t){
    if(!pond.running) return;
    var dt=Math.min(0.05,(t-pond.lastT)/1000||0.016);
    pond.lastT=t;
    var s=pondSize(), hook=pond.hook, wt=waterTop();

    /* fish swim, wrap around, and drift gently toward a lowered hook */
    pond.fish.forEach(function(f){
      if(f.caught) return;
      if((hook.mode==='drag'||hook.mode==='dip') && hook.y>wt){
        var dx=hook.x-f.x, dy=hook.y-f.y;
        var dist=Math.sqrt(dx*dx+dy*dy);
        if(dist<190 && dist>26){
          f.vx+=clamp(dx,-1,1)*46*dt*(1-dist/190);
          f.y+=clamp(dy,-1,1)*26*dt*(1-dist/190);
        }
      }
      var speed=clamp(Math.abs(f.vx),14,58);
      f.vx=(f.vx<0?-1:1)*speed;
      f.x+=f.vx*dt;
      f.y+=Math.sin(t/900+f.phase)*7*dt;
      f.y=clamp(f.y,s.h*0.32,s.h*0.9);
      if(f.x<-f.w-16){ f.x=s.w+f.w*0.4; }
      if(f.x>s.w+f.w+16){ f.x=-f.w*0.4; }
      drawFish(f);
    });
    if(t>pond.bubbleAt){
      pond.bubbleAt=t+700+Math.random()*900;
      var free=pond.fish.filter(function(f){ return !f.caught; });
      if(free.length) pondBubble(free[Math.floor(Math.random()*free.length)]);
    }

    /* hook motion */
    var homeY=hookHomeY();
    if(hook.mode==='idle'){
      hook.y+=(homeY-hook.y)*Math.min(1,dt*4);
      hook.x+=Math.sin(t/1400)*4*dt;
    }else if(hook.mode==='drag' || hook.mode==='dip'){
      hook.x+=(hook.tx-hook.x)*Math.min(1,dt*7);
      var dy=hook.ty-hook.y;
      hook.y+=clamp(dy,-260*dt,300*dt);
      if(hook.mode==='dip' && Math.abs(dy)<8){
        if(!hook.pauseUntil) hook.pauseUntil=t+320;
        if(t>=hook.pauseUntil){ hook.pauseUntil=0; hook.mode='rise'; }
      }
      if(hook.y>wt+8){
        var best=null,bestDist=1e9;
        pond.fish.forEach(function(f){
          if(f.caught) return;
          var ddx=f.x-hook.x, ddy=f.y-(hook.y+34);
          var d=Math.sqrt(ddx*ddx+ddy*ddy);
          if(d<bestDist){ bestDist=d; best=f; }
        });
        if(best && bestDist<86) catchFish(best);
      }
    }else if(hook.mode==='rise'){
      hook.y-=330*dt;
      if(hook.y<=homeY){ hook.y=homeY; hook.mode='idle'; }
    }else if(hook.mode==='carry'){
      hook.y-=300*dt;
      if(hook.fish){
        hook.fish.x=hook.x;
        hook.fish.y=hook.y+52;
        hook.fish.vx=Math.abs(hook.fish.vx);
        drawFish(hook.fish);
      }
      if(hook.y<=homeY){ hook.y=homeY; hook.mode='bucket'; }
    }else if(hook.mode==='bucket'){
      var bc=bucketCenter(), f=hook.fish;
      if(f){
        f.x+=(bc.x-f.x)*Math.min(1,dt*5.2);
        f.y+=((bc.y-14)-f.y)*Math.min(1,dt*5.2);
        f.flyScale=Math.max(0.42,f.flyScale-dt*1.5);
        drawFish(f);
        if(Math.abs(f.x-bc.x)<16 && Math.abs(f.y-(bc.y-14))<16) landInBucket(f);
      }else{
        hook.mode='idle';
      }
    }
    var inWater=hook.y>wt;
    if(inWater && !hook.wasInWater) pondRipple(hook.x,wt+6,false);
    if(!inWater && hook.wasInWater && hook.mode!=='carry') pondRipple(hook.x,wt+6,false);
    hook.wasInWater=inWater;
    drawHook();
    pond.raf=requestAnimationFrame(pondTick);
  }
  function startFishing(){
    if(!pond.built){
      pond.built=true;
      var s=pondSize();
      pond.hook.x=s.w*0.56; pond.hook.y=hookHomeY();
      pond.hook.tx=pond.hook.x; pond.hook.ty=pond.hook.y;
      for(var i=0;i<9;i++) spawnFish(true);
      updateBucket();
      drawHook();
    }
    if(!pond.running){
      pond.running=true;
      pond.lastT=performance.now();
      pond.raf=requestAnimationFrame(pondTick);
    }
  }
  function stopFishing(){
    pond.running=false;
    pond.dragging=false;
    if(pond.raf) cancelAnimationFrame(pond.raf);
    var hook=pond.hook;
    if(hook.fish){
      /* put a half-caught fish gently back in the pond */
      hook.fish.caught=false;
      hook.fish.el.classList.remove('caught');
      hook.fish.flyScale=1;
      hook.fish.y=pondSize().h*0.5;
      hook.fish=null;
    }
    hook.mode='idle';
    hook.y=hookHomeY();
    drawHook();
  }
  window.addEventListener('resize',function(){
    if(!pond.built) return;
    var s=pondSize();
    pond.hook.x=clamp(pond.hook.x,s.w*0.1,s.w*0.96);
    pond.fish.forEach(function(f){
      f.x=clamp(f.x,-f.w,s.w+f.w);
      f.y=clamp(f.y,s.h*0.32,s.h*0.9);
      drawFish(f);
    });
    drawHook();
  });

  /* ================= NAVIGATION + TRACKING HOOK =================
     Outermost openPlace wrapper: every navigation in the game flows
     through here, so usage tracking and the two new places stay in
     sync no matter which older wrapper handled the switch. */
  var prevOpenPlace=openPlace;
  openPlace=function(id){
    prevOpenPlace(id);
    var landed=activePlaceId()||id;
    usageOnOpen(landed);
    if(landed!=='memory') stopMemory();
    if(landed!=='fishing') stopFishing();
    if(landed==='memory') startMemory();
    if(landed==='fishing') startFishing();
    if(landed==='parents') renderUsage();
  };
  /* count the place he lands on when the card first opens */
  usageOnOpen(activePlaceId());
  renderUsage();
})();
```
