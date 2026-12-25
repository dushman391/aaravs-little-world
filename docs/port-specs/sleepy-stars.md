# Sleepy Stars — porting spec (Muse reference, quality bar)
Source: `kids-ipad-games/index.html` CSS ~934-980, HTML ~2221-2241, JS ~9138-9233.

## Purpose / feel
Dim, slow wind-down: deep-blue night, soft moon, drifting clouds + little plane, ten sleepy stars tapped/counted one at a time, moon goodnight, slow dim + quiet reset. No confetti/scores/fast/flashing. Opening screen of app. Works muted (badges+dots carry counting). Dock also dims (`body.sleepy-open .dock{background:#141F3A}`, buttons opacity .72, active 1).

## Scene composition / layers (z-order)
1. Scene gradient `linear-gradient(180deg,#101A38 0%,#18264C 52%,#22335C 78%,#2A3D63 100%)`.
2. Hills SVG bottom 19% height z2, viewBox 1000x190 preserveAspectRatio none: back path fill #1B2A4A `M0,80 Q260,10 540,62 T1000,48 L1000,190 L0,190 Z`; front #141F3A `M0,128 Q320,66 640,108 T1000,100 L1000,190 L0,190 Z`.
3. Plane z3 top:21% left:0 width74px opacity.55 brightness(.5) saturate(.35), crosses sky 80s linear infinite delay -34s (already mid-sky on entry): translateX(-110px)->105vw.
4. Moon button z5 top:11% right:5% 118x118 (88px <=640px), drop-shadow(0 0 26px rgba(246,205,110,.45)) brightness(.94), breathe scale 1->1.035, 7s ease-in-out infinite alternate.
5. Clouds z7 opacity.5 brightness(.62) saturate(.45), drift translateX(-26px)->46px 95s ease-in-out infinite alternate. Two: 104px at top9%/left7%; 82px top63%/left21% delay -40s.
6. Friends z7 bottom:2.5% 82px (64 mobile) brightness(.82) saturate(.8): owl left7%, bear left45%, cat right7%. Each has 'z z' label top:-16 right:-4 color #AFC6EA Fredoka 700 17px, float translateY(3px)->-5px opacity .45->.9, 4.5s ease-in-out infinite alternate.
7. Stars z8 + dot row z8. Dots: top safe-area+10px centered flex gap9px; 11px circles rgba(255,255,255,.16), .on #F2D492 glow 0 0 9px rgba(242,212,146,.75), transition background/box-shadow 1.2s.

