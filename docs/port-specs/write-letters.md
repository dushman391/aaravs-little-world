# Write Letters (A-Z tracing) — porting spec (Muse reference, quality bar)
Source: CSS ~584-697, HTML ~2226-2258, JS ~6730-7152, shared snap engine ~6968-7020. The hit game: trace uppercase letter, meet its animal. Port motion faithfully.

## Purpose / feel
One big uppercase letter at a time A->Z, golden dot demonstrates stroke by stroke, child traces dotted letter, dots light in letter colour, animal friend beside board gains colour/size as letter fills, finish = animal celebrates ("A! A is for Alligator!") + real animal sound, next letter arrives by itself. No score/losing; coverage not stroke order counts. Voice drives screens, never fixed timers.

## Letters / animals / stroke paths (verbatim, board viewBox 100x100)
A alligator: M28 86 L50 14 L72 86 | M37 60 H63
B bear: M32 14 V86 | M32 14 H54 Q74 14 74 32 Q74 50 54 50 H32 | M32 50 H56 Q76 50 76 68 Q76 86 56 86 H32
C cat: M74 30 Q62 14 48 14 Q24 14 24 50 Q24 86 48 86 Q62 86 74 70
D dog: M32 14 V86 | M32 14 H50 Q78 14 78 50 Q78 86 50 86 H32
E elephant: M70 14 H32 V86 H70 | M32 50 H62
F frog: M70 14 H32 V86 | M32 50 H60
G giraffe: M76 30 Q64 14 50 14 Q24 14 24 50 Q24 86 50 86 Q76 86 76 56 H56
H horse: M30 14 V86 | M70 14 V86 | M30 50 H70
I iguana: M34 14 H66 | M50 14 V86 | M34 86 H66
J jellyfish: M44 14 H74 | M62 14 V66 Q62 86 44 86 Q28 86 28 70
K koala: M32 14 V86 | M68 14 L36 48 | M42 42 L70 86
L lion: M34 14 V86 H70
M monkey: M24 86 V14 L50 52 L76 14 V86
N narwhal: M28 86 V14 L72 86 V14
O owl: M50 14 Q78 14 78 50 Q78 86 50 86 Q22 86 22 50 Q22 14 50 14 Z
P panda: M32 86 V14 H54 Q76 14 76 34 Q76 54 54 54 H32
Q quail: O path | M58 68 L78 90
R raccoon: P path (M32 86 V14 H54 Q76 14 76 34 Q76 54 54 54 H32) | M52 54 L74 86
S sheep: M72 28 Q62 14 48 14 Q28 14 28 32 Q28 48 50 50 Q74 52 74 68 Q74 86 50 86 Q34 86 26 72
T turtle: M24 14 H76 | M50 14 V86
U urchin: M28 14 V62 Q28 86 50 86 Q72 86 72 62 V14
V vole: M26 14 L50 86 L74 14
W whale: M18 14 L32 86 L50 36 L68 86 L82 14
X xrayfish: M28 14 L72 86 | M72 14 L28 86
Y yak: M26 14 L50 46 L74 14 | M50 46 V86
Z zebra: M28 14 H72 L28 86 H72
Letter colour cycles TILE_COLORS[idx % len] as --write-color.

