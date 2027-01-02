# Lines & Patterns (SIMPLE only) — porting spec (Muse reference, quality bar)
Source: CSS ~711-837, HTML ~2330-2365, JS ~7541-7710 (levels) + ~8138-8680 (engine), shared snap engine JS ~6968-7020. Manoj 1 Jan 2027: "lets get the tracking games and word games end to end. Skip the complicated patterns." Port ONLY the 7 simple steps below; excluded list at end is explicit — do not build them in this pass.

## Purpose / feel
Pre-writing tracing, one clear thing per screen, full-screen landscape board, no scores/timers/losing, progress never goes backwards. Voice drives screens (golden dot starts only after prompt finishes; next step only after praise finishes, with fallbacks so nothing wedges). Praise is tracing praise ("Nice tracing!") — NEVER seek-and-find "you found it" (he is not searching).

## Included steps (7, in order, verbatim geometry; board viewBox 150x100)
Connect-the-dots (kind=connect, either dot can be start):
1. across   #E4573D from [28,50] to [122,50]  "Connect the red dots"
2. down     #57B84B from [75,20] to [75,80]   "Connect the green dots"
3. slantdown #F28C28 from [34,22] to [116,78] "Connect the orange dots"
4. slantup  #7C6BD6 from [34,78] to [116,22]  "Connect the purple dots"
Patterns (kind=pattern, single stroke, left to right):
5. zigzag #E4573D d='M16 68 L36 32 L55 68 L75 32 L94 68 L114 32 L134 68'
6. castle (castle steps) #3E7CB1 d='M14 70 H30 V32 H52 V70 H74 V32 H96 V70 H118 V32 H136 V70'
7. waves #2A9D8F d='M14 62 Q26 28 38 62 Q50 28 62 62 Q74 28 86 62 Q98 28 110 62 Q122 28 134 62'