## Stars: exact layout/colours
10 stars, button 68x68 (58 mobile) translate(-50%,-50%), inner SVG 42px (36 mobile) path `M50 8l11 25 27 3-20 18 6 27-24-14-24 14 6-27L12 36l27-3z` viewBox 0 0 100 100.
Positions (x%,y%,fill,voice colour key): (11,36,#F2D492,yellow)(30,15,#F5F0E1,white)(47,26,#EFA8B8,pink)(62,14,#9CC4E4,blue)(76,30,#C3AEE0,purple)(22,44,#9CC4E4,blue)(40,52,#F2D492,yellow)(57,44,#A8D8B9,green)(70,58,#EFA8B8,pink)(88,50,#F0BE8A,orange).
Unlit: svg opacity .34, twinkle opacity .26<->.46 5.5s ease-in-out infinite alternate, per-star delay i*0.7s. Lit: opacity .96, animation none, scale(1.14), drop-shadow(0 0 13px rgba(255,226,150,.85)); transition opacity/filter/transform 1.4s (slow bloom, key quality detail).
Badge: absolute top2 right2 min23x23 pill bg rgba(16,26,56,.82) color #F7E3B0 Fredoka700 14px, opacity 0->1 transition 1s, shows count assigned at tap (order tapped, not fixed).
Dimming (after 10): lit svg opacity .3 filter none scale1, badges opacity0 — inherits 1.4s/1s transitions = slow fade.

## Interactions / state machine
- Tap unlit star (ignored if locked or already lit): count++, light+badge+dot, voice queue [num-<count>, color-<colour>]; lock 950ms then unlock (prevents mashing ahead of voice).
- 10th: queue [num-10, color, sleep-goodnight]; after 9500ms (sound on) or 3200ms (muted) add .dimming; 2600ms later resetSky (count0, unlight, clear badges/dots, unlock).
- Moon tap: say sleep-goodnight. Cloud/plane tap: say sleep-shh. Friend tap: queue [<owl|bear|cat>, sleep-shh].
- Leave place: clear resetTimer; if count>=10 reset immediately else unlock. Re-entry preserves partial count.
- Reduced motion: moon/cloud/plane/star/zzz animations none.

## Voice keys
num-1..num-10, color-yellow/white/pink/blue/purple/green/orange, sleep-goodnight, sleep-shh, owl, bear, cat. No tones/pads (softTone is no-op, explicitly removed).

## Shared audio sequencing contract (all three places)
- One voice element, sprite packs; `say(key)` cuts previous line instantly (generation counter), never queues stale lines. Unknown key = silent but fires ended after 60ms so chains don't stall. Clip seek start-0.06s / end+0.03s inside surrounding silence to avoid clipping/bleed; end detected by 25ms poll of currentTime>=endAt plus fallback timer (dur+6s).
- `sayQueue(keys)`: clips play strictly sequentially on real 'ended'; a fresh `say()` retires the queue (latest tap wins). onStep fires as each clip starts (picture/word sync).
- `sayAnimal(nameKey, animal)`: voice name finishes -> 80ms pause -> real animal recording alone. Tap during name replaces it (old animal never sounds); tap during recording queues latest-only behind it; plain voice lines never talk over a sequence (queued latest-only). Fallback only well after name due to end (dur+2.8s), never while loading/speaking.
- Leaving place: stopVoice()+stopAllSfx() in navigation; per-place stop functions cancel timers/rAF and reset state. No ambient/background music anywhere. Full volume everywhere (reduced volume was inaudible in cabin).
- Asset dependencies by name only: recorded voice sprite packs (keys cited per place), real-animal recording sprite `assets/sfx/animals.mp3`, flat storybook picture set (`toyImg(kind)` / `.toy3d-img`). No asset files included in this spec; content packs stay private (R2).

## Verbatim CSS
```css
/* ---------- SLEEPY STARS (goodnight sky) ----------
   A dim, slow place for winding down: deep-blue night, a soft moon,
   clouds and a little plane drifting very slowly, and ten sleepy
   stars to tap and count, one at a time. No confetti, no scores,
   no fast or flashing animation; voice plays at full volume here. */
body.sleepy-open .dock{background:#141F3A}
body.sleepy-open .dock-btn{opacity:.72}
body.sleepy-open .dock-btn.active{opacity:1}
.sleepy{background:linear-gradient(180deg,#101A38 0%,#18264C 52%,#22335C 78%,#2A3D63 100%)}
.sleepy-hills{position:absolute;left:0;right:0;bottom:0;width:100%;height:19%;z-index:2;pointer-events:none}
.sleepy-moon{position:absolute;top:11%;right:5%;width:118px;height:118px;z-index:5;line-height:0;filter:drop-shadow(0 0 26px rgba(246,205,110,.45)) brightness(.94);animation:sleepyBreathe 7s ease-in-out infinite alternate}
.sleepy-moon .toy3d-img{width:100%;height:100%}
@keyframes sleepyBreathe{from{transform:scale(1)}to{transform:scale(1.035)}}
.sleepy-cloud{position:absolute;z-index:7;line-height:0;opacity:.5;filter:brightness(.62) saturate(.45);animation:sleepyDrift 95s ease-in-out infinite alternate}
.sleepy-cloud .toy3d-img{width:100%;height:100%}
@keyframes sleepyDrift{from{transform:translateX(-26px)}to{transform:translateX(46px)}}
.sleepy-plane{position:absolute;top:21%;left:0;width:74px;z-index:3;line-height:0;opacity:.55;filter:brightness(.5) saturate(.35);animation:sleepyPlane 80s linear infinite;animation-delay:-34s}
.sleepy-plane .toy3d-img{width:100%;height:auto}
@keyframes sleepyPlane{from{transform:translateX(-110px)}to{transform:translateX(105vw)}}
.sleepy-dots{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);display:flex;gap:9px;z-index:8;pointer-events:none}
.sleepy-dots span{width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.16);transition:background 1.2s,box-shadow 1.2s}
.sleepy-dots span.on{background:#F2D492;box-shadow:0 0 9px rgba(242,212,146,.75)}
.sleepy-star{position:absolute;width:68px;height:68px;transform:translate(-50%,-50%);z-index:8;display:grid;place-items:center}
.sleepy-star svg{width:42px;height:42px;opacity:.34;transition:opacity 1.4s,filter 1.4s,transform 1.4s;animation:sleepyTwinkle 5.5s ease-in-out infinite alternate}
@keyframes sleepyTwinkle{from{opacity:.26}to{opacity:.46}}
.sleepy-star.lit svg{opacity:.96;animation:none;transform:scale(1.14);filter:drop-shadow(0 0 13px rgba(255,226,150,.85))}
.sleepy-star .sleepy-badge{position:absolute;top:2px;right:2px;min-width:23px;height:23px;padding:0 5px;border-radius:999px;background:rgba(16,26,56,.82);color:#F7E3B0;font-family:"Fredoka","SF Pro Rounded",ui-rounded,sans-serif;font-weight:700;font-size:14px;display:grid;place-items:center;opacity:0;transition:opacity 1s;pointer-events:none}
.sleepy-star.lit .sleepy-badge{opacity:1}
.sleepy.dimming .sleepy-star.lit svg{opacity:.3;filter:none;transform:scale(1)}
.sleepy.dimming .sleepy-star .sleepy-badge{opacity:0}
.sleepy-friend{position:absolute;bottom:2.5%;width:82px;height:82px;z-index:7;line-height:0;filter:brightness(.82) saturate(.8)}
.sleepy-friend .toy3d-img{width:100%;height:100%}
.sleepy-friend .sleepy-zzz{position:absolute;top:-16px;right:-4px;color:#AFC6EA;font-family:"Fredoka","SF Pro Rounded",ui-rounded,sans-serif;font-weight:700;font-size:17px;animation:sleepyZzz 4.5s ease-in-out infinite alternate;pointer-events:none}
@keyframes sleepyZzz{from{transform:translateY(3px);opacity:.45}to{transform:translateY(-5px);opacity:.9}}
@media (max-width:640px){.sleepy-moon{width:88px;height:88px}.sleepy-star{width:58px;height:58px}.sleepy-star svg{width:36px;height:36px}.sleepy-friend{width:64px;height:64px}.sleepy-plane{width:58px}}
@media (prefers-reduced-motion: reduce){.sleepy-moon,.sleepy-cloud,.sleepy-plane,.sleepy-star svg,.sleepy-friend .sleepy-zzz{animation:none}}

/* ---------- NURSERY RHYMES (book-edition listening place) ---------- */
.rhymes{background:linear-gradient(180deg,#101d3d 0%,#1d3260 55%,#2c4a72 100%)}
.rhyme-stage{position:absolute;left:0;right:0;top:0;bottom:var(--rhyme-bar-h,124px);overflow:hidden;touch-action:none}
.rhyme-stage canvas{display:block;width:100%;height:100%}
.rhyme-fallback{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(90% 80% at 50% 35%,#35548c,#14264d 75%)}
.rhyme-fallback svg{width:min(46vh,70vw);height:min(46vh,70vw);filter:drop-shadow(0 24px 30px rgba(0,0,0,.45))}
.jj-book{position:absolute;inset:0;z-index:3;overflow:hidden;background:#d9edf2}
.jj-book svg{display:block;width:100%;height:100%}
.rhyme-hotspot{position:absolute;z-index:6;border-radius:28px;background:transparent;-webkit-tap-highlight-color:transparent}
.rhyme-hotspot:focus-visible{outline:4px solid #FFD93D;outline-offset:-4px}
```
## Verbatim HTML
```html
  <!-- SLEEPY STARS (goodnight sky) -->
  <section id="view-sleepy" class="view active">
    <div class="scene sleepy" id="sleepyScene">
      <div class="sleepy-dots" id="sleepyDots" aria-hidden="true"></div>
      <button class="sleepy-cloud" style="top:9%;left:7%;width:104px;height:104px" data-sleepy-cloud aria-label="Sleepy cloud"><img class="toy3d-img" data-toy="cloud" alt=""></button>
      <button class="sleepy-cloud" style="top:63%;left:21%;width:82px;height:82px;animation-delay:-40s" data-sleepy-cloud aria-label="Sleepy cloud"><img class="toy3d-img" data-toy="cloud" alt=""></button>
      <div class="sleepy-plane" id="sleepyPlane" aria-hidden="true"><img class="toy3d-img" data-toy="airplane" alt=""></div>
      <button class="sleepy-moon" id="sleepyMoon" aria-label="Goodnight moon"><img class="toy3d-img" data-toy="moon" alt=""></button>
      <svg class="sleepy-hills" viewBox="0 0 1000 190" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,80 Q260,10 540,62 T1000,48 L1000,190 L0,190 Z" fill="#1B2A4A"/>
        <path d="M0,128 Q320,66 640,108 T1000,100 L1000,190 L0,190 Z" fill="#141F3A"/>
      </svg>
      <div id="sleepyStars"></div>
      <button class="sleepy-friend" style="left:7%" data-sleepy-friend="owl" aria-label="Sleepy owl"><img class="toy3d-img" data-toy="owl" alt=""><span class="sleepy-zzz">z z</span></button>
      <button class="sleepy-friend" style="left:45%" data-sleepy-friend="bear" aria-label="Sleepy bear"><img class="toy3d-img" data-toy="bear" alt=""><span class="sleepy-zzz">z z</span></button>
      <button class="sleepy-friend" style="right:7%" data-sleepy-friend="cat" aria-label="Sleepy cat"><img class="toy3d-img" data-toy="cat" alt=""><span class="sleepy-zzz">z z</span></button>
    </div>
  </section>

  <!-- NURSERY RHYMES (listening place) -->
  <section id="view-rhymes" class="view">
```
## Verbatim JS
```js
/* ================= SLEEPY STARS =================
   Ten dim stars in a deep-blue sky. Tapping one lights it softly,
   shows its number, and the voice counts it slowly,
   naming its colour too. At ten the moon says goodnight, the stars
   slowly dim, and the sky quietly resets. The moon, clouds, plane
   and the sleeping owl, bear and cat answer with soft goodnight
   lines. Works muted: number badges and the dot row carry the
   counting. Everything reuses the recorded voice packs, so it
   works offline once opened and adds no new files. */
(function(){
  var scene=document.getElementById('sleepyScene');
  var starsBox=document.getElementById('sleepyStars');
  var dotsBox=document.getElementById('sleepyDots');
  if(!scene||!starsBox) return;
  var STAR_DEFS=[
    {x:11,y:36,c:'#F2D492',k:'color-yellow'},{x:30,y:15,c:'#F5F0E1',k:'color-white'},
    {x:47,y:26,c:'#EFA8B8',k:'color-pink'},{x:62,y:14,c:'#9CC4E4',k:'color-blue'},
    {x:76,y:30,c:'#C3AEE0',k:'color-purple'},{x:22,y:44,c:'#9CC4E4',k:'color-blue'},
    {x:40,y:52,c:'#F2D492',k:'color-yellow'},{x:57,y:44,c:'#A8D8B9',k:'color-green'},
    {x:70,y:58,c:'#EFA8B8',k:'color-pink'},{x:88,y:50,c:'#F0BE8A',k:'color-orange'}
  ];
  var count=0, locked=false, resetTimer=null, starEls=[], dotEls=[];
  STAR_DEFS.forEach(function(d,i){
    var dot=document.createElement('span'); dotsBox.appendChild(dot); dotEls.push(dot);
    var b=document.createElement('button'); b.className='sleepy-star';
    b.style.left=d.x+'%'; b.style.top=d.y+'%';
    b.setAttribute('aria-label','Sleepy star');
    b.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8l11 25 27 3-20 18 6 27-24-14-24 14 6-27L12 36l27-3z" fill="'+d.c+'"/></svg><span class="sleepy-badge"></span>';
    b.style.animationDelay=(i*0.7)+'s';
    b.querySelector('svg').style.animationDelay=(i*0.7)+'s';
    b.addEventListener('click',function(){ tapStar(b,d); });
    starsBox.appendChild(b); starEls.push(b);
  });
  /* no ambient pad tones here either — voice only (2026-12-22) */
  function softTone(){}
  function resetSky(){
    count=0; locked=false;
    scene.classList.remove('dimming');
    starEls.forEach(function(el){ el.classList.remove('lit'); el.querySelector('.sleepy-badge').textContent=''; });
    dotEls.forEach(function(el){ el.classList.remove('on'); });
  }
  function tapStar(el,def){
    if(locked || el.classList.contains('lit')) return;
    locked=true;
    count++;
    el.classList.add('lit');
    el.querySelector('.sleepy-badge').textContent=count;
    if(dotEls[count-1]) dotEls[count-1].classList.add('on');
    softTone();
    if(count>=10){
      sayQueue(['num-10',def.k,'sleep-goodnight']);
      resetTimer=setTimeout(function(){
        scene.classList.add('dimming');
        resetTimer=setTimeout(resetSky,2600);
      }, soundOn?9500:3200);
    }else{
      sayQueue(['num-'+count,def.k]);
      setTimeout(function(){ locked=false; },950);
    }
  }
  document.getElementById('sleepyMoon').addEventListener('click',function(){
    softTone(); say('sleep-goodnight');
  });
  scene.querySelectorAll('[data-sleepy-cloud]').forEach(function(c){
    c.addEventListener('click',function(){ softTone(); say('sleep-shh'); });
  });
  document.getElementById('sleepyPlane').addEventListener('click',function(){
    softTone(); say('sleep-shh');
  });
  scene.querySelectorAll('[data-sleepy-friend]').forEach(function(f){
    f.addEventListener('click',function(){
      softTone(); sayQueue([f.dataset.sleepyFriend,'sleep-shh']);
    });
  });
  /* low voice volume only while this place is open */
  var prevOpenPlace=openPlace;
  openPlace=function(id){
    prevOpenPlace(id);
    document.body.classList.toggle('sleepy-open', id==='sleepy');
    try{ voiceAudio.volume=1; voiceAudio.muted=false; }catch(e){} /* full volume everywhere: 0.45 here was inaudible in a cabin */
    if(id!=='sleepy' && resetTimer){ clearTimeout(resetTimer); resetTimer=null; if(count>=10) resetSky(); else locked=false; }
  };
  try{ voiceAudio.volume=1; voiceAudio.muted=false; }catch(e){} /* sleepy is the opening place: still full volume */
})();
</script>

```
