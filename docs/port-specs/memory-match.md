# Memory Match — porting spec (Muse reference, quality bar)
Source: CSS ~1084-1130, HTML ~2360-2372, JS ~17404-17562.

## Purpose / feel
Flip big cards, find 6 matching pairs; voice names every picture; kind peek at round start; stars fill per match; no timer/score/losing; wrong pair wiggles gently and flips back.

## Scene composition / layers
- Felt table: radial gold glow top `radial-gradient(120% 90% at 50% 0%,rgba(255,217,61,.20),transparent 55%)`, dark vignette bottom, base `linear-gradient(180deg,#1d5c50,#17493f 52%,#123a33)`. ::before speckle texture opacity.5: two dot grids 46px/64px (white .13 1.6px, gold .10 1.2px, offset 22/30).
- Wrap: flex column center gap12 padding 64/14/16 (118 top <=700px).
- Top row z8: theme picks + stars. Pick 58px (50 mobile) radius18 bg rgba(255,253,246,.94) shadow 0 4px 0 rgba(6,30,25,.45),0 10px 20px; icon 44px; active: gold ring 0 0 0 4px #FFD93D + translateY(-3px); transition .2s.
- Stars: 6x '★' 27px (21 mobile) gap6 color rgba(255,255,255,.28); .on #FFD93D scale(1.22) rotate(-8deg) glow; transition color/transform/text-shadow .35s.
- Grid z5: 4 columns x 3 rows = 12 cards, gap12 (9 mobile), width min(700px,94vw,calc((100dvh-252px)*1.10)) (mobile 100dvh-330px), min 272px. Card aspect-ratio .82, radius18, perspective 700px.
- Next button: absolute right16 top76+safe 72px circle gold gradient #FFE29A->#F6B93B, shadow 0 6px 0 rgba(120,75,0,.55); hidden opacity0 pointer-events none; .ready opacity1 + nextPulse scale1->1.12 1.1s ease-in-out infinite alternate; transition opacity/transform .25s. Glyph ➜ 36px #5b4a1f.

## Card faces
- Inner: preserve-3d, transition transform .55s cubic-bezier(.34,1.3,.5,1) (slight overshoot — key feel). Flipped rotateY(180deg). Faces absolute inset0 radius18 backface-hidden grid center overflow hidden.
- Back: gold radial center, 45deg pinstripes rgba(255,255,255,.07) 10/20px, base linear 155deg #E4573D->#C93B2E 55%->#A82E35; inset ring 4px rgba(255,243,214,.9), inset bottom shade, drop shadow 0 12px 22px rgba(4,26,21,.45). Smiling star SVG 52% (verbatim MEM_BACK in JS): star #FFD93D, eyes #8A5A00 r3, smile stroke 3.4.
- Front: radial #FFFDF6->#FFF3D6 78%->#F7E3B0, rotateY(180), inset white ring 4px, picture 82% drop-shadow(0 8px 8px rgba(90,60,20,.22)).
- Matched front: gold inset ring + 0 0 0 3px rgba(255,217,61,.65) + 0 0 30px gold glow; picture memBounce .65s ease x2: 0/100% translateY0 scale1; 35% translateY(-9%) scale1.07 rotate(-3deg); 70% scale1.03.
- Wiggle (wrong): inner memWiggle .45s ease keeping rotateY180: 30% rotate(-2.4deg), 65% rotate(2.4deg).

## Themes / content (exact)
6 pairs sampled without replacement from theme, deck duplicated+shuffled.
- Animals (icon elephant, 16): elephant dog cat cow lion pig monkey duck sheep horse bear panda owl fox frog bee — each say=<name>, animal=<name> (real recording after name).
- Sea friends (icon dolphin, 12): dolphin whale shark crab octopus turtle fish starfish jellyfish squid pufferfish seal — say=<name>, no animal recording in this place.
- Yummy food (icon apple, 11): apple(read-say-apple) watermelon(sf-watermelon) pineapple(sf-pineapple) bscake(read-say-cake) cookie(read-say-cookie) egg(read-say-egg) milk(sf-milk) carrot(sf-carrot) jam(sf-jam) yogurt(sf-yogurt) lemonade(sf-lemonade).