## EXCLUDED complicated / picture-scene levels (do NOT port this pass)
Next-level patterns: tightzigzag, doublewaves, staircase, mountains, loops (loop-de-loops), cross (big X), star (one-stroke), heart, spiral, maze.
Picture scenes (all 25): castlepic, hotair, race, balloons, birthdaycake, grid-down, grid-across, grid-circles, grid-slant, faces, rainbow, sadfaces, pinetree, fishboat, tiercake, flowers, happyfaces, bugs, butterflies, grapes, animalfaces, balls, planets, vehicles, caterpillars.
(42 total in Muse version; 7 included, 35 excluded. Staircase/mountains/cross/heart are borderline-simple but excluded with the "next level" group pending Manoj's word.)

## Scene layers / full-screen board (verbatim constants)
- While open: place dock + flight pill hidden (body.lines-open); board fills viewport edge-to-edge, no padding/chrome: .lines-board{width:min(100%,150dvh);aspect-ratio:3/2;border-radius:0;box-shadow:none}. iPad landscape 1180x820 => board 1180x787.
- Scene bg linear-gradient(180deg,#CDEFF7 0%,#FFF6DC 55%,#D9F0E4 100%); --lines-color per step.
- SVG layers in order: rules (y=18, mid dashed y=50 #F6D9C8 dash 2.2 2.2, y=82; stroke #DCE9F2 w.55) -> art (unused simple) -> guide -> paint -> dots -> trail (child ink) -> demoTrail -> ends -> golden demo dot (r=3.6).
- Guide: soft corridor .lines-guide-soft stroke #E3EDE4 w7.2 round caps/joins UNDER dotted centre .lines-guide-dots stroke #A9C6B8 w2.8 dasharray .1 6.2 round. Connect guide dash .1 6.4 stroke #C9DCD2 w2.6 opacity .65 over same soft corridor.
- Painted progress: .lines-painted stroke var(--lines-color) w5.2 opacity .92, pathLength=100 dasharray 100, dashoffset 100->0 as traced (prefix fill, see below).
- Guide dots: r1.5 fill #B9CFC2, .lit fill var(--lines-color), transition fill .15s. Sampled every ~3.2 board units along path (steps=max(2,round(len/3.2))); connect sampled every ~3 units.
- End dots: connect r6.8 fill step colour stroke #FFF w2; partner pulses scale 1<->1.16 1.5s ease-in-out infinite; start dot has green dashed ring r+3.6 stroke #57B84B w1.7 dash 3.4 2.6 rotating 7s linear infinite + white centre r2.4. Pattern ends: start r5.8 (+ring), end r4.6 partner pulse.
- Child ink: .write-trail stroke step colour w5 opacity .82; lines override w3.8 opacity .9, round caps/joins.
- Demo trail: stroke #F2C14E w2.7 opacity .85. Demo dot fill #FFC93C stroke #FFF w1.2 drop-shadow(0 0 2.5px rgba(242,193,78,.95)).
- Progress pill: absolute top calc(8px+safe-area) centred, translucent rgba(255,253,246,.55) radius 999 padding 6x10, dots 7.5px; done #FFC93C, now scale1.4 white ring var(--lines-color); pointer-events none. (7 dots in simple port.)
- Controls overlay (pointer-events none container, auto buttons 54px, rgba(255,255,255,.92), :active scale .93): prev mid-left, next mid-right (translateY(-50%)), home bottom-left, replay bottom-right, 10px+safe-area insets. <=640px: 46px. Portrait: progress top 64px.
- Done state: board inset shadow 0 0 0 6px #FFC93C, inset 0 0 42px rgba(255,201,60,.65).
- Reduced motion: partner pulse + start ring animation none.

## Golden-dot demo (exact)
- Starts only after prompt voice finishes (lnAfter: sayQueue real end +350ms; fallback 7000ms prompt / 13000ms greeting+prompt). Only if untouched (progress 0, litCount 0, not drawing/finished).
- rAF, constant speed along sampled points: connect 58 units/s; pattern min(105,max(50,total/4.5)) units/s (simple patterns ~50-70). Linear interpolation between samples; demo trail polyline appended per frame (points toFixed(1)).
- At end: dot rests on last point 650ms, then hides + trail clears, idle re-arm 9000ms (re-demo if still untouched/not drawing).
- Child pointerdown cancels demo instantly (demoToken++, dot+trail hidden) — finger takes over.
- Replay button: if finished, re-speak praise; if progress>0, demo again; else prompt+demo. Prev/next pluck(2)/pluck(5), replay pluck(6), home pluck(3) leaves to first place (dock returns).

## Tracing interaction / snap-to-track ink (shared engine, verbatim)
- Pointer events on board, setPointerCapture, touch-action none. Board coords: x=(clientX-rect.left)/rect.width*150, y=...*100.
- Move interpolation: steps=max(1,ceil(dist/2)) sub-steps so fast drags light every dot crossed.
- Snap ink (traceTrailTo): project finger onto nearest guide segment (prefer current stroke if within best+3 units — no jumping to parallel track). Enter radius 6.6, exit radius 9 (hysteresis: closer to start ink than to keep it). Inside: ink polyline runs down track centre in step colour, new point appended only if moved >0.9 units. Outside exit radius: ink lifts (segment ends, no scribble outside), resumes as new segment on re-entry. Ink NEVER renders outside corridor.
- Dot lighting (pattern): radius 6.6 units (narrow corridor; R2=6.6^2). Lit is permanent, progress monotonic.
- Painted prefix fill: per stroke, paint dashoffset = 100-100*min(1,prefix/strokePoints) where prefix = lit run from stroke start allowing gaps <=2 unlit samples before break.
- Connect painting: projection t along origin->target clamped 0..1; paint advances only if t>progress AND perpendicular distance dLine<=10 (wandering off pauses paint, never backwards). Origin = whichever end finger lands nearer first touch (progress 0 only); paint path direction flips accordingly.
- Milestones: floor(prog*4) crossing (prog<0.95): pluck(ms+2) + sparkle 6 at finger point.

## Completion (faithful source values + strict rule)
- Connect: finish when (t>=0.92 AND dLine<=12) OR distance to target <=11.
- Plain patterns (source): prog>=0.92 AND every sixth of the pattern >=75% lit (lnPatternFollowed, 6 chunks) — whole pattern followed, not a middle scribble.
- Strict rule (source picture scenes; Write Letters): prog>=0.96 AND every stroke >=85% lit. NOTE for port: parent instruction specified 96%/85%; source applies it only to strict/picture levels. Implement completion as a per-level flag so simple patterns can run either; default faithful = 92%+chunks for the 3 patterns, strict available. Flag to Manoj if switching simple patterns to 96/85 (harder for a 3-year-old on zigzag/castle).
- Finish: all paint dashoffset 0, all dots lit, done progress dot gold, confetti burst at board centre, pluck(5) then pluck(7) +180ms, praise voice, next step only after praise ends (+350ms; fallback 6500ms, all-done 10500ms + rainConfetti +650ms + lines-alldone, done set resets, wraps to first).

## Audio sequencing / voice keys (names only; recordings private content pack, Manoj cloned voice in Aru Valley)
- One voice channel; new line cuts previous instantly; leaving place stops voice+timers, seq/demoToken retired so stale lines never advance a new screen. No background music. Voice drives screens, never fixed timers (fallbacks only).
- Greeting first entry: lines-hi + prompt. Prompts: lines-prompt-{across,down,slantdown,slantup,zigzag,castle,waves}. Done/praise: lines-done-{same keys} (tracing praise wording, e.g. "Nice tracing!"), lines-alldone. Generic tracing cheers in source: lines-trace-cheer1 "Nice tracing, <child>!", cheer2 "Great tracing, <child>! Well done!", cheer3 "You traced it, <child>! Lovely work!" — in Aru Valley use child-profile name templating, never hardcode a child's name in public code.
- Pluck tones are soft UI notes (milestone/controls/finish), not music.

## Acceptance tests to port
- Demo runs after prompt, cancels on touch; idle 9s re-demo.
- Ink stays on track centre with finger wobbling inside corridor; lifts outside 9 units; no stray points; re-entry new segment.
- Connect from either end; paint pauses off-line >10, never backwards; finish thresholds above.
- Pattern completion thresholds; half-trace never completes; progress monotonic.
- Praise is tracing praise; next step waits for voice end; leaving stops all audio/timers.