## Scene layers (verbatim constants)
- Scene bg linear-gradient(180deg,#CDEFF7 0%,#FFF6DC 55%,#D9F0E4 100%), flex column.
- Progress stars row: 26 dots 9.3px gap3.4 padding 11.9px 64.6px 0 17px; done #FFC93C; now scale1.55 white ring 2.5px var(--write-color); transition .3s.
- Main: flex centre gap min(4vw,34px) padding 8.5px 17px 17px. Board: width min(56vw,70vh) aspect 1, bg #FFFDF6 radius27.2 shadow 0 6.8px 0 rgba(55,66,60,.14), inset ring 3.4px rgba(169,113,75,.16); touch-action none; transition box-shadow .4s. Done: + 0 0 0 5.1px #FFC93C, 0 0 34px rgba(255,201,60,.75).
- SVG layers: rules y14/50(mid dashed #F6D9C8 2.2 2.2)/86 x6-94 stroke #DCE9F2 w.55 -> guide -> demoTrail -> dots -> trail -> start dot -> demo dot.
- Guide stroke #E3EDE4 w7.4 round; dots r1.6 fill #B9CFC2 .lit var(--write-color) transition fill .15s; sampled steps=max(2,round(len/3.4)) per stroke.
- Start dot r3.1 fill #57B84B stroke #FFF w1.1 pulse scale1<->1.35 1.5s ease-in-out infinite (transform-box fill-box).
- Child ink .write-trail stroke var(--write-color) w5 opacity .82 round. Demo trail #F2C14E w2.7 opacity .85; demo dot r3.4 #FFC93C stroke #FFF w1.2 glow drop-shadow(0 0 2.5px rgba(242,193,78,.95)).
- Letter chip: absolute top/left 11.9px, 54.4px square radius17 bg var(--write-color) white 700 32.3px, shadow 0 4.2px 0 rgba(55,66,60,.20), :active scale.94. Tap = hear prompt again (or prompt+demo if untouched).
- Side column gap15.3: animal circle width min(27vw,34vh) aspect1 radius50% radial-gradient(circle at 50% 68%,#DFF0D2 0 58%,rgba(255,255,255,.65) 59%), art 84%; letter badge 42.5px circle bottom-right var(--write-color). Controls row gap11.9: prev/replay(pencil)/next 56.1px circles white shadow, :active scale.93, icon 34px.
- Animal progress: filter saturate(0.25+0.75p) opacity(0.55+0.45p), transform scale(0.86+0.14p), transition filter .3s. Done: friendBounce .65s ease 2 (translateY0 -> -17px rotate-5deg @35% -> scale1.06 @70% -> 0).
- Portrait: main column, board min(88vw,54vh), side row, animal min(34vw,20vh).
- Reduced motion: start pulse + animal bounce none.

## Golden-dot demo (exact)
- After prompt voice finishes only (fallback 6000ms; greeting trace-hi+prompt fallback 11500ms), if untouched (litCount 0, not drawing/finished).
- rAF constant speed 52 board units/s along sampled points; stroke change = pause expressed as 14 units distance (~270ms lift between strokes, dot hidden during gap segment, new demo-trail polyline per stroke).
- End: rest 650ms on last point, hide+clear trail, idle re-arm 9000ms re-demo if unfinished/not drawing.
- Pointerdown cancels demo instantly. Replay control pluck(6)+demo; prev pluck(2) (idx+25)%26, next pluck(5) (idx+1)%26, both speak prompt.

## Tracing interaction (exact)
- Pointer capture on board; coords x=(clientX-rect.left)/rect.width*100 (same y). Move sub-steps ceil(dist/2).
- Dot lighting radius 5 units (R2=25, narrow corridor — beside the letter does not light it). Permanent, monotonic.
- Snap-to-track ink (shared traceTrailTo): project to nearest guide segment, prefer current stroke within best+3; enter radius 5.5, exit 8 (hysteresis); ink down track centre w5, append if moved >0.9; outside exit ink lifts, resumes new segment on re-entry; never scribbles outside.
- Milestones floor(prog*4) (prog<0.96): pluck(ms+2) + sparkle 6 at finger.
- Animal tap: WAAPI scale1->1.12 rotate-4deg->1, 480ms ease; voice "X is for Animal!" then real animal recording alone after name (animals without real sound: jellyfish, turtle, urchin, xrayfish, vole, yak, narwhal — name only, never faked).

## Completion / sequencing (exact)
- Finish iff prog>=0.96 of ALL dots AND every stroke >=85% lit (crossbar of A, second bar of E, leg of R must really be traced).
- On finish: all dots lit, progress(1), done star gold, scene.done glow, confetti at board centre, sparkle 10 at animal, pluck(5), pluck(7)+180ms. All 26 done: +trace-alldone, rainConfetti +700ms.
- Voice: trace-done-<letter> (+trace-alldone), fallback 6500ms (all-done 10500ms). Then animal real sound alone; advance 350ms after it really ends (safety whenAudioQuiet, fallback (animalDur+4)s); no-sound animal advance +450ms. Next letter wraps (idx+1)%26, done set resets after Z.
- writeSayThen guards: seq stamp + pendingId + active check; fallback never fires over voice/animal audio (retries +500ms while audioBusy). Leaving: timers cleared, seq/demoToken retired, queue retired, all audio stops. No background music.

## Voice keys (names only; private content pack)
trace-hi, trace-prompt-a..z, trace-animal-a..z, trace-done-a..z, trace-alldone. Real animal recordings sprite by animal name. In Aru Valley: Manoj cloned voice, child name templated from profile, never hardcoded.

## Acceptance tests
- Demo stroke order/pauses/speed; cancel on touch; idle 9s.
- 96/85 completion incl. multi-stroke letters (A crossbar alone missing must not finish).
- Ink snap/lift/re-entry; corridor radius 5.
- Animal colour/size progress; celebration -> animal sound -> next letter sequencing, no overlap, stale-line guards.
