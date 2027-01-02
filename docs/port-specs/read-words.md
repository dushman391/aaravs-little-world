# Read Words (phonics slider) — porting spec (Muse reference, quality bar)
Source: CSS ~839-948, HTML ~2380-2415, JS ~8878-9500. Guided blending only: no quiz, no wrong answer, no losing.

## Words (30, in order, verbatim; toy = picture kind, tint = colour words)
COOKIE(cookie) RED(swred,#D93A22) BLUE(swblue,#2E6FB0) GREEN(swgreen,#2F9E44) PINK(swpink,#E0508C) YELLOW(swyellow,#E8930C) APPLE(apple) MILK(milk) CAKE(bscake) EGG(eggs) CAT DOG BUS(bsbus) CAR SUN BAT PIG HEN(chicken) FOX BEE COW JAM CUP HAT BED FISH BIRD MOON STAR BALL. After BALL: Good Job splash, loop to COOKIE.

## Phoneme mapping (verbatim; default snd-<letter>, overrides below; ~ = soft carry at vol 0.35, null = click only)
COOKIE: k, oo, oo~, k, ee, ee~   BLUE: b, l, oo, oo~   GREEN: g, r, ee, ee~, n
YELLOW: y, e, l, null, ow, ow~  APPLE: a, p, p~, l, null  CAKE: k, ay, k, null
FOX: f, o, x   BEE: b, ee, ee~   COW: k, ow, ow~   FISH: f, i, sh, null
BIRD: b, er, null, d   MOON: m, oo, oo~, n   STAR: s, t, ar, null   BALL: b, a, l, null
All other words: one true phoneme per letter (snd-a..snd-z as needed).
Phoneme rules (non-negotiable):
- True crisp phonemes, no schwa tails: A = short-a as in apple (not "ah"), no "kuh/tuh".
- Single L is one crisp "l", never "ell"/doubled: BLUE b-l-oo; YELLOW LL and APPLE LE sound l once, second letter clicks only; MILK l single.
- Letter teams blend as one sound while slider moves letter to letter: OO/EE/OW/PP second letter carries same sound softly (~, vol 0.35); BLUE UE and COOKIE IE likewise (oo~/ee~); CAKE A="ay", silent final E clicks into celebration; FISH SH one sound, H click; BIRD IR="er", STAR AR="ar".
- Whole word said once only (speaker + completion), never repeated back-to-back.

## Scene layers (verbatim constants)
- Scene bg: radial dots rgba(242,139,168,.20) 7px + rgba(94,177,214,.20) 6px on 92px grid offset 46, over linear-gradient(180deg,#FFF8EA,#FFF3DC 55%,#EAF6E3); flex column.
- Progress: 30 dots 7px gap4 padding 13px 76px 2px 17px; done #FFC93C; now scale1.4 ring #E4573D.
- Stage centre column; wordwrap width min(780px,100vw-108px). Top row gap26: picture min(150px,24vw,24vh) drop-shadow(0 7px 0 rgba(55,66,60,.12)), happy friendBounce .65s ease 2; speaker button 84px circle white shadow 0 5px 0 rgba(55,66,60,.16), icon 46px #E4573D, :active scale.92.
- Letters: flex, each flex1 centre, Fredoka/rounded 700, size min(27vw,32vh,205px); long (>3) min(18.5vw,29vh,175px); xlong (>=6) min(15.5vw,26vh,150px); line-height 1.02. Colour #C7CCD1 grey until read, then var(--rd-tint,#2B2B2B) — NO intermediate/approaching colour, NO colour transition (colour change and voice same frame).
- Letter pop: rdPop .5s ease scale1->1.22@35%->1 + text-shadow 0 0 30px rgba(246,185,59,.9).
- Slider height128 touch-action none margin-top1vh. Track h16 radius999 #E7DFCE inset shadow; fill gradient(90deg,#F6B93B,#E07856) width=prog%.
- Dots under letters at (i+0.5)/n: 22px white border4 #C9BFA4; on: #FFC93C border #E8930C scale1.25; now (settled): scale1.5 + ring 0 0 0 9px rgba(255,201,60,.35); pulse rdDotPulse .45s ease-out ring 0->26px fade. Transitions .2s.
- Handle 96px circle #E4573D shadow 0 7px 0 #B23A24, 0 12px 22px rgba(55,66,60,.22), pointer-events none, hand/arrow icon 52px. Settled: scale1.08 + ring 0 0 0 12px rgba(255,201,60,.45). Clickpulse rdHandleClick .32s ease-out scale1.16->1.08. Done: bg #57B84B shadow #3E8A34, hand swaps to arrow. Wiggle invite: rdWiggle 1.8s ease-in-out infinite ring 0->18px fade (box-shadow only, handle itself still).
- Controls prev/next 56.1px circles bottom corners padding 0 17px 13px.
- Good Job splash: absolute inset0 z20, same dot bg, picture min(240px,42vw,38vh) friendBounce .7s ease 3, text "Good Job!" min(16vw,15vh,120px) shadow 0 7px 0 rgba(246,185,59,.55). Tap splash = restart COOKIE.
- Short landscape (max-height560): progress absolute top6 centred, pic min(110px,22vh), speaker 64, slider h104, handle 80, controls absolute bottom8.
- Reduced motion: wiggle/clickpulse/dot pulse/pic bounce/letter pop none.

## Magnetic dwell (exact math)
- raw = finger travel 0..1 (relative drag: startRaw + dx/sliderWidth, clamped; grab anywhere on track, miss-handle still slides; coalesced pointer events processed in order).
- prog = rdMagnet(raw,n) = raw - (0.8/(2*pi*n))*sin(2*pi*(n*raw-0.5)). Passes exactly through every dot (i+0.5)/n and both ends, monotonic; near dot handle creeps ~1/5 finger speed (dwell/rest), between dots catches up <2x.
- Settled state: |raw-(j+0.5)/n| < 0.24/n.
- Letter reached when prog >= dotPos-0.015: in that ONE frame letter darkens (+tint), pops, dot pulses, handle clickpulse, detent click + phoneme start. Never silent colour change before voice.
- Drag back: letter un-sounds only when prog < dotPos-0.06 (hysteresis); pending scheduled slice for that letter cancelled before it speaks.

## Release-mid-word resume (exact)
- Pointerup mid-word: finishes nothing, undoes nothing. Handle + darkened letters stay exactly there, wiggle invite returns, idle prompt re-armed 15000ms (read-prompt). Next touch picks up from same raw (relative drag). Leaving place and returning mid-word (raw>0.02): same word half-read restored (keep flag), no restart, no prompt replay. Left mid-celebration: next word fresh. Completion only at raw>=0.97 during drag — never auto-complete on release.

## Audio: one voice channel, hard-cut, every letter heard (exact)
- Voice pack decoded once into AudioBuffer (sample-accurate starts, no seek latency); fallback shared single-channel player if decode fails. Segments: pre-roll 12ms phoneme / 6ms line inside preceding silence, tail +90ms into following silence fading only there; envelope attack 4ms, release last 35ms. Audible onset within ~15ms of highlight.
- rdPhoneme: startAt=max(now+6ms, nextPhonemeAt). Previous voice hard-cut: gain ramp to 0.0001 in 6ms BEFORE startAt, source stop startAt+20ms — true silence between, no ducked tails, no overlap ever, no stale queue.
- Fast sweep: every letter crossed sounds in turn, minimum slice 52ms before next cuts it (34ms if lag>180ms, tightening so sound never trails finger); whole word teleported done sounding ~1/3s. Silent team letter (null): click in its turn (clickAt clamped <=now+300ms), cuts nothing, team sound plays on, nextPhonemeAt=clickAt+30ms. Soft carry (~): same phoneme vol 0.35.
- Detent click at exact phoneme start: triangle osc 1560->1120Hz/30ms, gain peak 0.05@4ms ->0@45ms, stop 60ms + noise burst 18ms @2600Hz vol0.03; haptic attempt navigator.vibrate(12) + iOS switch trick (iPad has no motor — tick+pulse carry it; state honestly).
- Whole lines (rdSpeak): stop all letter voices first (8ms fade, line starts +12ms into silence), segments back-to-back gap 160ms, onDone at real end. rdAfter: next screen +180ms after real end, fallback timers (word prompt 12000, complete 11000, goodjob 9000), seq+guard stamps.
- Speaker tap: click + whole word once (read-say-<word>), ignored while locked/celebrating.
- Completion: raw=1 paint, handle done/arrow, pic happy bounce, confetti+sparkle12 (COOKIE also rainConfetti +500ms); success pluck(5) and spoken word land same instant, then read-welldone; if fast-sweep slices still pending, wait min(420ms, remaining) so no letter skipped and word never talks over letter. Next word arrives speaking its name; after BALL Good Job (rain, pluck5, pluck7+200ms, read-goodjob, fallback 9000) then COOKIE + read-prompt.
- Enter first time: COOKIE + read-hi. Idle 15s: read-prompt once per arm. Leaving/muting: all buffer voices stopped (8ms fade), timers/anim cancelled. No background music.

## Voice keys (names only; private content pack)
read-hi, read-prompt, read-welldone, read-goodjob, read-say-<30 words lowercase>, snd-<phoneme> set: a ar ay b c d e ee er f g h i j k l m n o oo ow p r s sh t u w x y (plus ~ handled as soft replay, not separate clips). Aru Valley: Manoj cloned voice; audio tests must verify each phoneme segment audible at offset (issue #26).

## Acceptance tests
- Magnet curve through dots, dwell speed, settled ring.
- Same-frame dark+pop+click+sound; no approaching colour.
- Fast sweep 30ms/letter: all phonemes heard sliced, zero overlap (analyse scheduled gains), no stale queue; drag-back cancels pending.
- Release mid-word resume incl. leave/return; raw>=0.97 only completion.
- Team/silent/single-L mappings per table; whole word once; completion sequencing.