## Interactions / timings (exact state machine)
- New round: token++ cancels all pending timers; lock=true; clear stars/next; build deck face-down; +380ms flip ALL up (peek); +1500ms flip all down; +420ms unlock. (Flip anim .55s overlaps these.)
- Theme pick tap: switch+new round; tapping current theme ignored unless round done (then reshuffle same theme).
- Card tap ignored if locked/roundDone/already flipped/matched. Else flip + say(item.say) immediately; collect open[].
- Second card: lock. Match: +460ms add .matched both, matched++, star on, sparkle at both card centers (9 bits ✨⭐💛), voice: animal theme sayAnimal(name,animal); else queue [name, sf-cheer<1-3 random>]; unlock immediately after that 460ms step.
- Final match: roundDone, next.ready, confettiBurst at grid center y-40 (14 particles), animal: sayAnimal then +3400ms say read-welldone; else queue [name,sf-cheer1,read-welldone].
- Mismatch: +780ms wiggle both; +620ms unflip+remove wiggle; +380ms unlock. No negative voice.
- Next tap: new round same theme.
- Enter: first time build picks+round; re-enter after done = new round; mid-round preserved. Leave: token++, clear timers, unflip unmatched, unlock (matched stay).
- Sparkle helper: n bits font 13-26px, radial dist 34-78px, rise -14, scale1->.4 fade, 640ms cubic-bezier(.2,.8,.3,1), WAAPI. Confetti: 14 rects colors #FF595E #FFCA3A #06D6A0 #1982C4 #FF924C #6A4C93, dist52-108 +28 fall, scale->0, 620ms same easing.

## Shared audio sequencing contract (all three places)
- One voice element, sprite packs; `say(key)` cuts previous line instantly (generation counter), never queues stale lines. Unknown key = silent but fires ended after 60ms so chains don't stall. Clip seek start-0.06s / end+0.03s inside surrounding silence to avoid clipping/bleed; end detected by 25ms poll of currentTime>=endAt plus fallback timer (dur+6s).
- `sayQueue(keys)`: clips play strictly sequentially on real 'ended'; a fresh `say()` retires the queue (latest tap wins). onStep fires as each clip starts (picture/word sync).
- `sayAnimal(nameKey, animal)`: voice name finishes -> 80ms pause -> real animal recording alone. Tap during name replaces it (old animal never sounds); tap during recording queues latest-only behind it; plain voice lines never talk over a sequence (queued latest-only). Fallback only well after name due to end (dur+2.8s), never while loading/speaking.
- Leaving place: stopVoice()+stopAllSfx() in navigation; per-place stop functions cancel timers/rAF and reset state. No ambient/background music anywhere. Full volume everywhere (reduced volume was inaudible in cabin).
- Asset dependencies by name only: recorded voice sprite packs (keys cited per place), real-animal recording sprite `assets/sfx/animals.mp3`, flat storybook picture set (`toyImg(kind)` / `.toy3d-img`). No asset files included in this spec; content packs stay private (R2).

## Verbatim CSS
```css
/* ---------- MEMORY MATCH ---------- */
.memory-scene{background:
  radial-gradient(120% 90% at 50% 0%,rgba(255,217,61,.20),rgba(255,217,61,0) 55%),
  radial-gradient(90% 70% at 50% 115%,rgba(10,40,34,.55),rgba(10,40,34,0) 60%),
  linear-gradient(180deg,#1d5c50 0%,#17493f 52%,#123a33 100%)}
.memory-scene::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.5;
  background-image:radial-gradient(rgba(255,255,255,.13) 1.6px,transparent 1.7px),radial-gradient(rgba(255,217,61,.10) 1.2px,transparent 1.3px);
  background-size:46px 46px,64px 64px;background-position:0 0,22px 30px}
.memory-wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:64px 14px 16px;box-sizing:border-box}
.memory-top{display:flex;align-items:center;gap:16px;z-index:8}
.memory-picks{display:flex;gap:9px}
.memory-pick{width:58px;height:58px;border-radius:18px;background:rgba(255,253,246,.94);box-shadow:0 4px 0 rgba(6,30,25,.45),0 10px 20px rgba(0,0,0,.25);display:grid;place-items:center;transition:transform .2s,box-shadow .2s}
.memory-pick .toy3d-img{width:44px;height:44px;pointer-events:none}
.memory-pick.active{box-shadow:0 0 0 4px #FFD93D,0 4px 0 rgba(6,30,25,.45);transform:translateY(-3px)}
.memory-stars{display:flex;gap:6px;font-size:27px;line-height:1;color:rgba(255,255,255,.28)}
.memory-stars span{transition:color .35s,transform .35s,text-shadow .35s}
.memory-stars span.on{color:#FFD93D;transform:scale(1.22) rotate(-8deg);text-shadow:0 0 14px rgba(255,217,61,.85)}
.memory-grid{--mem-w:min(700px,94vw,calc((100dvh - 252px)*1.10));width:var(--mem-w);min-width:272px;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;z-index:5}
.mem-card{position:relative;aspect-ratio:.82;perspective:700px;border-radius:18px}
.mem-inner{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .55s cubic-bezier(.34,1.3,.5,1)}
.mem-card.flipped .mem-inner{transform:rotateY(180deg)}
.mem-face{position:absolute;inset:0;border-radius:18px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center;overflow:hidden}
.mem-back{background:
  radial-gradient(circle at 50% 42%,rgba(255,217,61,.34),rgba(255,217,61,0) 58%),
  repeating-linear-gradient(45deg,rgba(255,255,255,.07) 0 10px,transparent 10px 20px),
  linear-gradient(155deg,#E4573D 0%,#C93B2E 55%,#A82E35 100%);
  box-shadow:inset 0 0 0 4px rgba(255,243,214,.9),inset 0 -14px 24px rgba(90,10,10,.35),0 12px 22px rgba(4,26,21,.45)}
.mem-back svg{width:52%;height:52%;filter:drop-shadow(0 4px 6px rgba(90,10,10,.4))}
.mem-front{background:radial-gradient(120% 100% at 50% 0%,#FFFDF6 0%,#FFF3D6 78%,#F7E3B0 100%);transform:rotateY(180deg);
  box-shadow:inset 0 0 0 4px #FFF,inset 0 -12px 20px rgba(180,130,40,.18),0 12px 22px rgba(4,26,21,.45)}
.mem-front .toy3d-img{width:82%;height:82%;filter:drop-shadow(0 8px 8px rgba(90,60,20,.22))}
.mem-card.matched .mem-front{box-shadow:inset 0 0 0 4px #FFD93D,0 0 0 3px rgba(255,217,61,.65),0 0 30px rgba(255,217,61,.75),0 12px 22px rgba(4,26,21,.4)}
.mem-card.matched .mem-front .toy3d-img{animation:memBounce .65s ease 2}
@keyframes memBounce{0%,100%{transform:translateY(0) scale(1)}35%{transform:translateY(-9%) scale(1.07) rotate(-3deg)}70%{transform:translateY(0) scale(1.03)}}
.mem-card.wiggle .mem-inner{animation:memWiggle .45s ease}
@keyframes memWiggle{0%,100%{transform:rotateY(180deg) rotate(0)}30%{transform:rotateY(180deg) rotate(-2.4deg)}65%{transform:rotateY(180deg) rotate(2.4deg)}}
.mem-spark{position:absolute;z-index:9;pointer-events:none;border-radius:50%}
.memory-next{position:absolute;right:16px;top:calc(76px + env(safe-area-inset-top,0px));z-index:9;width:72px;height:72px;border-radius:50%;background:linear-gradient(160deg,#FFE29A,#F6B93B);box-shadow:0 6px 0 rgba(120,75,0,.55),0 16px 28px rgba(0,0,0,.35);display:grid;place-items:center;font-size:36px;color:#5b4a1f;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s}
.memory-next.ready{opacity:1;pointer-events:auto;animation:nextPulse 1.1s ease-in-out infinite alternate}
@media (max-width:700px){
  .memory-wrap{padding-top:118px;gap:10px}
  .memory-grid{--mem-w:min(94vw,calc((100dvh - 330px)*1.10));gap:9px}
  .memory-pick{width:50px;height:50px;border-radius:15px}
  .memory-pick .toy3d-img{width:38px;height:38px}
  .memory-stars{font-size:21px;gap:4px}
}

```
## Verbatim HTML
```html
  <!-- MEMORY MATCH -->
  <section id="view-memory" class="view">
    <div class="scene memory-scene" id="memoryScene">
      <div class="memory-wrap">
        <div class="memory-top">
          <div class="memory-picks" id="memoryPicks"></div>
          <div class="memory-stars" id="memoryStars" aria-hidden="true"></div>
        </div>
        <div class="memory-grid" id="memoryGrid"></div>
      </div>
      <button class="memory-next" id="memoryNext" aria-label="Next round">➜</button>
    </div>
  </section>
```
## Verbatim JS
```js
  /* ================= MEMORY MATCH ================= */
  var MEM_THEMES=[
    {id:'animals', icon:'elephant', label:'Animals', items:[
      {toy:'elephant',say:'elephant',animal:'elephant'},{toy:'dog',say:'dog',animal:'dog'},
      {toy:'cat',say:'cat',animal:'cat'},{toy:'cow',say:'cow',animal:'cow'},
      {toy:'lion',say:'lion',animal:'lion'},{toy:'pig',say:'pig',animal:'pig'},
      {toy:'monkey',say:'monkey',animal:'monkey'},{toy:'duck',say:'duck',animal:'duck'},
      {toy:'sheep',say:'sheep',animal:'sheep'},{toy:'horse',say:'horse',animal:'horse'},
      {toy:'bear',say:'bear',animal:'bear'},{toy:'panda',say:'panda',animal:'panda'},
      {toy:'owl',say:'owl',animal:'owl'},{toy:'fox',say:'fox',animal:'fox'},
      {toy:'frog',say:'frog',animal:'frog'},{toy:'bee',say:'bee',animal:'bee'}
    ]},
    {id:'sea', icon:'dolphin', label:'Sea friends', items:[
      {toy:'dolphin',say:'dolphin'},{toy:'whale',say:'whale'},{toy:'shark',say:'shark'},
      {toy:'crab',say:'crab'},{toy:'octopus',say:'octopus'},{toy:'turtle',say:'turtle'},
      {toy:'fish',say:'fish'},{toy:'starfish',say:'starfish'},{toy:'jellyfish',say:'jellyfish'},
      {toy:'squid',say:'squid'},{toy:'pufferfish',say:'pufferfish'},{toy:'seal',say:'seal'}
    ]},
    {id:'food', icon:'apple', label:'Yummy food', items:[
      {toy:'apple',say:'read-say-apple'},{toy:'watermelon',say:'sf-watermelon'},
      {toy:'pineapple',say:'sf-pineapple'},{toy:'bscake',say:'read-say-cake'},
      {toy:'cookie',say:'read-say-cookie'},{toy:'egg',say:'read-say-egg'},
      {toy:'milk',say:'sf-milk'},{toy:'carrot',say:'sf-carrot'},
      {toy:'jam',say:'sf-jam'},{toy:'yogurt',say:'sf-yogurt'},
      {toy:'lemonade',say:'sf-lemonade'}
    ]}
  ];
  var MEM_PAIRS=6;
  var mem={built:false,theme:0,open:[],matched:0,lock:false,timers:[],token:0,roundDone:false};
  var memScene=document.getElementById('memoryScene');
  var memGrid=document.getElementById('memoryGrid');
  var memStars=document.getElementById('memoryStars');
  var memNext=document.getElementById('memoryNext');
  var MEM_BACK='<svg viewBox="0 0 100 100" aria-hidden="true">'
    +'<path d="M50 12l9.5 24.5L85 39l-19.5 16.5L71.5 81 50 67 28.5 81l6-25.5L15 39l25.5-2.5z" fill="#FFD93D"/>'
    +'<circle cx="43" cy="47" r="3" fill="#8A5A00"/><circle cx="57" cy="47" r="3" fill="#8A5A00"/>'
    +'<path d="M43 56q7 6 14 0" stroke="#8A5A00" stroke-width="3.4" fill="none" stroke-linecap="round"/></svg>';

  function memLater(fn,ms){
    var token=mem.token;
    var t=setTimeout(function(){ if(token===mem.token) fn(); },ms);
    mem.timers.push(t);
    return t;
  }
  function memBuildPicks(){
    var picks=document.getElementById('memoryPicks');
    MEM_THEMES.forEach(function(th,i){
      var b=document.createElement('button');
      b.className='memory-pick'+(i===mem.theme?' active':'');
      b.setAttribute('aria-label',th.label);
      b.innerHTML=toyImg(th.icon,'');
      b.addEventListener('click',function(){
        if(mem.theme===i && !mem.roundDone) return;
        mem.theme=i;
        picks.querySelectorAll('.memory-pick').forEach(function(x,j){ x.classList.toggle('active',j===i); });
        memNewRound();
      });
      picks.appendChild(b);
    });
    for(var s=0;s<MEM_PAIRS;s++){
      var star=document.createElement('span'); star.textContent='★';
      memStars.appendChild(star);
    }
  }
  function memNewRound(){
    mem.token++;
    mem.timers.forEach(clearTimeout); mem.timers=[];
    mem.open=[]; mem.matched=0; mem.lock=true; mem.roundDone=false;
    memNext.classList.remove('ready');
    memStars.querySelectorAll('span').forEach(function(s){ s.classList.remove('on'); });
    var items=shuffle(MEM_THEMES[mem.theme].items.slice()).slice(0,MEM_PAIRS);
    var deck=shuffle(items.concat(items));
    memGrid.innerHTML='';
    deck.forEach(function(item){
      var card=document.createElement('button');
      card.className='mem-card';
      card.setAttribute('aria-label','Memory card');
      card.innerHTML='<span class="mem-inner">'
        +'<span class="mem-face mem-back">'+MEM_BACK+'</span>'
        +'<span class="mem-face mem-front">'+toyImg(item.toy,'')+'</span></span>';
      card._item=item;
      card.addEventListener('click',function(){ memFlip(card); });
      memGrid.appendChild(card);
    });
    /* a kind peek at the start of every round, then the cards hide */
    memLater(function(){
      memGrid.querySelectorAll('.mem-card').forEach(function(c){ c.classList.add('flipped'); });
      memLater(function(){
        memGrid.querySelectorAll('.mem-card').forEach(function(c){ c.classList.remove('flipped'); });
        memLater(function(){ mem.lock=false; },420);
      },1500);
    },380);
  }
  function memSparkleAt(card){
    var c=centerOf(card,memScene);
    sparkle(memScene,c.x,c.y,['✨','⭐','💛'],9);
  }
  function memFlip(card){
    if(mem.lock || mem.roundDone) return;
    if(card.classList.contains('flipped') || card.classList.contains('matched')) return;
    card.classList.add('flipped');
    say(card._item.say);
    mem.open.push(card);
    if(mem.open.length<2) return;
    mem.lock=true;
    var a=mem.open[0], b=mem.open[1];
    mem.open=[];
    if(a._item.toy===b._item.toy){
      memLater(function(){
        a.classList.add('matched'); b.classList.add('matched');
        mem.matched++;
        var stars=memStars.querySelectorAll('span');
        if(stars[mem.matched-1]) stars[mem.matched-1].classList.add('on');
        memSparkleAt(a); memSparkleAt(b);
        var item=a._item;
        if(mem.matched>=MEM_PAIRS){
          mem.roundDone=true;
          memNext.classList.add('ready');
          var c=centerOf(memGrid,memScene);
          confettiBurst(c.x,c.y-40,memScene);
          if(item.animal){
            sayAnimal(item.say,item.animal);
            memLater(function(){ say('read-welldone'); },3400);
          }else{
            sayQueue([item.say,'sf-cheer1','read-welldone']);
          }
        }else if(item.animal){
          /* name first, then the real animal answers — sequenced */
          sayAnimal(item.say,item.animal);
        }else{
          sayQueue([item.say,'sf-cheer'+(1+Math.floor(Math.random()*3))]);
        }
        mem.lock=false;
      },460);
    }else{
      memLater(function(){
        a.classList.add('wiggle'); b.classList.add('wiggle');
        memLater(function(){
          a.classList.remove('flipped','wiggle');
          b.classList.remove('flipped','wiggle');
          memLater(function(){ mem.lock=false; },380);
        },620);
      },780);
    }
  }
  if(memNext) memNext.addEventListener('click',function(){ memNewRound(); });
  function startMemory(){
    if(!mem.built){ mem.built=true; memBuildPicks(); memNewRound(); return; }
    if(mem.roundDone) memNewRound();
  }
  function stopMemory(){
    mem.token++;
    mem.timers.forEach(clearTimeout); mem.timers=[];
    mem.open=[]; mem.lock=false;
    if(memGrid) memGrid.querySelectorAll('.mem-card:not(.matched)').forEach(function(c){
      c.classList.remove('flipped','wiggle');
    });
  }

```
