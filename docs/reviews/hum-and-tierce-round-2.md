# Hum & Tierce, round 2

**Total: 85 out of 100.** The signature interaction is now honest from end to end: pull softly and it whispers, pull hard and it shouts, drag out and back and you get your bell back. The bronze, the method ringing and the sound are at site of the day level. What holds it under 90 is a handful of moments where the picture breaks at the instant you are looking at it (the clapper through the wall, the second loam board from nowhere, words left as ghosts), one weak material, a phone hero cut in two by its own centre line, and an ending that does not yet make the most of your words.

**Build scored:** `index-BN-JrB0g.js` with `index-pmtfdf3W.css`, `dist/index.html` stamped 24 December 2026, 03:42:02. The site was rebuilt at least five times while I worked (`nUDaaZ4v`, `CgowR2JN`, `mOzypHoV`, `DIMsFnYZ`, `XK73EXPY`, then this one). Every defect listed at the end was seen or repeated on the scored build; a few of the pictures cited are from the builds just before it (the `walk/` frames, `open/`, `svg` sheets apart from the gong ones, and the desktop hero stills). The scores were written to this file before I opened the round 1 review. Later checks changed some findings, none of them enough to move a score.

Headless Chrome, muted, on an Apple M2. All evidence is in `previews/wip/review-hum-and-tierce-2/`; file names below are relative to it.

## Score

| Criterion | Out of | Score | Why points came off |
|---|---|---|---|
| Art direction and composition | 20 | 17 | Phone hero split through its words. Near-empty screens before and after the tower. A hole in the pour column |
| Originality and memorability | 15 | 14 | Nothing else looks or works like this. The last screen is quieter than the first |
| Typography and hierarchy | 15 | 13 | Superb faces, now readable at every size. The centre line runs through the phone headline and lede. A button touches the big figure at 1470x690 |
| Motion and interaction | 15 | 13 | Pull, drag and ringing are excellent. The clapper pierces the bell, one hard pop, text that rests half faded |
| Asset and 3D quality | 10 | 8 | Bronze, patina and timber fittings are first class. The loam and the grain on the boards are not |
| Usability and function | 10 | 8 | Every control I tried works, by pointer, touch and keyboard. Resizing or rotating moves you to another chapter, and a shared bell does not say it was shared |
| Responsive execution | 5 | 4 | Good at every size on the house list. A phone held sideways gets a broken hero |
| Performance and accessibility | 5 | 4 | 60 fps nearly everywhere. The first strike drops frames, and hard strikes from the keyboard are a secret |
| Finishing details | 5 | 4 | See the defects |
| **Total** | **100** | **85** | |

## What would lift it towards 90

In order. Each can be done today.

1. **Stop the clapper going through the bell.** On a full pull at 1440x900 the ball shows outside the bronze at the moment of impact: 179 ms after release it is a dark lump on the waist, and in the next frame it is gone (`crop-clapper-wall.jpg`, middle; `sheet-clapper-final.jpg`). At 1470x690 only a sliver shows (`sheet-wall-w1470.jpg`). It lasts a frame, but it is the frame everyone is watching. The cause is in `clapper.ts`: `c.max` uses the inner radius at the lip, but by then the ball has swung up to where the bell is narrower. Solve for the first angle at which the ball touches `innerAt()` at the ball's own raised height, less its radius. Then hold the contact for two or three frames before the rebound, so that the eye sees a blow land. Check it with Dinner gong and Steeple.
2. **Let words arrive and leave on a clock, not on the scroll position.** Stopping every 190 px down the page at 1470x690, I found a chapter heading resting between 4 and 58 per cent opacity at 11 of 66 stops, and it stays that way for as long as you wait (`08-fade.mjs`, repeated on the scored build: ten samples over four seconds, no change). The worst: "Five notes in one bell" at 0.3 with ghost labels across the bronze (`walk/d1-18.jpg`), on the phone with copy lying across the bell (`r1/ph-8018.jpg`), and "Strike it again" ghosted at 0.42 (`walk/m2-15.jpg`). Use the scroll position only to choose shown or hidden, then run a 250 ms transition. Do not show the tuning copy or its labels until the bell has finished turning.
3. **Give the loam the care the bronze got.** It is the one surface that looks computer-made: small rectangular worm marks lined up in rows and columns, straw drawn as straight dashes, and a board whose grain is smeared into melted stripes (`final/x2-loam.jpg`). It also enters badly. At about 2,390 px the second board and the slab appear whole, from nothing, while the core is still sinking, and for the first 100 px or so the slab's face breaks into blocky black and white specks (`final/pop-2390.jpg`, `sheet-final-pop.jpg`). Raise the board from below as the core goes down, start the sweep from the board's edge, and hide the slab until it has real thickness. For the material: random orientation, a few trowel sweeps that follow the board's path, fewer and softer pits, a damp sheen that dries.
4. **Recompose the phone hero around the cut.** The centre line runs through "bell." and "it.", through two of the three lines of the lede and through "Prime" (`sheet-final-phone.jpg`; the same at 360 wide, and through the headline at 768, `hero-phones.jpg`). On desktop the cut is the idea; here it is a scratch across the text. Either start the split below the copy, so the words sit on one plain field and the bell is cut beneath them, or keep the copy to the paper side. In the same pass, let the bell bleed off the right edge as it does on desktop, and move the note block down: one drag of Height to its lowest puts the "Lip" line over the word "flat" (`final/phone-flat.jpg`).
5. **Make the ending about the visitor's words.** Three parts. (a) Legibility: "Vivos" shines and "voco" sinks into a dark reflection (`final/crop-inscription.jpg`). Brighten the raised faces, or turn the bell so the words sit in the light. (b) Long lines: the bell does drift slowly along a long inscription, and it is lovely (`sheet-drift-blur.jpg`), but only once the field loses focus. While the cursor is in it, the end of the line faces you for as long as you sit there: no movement in 28 seconds (`sheet-drift.jpg`). Start the drift about a second after the last keystroke, beginning from the first word. (c) The shared link: "Rung for Ada, 1843" opens on the ordinary hero with nothing to say that somebody sent it. On this tall bell the inscription is out of the picture as well (`link-open.jpg`); on the True bell it is cropped at the top edge. Open a shared bell on its inscription, with one line such as "Someone cast this for you. Ring it.", then settle into the drawing. This is the one moment in the site that could be moving, and it is the cheapest big gain here.

## Small polish

- **Tower.** Number the bells 1 to 6 on their headstocks and light the digit as each one sounds. At present nothing links a digit to a bell, and with reduced motion, where the bells stay still, nothing shows which is ringing.
- **Tower.** The blue line pokes out ahead of its own dot (`final/x2-tower-ringing.jpg`). At 1470x690 the paper cuts the tenor's lip when it swings down. At 1440x900 the "Sound on" plate covers the tenor's mouth and the name plate comes close to the treble.
- **Tower.** A course takes about two minutes and ends without a word. Add one line ("Sixty rows, and home") and let people download the finished blue line.
- **Weather, 1470x690.** "Strike it again" touches the top of "0 years" (`final/weather-1470.jpg`). Fine at 1280x720, 1366x768 and larger.
- **Pour column.** An empty slot between the two paragraphs waits for the third (`walk/d1-10.jpg`). Put the late paragraph last.
- **First strike, and ringing straight after drawing.** The first press on a fresh page drops frames: 53, 76 and 229 ms in three tries. Letting go of a handle and striking within about 60 ms costs 100 to 140 ms each time; from 200 ms on there is no gap (`19-first.mjs`, `35-draw-ring.mjs`). My frame-rate runs showed 1,500, 550 and 233 ms on the first strike, but those used a scripted click, which skips the warm-up a real pointer gives. Prepare the sound on the first pointer move, and start rendering the new shape while the handle is still held.
- **Resize.** Shrinking the window in Tuning lands you in Pour, and then in Weather (`final/resize-820.jpg`, `final/resize-1024.jpg`). Remember the chapter and the position within it, and restore both.
- **Phone held sideways (844x390).** The drawing collapses to a few pixels, all six handles pile up and the note sits on the headline (`final/landscape.jpg`). A simpler layout, or the no-handles view with presets and Strike, would do.
- **Keyboard.** It works in every chapter: section link, Enter, Tab to the control. I bowed a line, started and stood the ringing, wrote an inscription and downloaded the sound without a pointer (`37-keys2.mjs`). One gap: Space gives one strength. Shift and Space strikes hard, but I only learned that from the code. Say so, or let the arrow keys on the clapper set the pull.
- **Empty beats.** About 200 px before the tower and again after it the screen is bare wall with a slice of bell at the edge (`r1/ho-10750.jpg`, `r1/ho-12500.jpg`). Overlap the handovers.
- **Inscription.** Letters the typeface lacks (Hindi, Chinese, emoji) vanish without a word (`insc-odd.jpg`). One line of help text would do.
- **Placeholder.** "Leave it plain" is about 3.1:1. Use the full ink colour at a lighter weight.
- **Copy.** "None of it can go back on" stumbles. "None of it can be put back" is clean. The Lip handle scales the whole bell, so say that; the closing note about the square of the width otherwise seems not to hold when you try it (double the lip and the pitch halves).
- **First paint.** The page shows for a moment in a fallback serif, with stray label text in the top left corner (`open/00.jpg`, about 0.2 s, first build). Preload the headline font and hide the labels until they are placed.

## Leave alone

- **The sound.** Every measurement I can make is good. Leave it until a person has listened to it on real speakers; tuning it further by numbers risks more than it gains.
- **The opening.** Line, metal, hatching, dimensions, one small swing of the clapper: all in about two seconds, then still (`sheet-open-1.jpg`).
- **The hero at desktop sizes, the bronze and the patina** (`hero-1440@2.jpg`, `final/x2-weather.jpg`).
- **The five marks that bend into their own mode shapes,** and the drawn wall that flexes against a dotted rest line (`crop-hatch.jpg`).
- **The bowed partials and their sand** (`sheet-bow.jpg`).
- **The method and its rhythm.**
- **The downloaded drawing** (`sheet-svg.jpg`, `sheet-svg2.jpg`). It is good enough to frame.
- **The no-WebGL and reduced-motion versions** (`sheet-nogl.jpg`, `sheet-reduced.jpg`).

## The seven answers

1. **What looks generic or machine-made?** Only the loam and the board grain. The blurred vertical smear on the green wall shows a little at ratio 2.
2. **What weakens the composition?** The centre line through the phone copy, the bare beats around the tower, the hole in the pour column, and pale plates on the phone that slice the falling stream of metal in two (`sheet-walk-m1.jpg`).
3. **Which interactions feel unnecessary?** None. The nearest is sliding along a bowed line to press harder, which is explained but not shown.
4. **Which details feel unfinished?** The clapper at impact, the arrival of the second board, text caught half way, the shared link, landscape phones.
5. **What would an experienced studio improve?** They would spend the last days on contact and on endings: the frame where iron meets bronze, the frame where the course comes home, the frame where a friend opens your bell.
6. **The single most memorable element?** Pulling the clapper out of the drawing and seeing it cross the cut, turn into iron and ring the bell you drew.
7. **The five highest-impact improvements?** The numbered list above.

## Sound

Judged from five downloaded WAVs and from the live output captured before the speakers. Nobody has listened to it.

| Bell | Hum T60 | Other named partials T60 | Upper partials against the note (superquint, octave nominal) | earshot: real or synthesised |
|---|---|---|---|---|
| True bell | 23 s | 4 to 9 s | 3.01, 4.17 | 0.45, uncertain |
| Dinner gong | 12 s | 3 to 5 s | 3.05, 4.50 | 0.44, uncertain |
| Steeple | 17 s | 4 to 8 s | 3.00, 4.08 | 0.70, uncertain |
| Cow bell | 8 s | 3 to 4 s | 3.03, 4.36 | not measured on this build |

- **Loudness follows the pull.** On freshly loaded pages at 1440x900: 3 px -27.8 dBFS, 14 px -25.6, 27 px -23.7, 45 px -20.9, 70 px -19.8, 90 px -16.0, 120 px -15.4, 150 px -11.5, 200 px -8.1, 260 px -6.5, 330 px -5.7. On one page without reloading, with the clapper at rest each time, the blow strength read from the page also rises in order (0.05, 0.07, 0.11, 0.18 for 14, 27, 45 and 90 px). If you grab the clapper while it is still swinging, the order of the numbers can look wrong (a 27 px pull gave 0.11 and a 45 px pull 0.05), because what counts is how far the clapper stands from the middle, not how far the pointer moved. That matches what you see, so I do not count it as a fault. Every pull I made landed a blow, with holds of 0, 150 and 300 ms (`34-samepage.mjs`, `36-rest-keys.mjs`).
- **So does brightness.** The spectral centre of the first 50 ms goes from 837 Hz (soft) to about 945 (middle) to about 1,220 (full).
- **Two strikes differ slightly.** Two downloads of the same bell are different files, and two full pulls are close but not equal. Repeating a middle pull on a bell that is still sounding changed the peak by 2 to 3 dB.
- **Shapes differ above the nominal too,** which they did not before, and small bells die sooner.
- **The attack is believable.** The peak comes 3 to 29 ms after the first sound, with a low knock near 120 to 140 Hz under it, and there are 12.5 ms of silence before it, so no click.
- **It reads as a bell.** earshot matches "a large church bell struck once" strongly on the true bell (z +4.5), Dinner gong (+3.6) and Steeple (+4.3). The true bell's weakest stretch is the quiet tail from 4 s, where little more than the hum is left. That is also what a real bell does.
- **No clipping.** 25 strikes in about two seconds peaked at 0.61 of full scale, the ringing at 0.56. Mute is silent: a strike made after nine seconds of quiet measured exactly zero.
- **Would a bell person accept it?** I think so. Partials land within about 2 Hz of the figures on the page, the doublets beat slowly, and the row order I decoded from the captured audio is correct Plain Bob Minor.

## The tower

I generated the course myself (x16x16x16x16x16x12, five leads). The rows shown match, there are 60 different rows and it comes back to rounds. Decoded from the captured sound: two rows of rounds, then 214365, 241635, 426153 and so on (13 rows on an earlier build, the first five repeated on the scored one), with an open handstroke lead before every odd row, so the first change now falls at handstroke. The gaps are 0.29 s, and 0.58 s at the handstroke lead, repeated on the scored build. I watched a whole course with the page clock running five times faster (`sheet-course.jpg`).

## Round 1 defects

| # | Round 1 defect | Now | Evidence |
|---|---|---|---|
| 1 | Small pulls ring louder than big ones | Fixed, also without reloading | Figures above |
| 2 | Height and Waist do not come back | Fixed, all six handles | `26-r1a.mjs` |
| 3 | Outline crosses the h1 | Fixed: the bell steps aside | `sheet-drag-1440.jpg`, `sheet-ext.jpg` |
| 4 | Collisions at 1024x768 | Fixed | `r1/hero-1024.jpg` |
| 5 | Copy over bronze with Dinner gong and Cow bell | Fixed in all five chapters checked | `sheet-r1b.jpg` |
| 6 | Strickle board through the finished bell | Fixed | `r1/ho-7850.jpg` to `r1/ho-8150.jpg` |
| 7 | Clapper loose above the crown | Fixed | `r1/ho-10650.jpg`, `r1/ho-10750.jpg` |
| 8 | "White, and setting" over an empty mould | Fixed: "Ready to pour", "Pouring", "Full", then the colours | `29-r1c.mjs` |
| 9 | Tuning labels untrue for odd shapes | Fixed: "about six keys below the note" | `r1/gong-tuning.jpg` |
| 10 | First change at backstroke | Fixed | `final/tower.wav` |
| 11 | Tiny method digits | Fixed: large diagram, clear digits | `final/x2-tower-ringing.jpg` |
| 12 | Loam drawing and model disagree | Fixed once the sweep is under way, but the drawing still fades in while the slab pops in | `final/pop-2390.jpg` |
| 13 | Right arrow moves handles left | Fixed. Side effect: Right now lowers the slider value on Shoulder, Waist and Lip, which a screen reader user may find odd | `16-keys.mjs` |
| 14 | Labels on the profile at extreme shapes | Mostly fixed. My test looks for text on text, diamonds on diamonds and handles off screen, not for labels on the line. On desktop 10 of 64 shapes show something: nine put the Shoulder handle off screen, one puts the lip over the reading | `sheet-ext.jpg` |
| 15 | Vertical swipes trapped on the phone | Fixed where I tried it: Waist, Flare, Lip, the clapper and a tuning line. Height still takes the swipe, which is fair, as it moves up and down | `22-touch.mjs`, `29-r1c.mjs` |
| 16 | Phone: diamonds overlap, "Lip" covers "sharp" | Partly. Diamonds no longer overlap, but "flat" and "sharp" are still half covered on low bells | `final/phone-flat.jpg`, `sheet-ext390.jpg` |
| 17 | Phone: mould covers the temperature | Fixed | `sheet-walk-m1.jpg` |
| 18 | Phone: tuning copy crosses the bell | Still there, for a shorter stretch | `r1/ph-8018.jpg` |
| 19 | SVG lettering runs past the gong | Fixed | `sheet-svg2.jpg` |
| 20 | SVG accents fall out of the blackletter | Fixed | `sheet-svg2.jpg` |
| 21 | Long inscription shows only its end | Mostly fixed: more words face you while typing, and the bell drifts along the line after Enter or a click elsewhere | `sheet-drift.jpg`, `sheet-drift-blur.jpg` |
| 22 | Low contrast in placeholder and pour copy | Pour copy fixed, about 5.7:1. Placeholder better, about 3.1:1 from its computed colour, still under 4.5:1 | `insc-empty.jpg`, `x2-6300.jpg` |
| 23 | Strike button jumps on load | Fixed. A font flash remains | `open/00.jpg` |
| 24 | Hatching stays put while the wall rings | Fixed | `crop-hatch.jpg` |

**Also raised in round 1.** Still opening: fixed. Sand that looked like tape: fixed. Blank diagram for six seconds: improved; it still starts empty for about four seconds, during the lead-in rounds. Mud that reads as concrete: still there. Identical strikes and shared upper partials: fixed.

**New since round 1.** The clapper through the wall was not reported last time; I cannot say whether it is new or was missed. The words already crossed the cut on the phone in round 1's own picture, but that review did not list it; the explanation of cents, a good addition, now crosses it further.

## Defects on the scored build

| # | Where | What | Evidence |
|---|---|---|---|
| 1 | Hero, 1440x900 | Clapper ball outside the bronze at impact on a full pull | `final/full/0179.jpg`, `crop-clapper-wall.jpg` |
| 2 | All chapters, every size | Text rests half faded | `walk/d1-18.jpg`, `walk/m2-15.jpg`, `21-re-walk.mjs` |
| 3 | Loam, 1440x900, about 2,390 px | Second board and slab pop in, with a speckled face | `final/pop-2390.jpg` |
| 4 | Loam, all sizes | Weak material | `final/x2-loam.jpg` |
| 5 | Hero, 360, 390 and 768 wide | Centre line through the headline and "Prime", and on the two phones through the lede | `hero-phones.jpg` |
| 6 | Hero, 390x844 | "flat" or "sharp" half hidden on low bells | `final/phone-flat.jpg` |
| 7 | Hero, 844x390 | Layout collapses | `final/landscape.jpg` |
| 8 | Weather, 1470x690 | Button touches the years | `final/weather-1470.jpg` |
| 9 | Commission | Second word of a short line hard to read; a long line does not move while the field has focus | `final/crop-inscription.jpg`, `sheet-drift.jpg` |
| 10 | Shared link | No sign that anyone sent it; on tall bells the inscription is out of view too | `link-open.jpg` |
| 11 | Tower | Line ahead of its dot, tenor cut by the paper, no bell numbers | `final/x2-tower-ringing.jpg` |
| 12 | Any resize | Chapter lost | `final/resize-820.jpg` |
| 13 | First strike, and a strike within 60 ms of letting go of a handle | 53 to 229 ms and 100 to 140 ms without a frame | `19-first.mjs`, `35-draw-ring.mjs` |

## Speed

60 fps, p95 17 ms, at rest, dragging, in every chapter, during the ringing and scrolling the whole page, at 1440x900 ratio 1, 1470x690 ratio 2 and 390x844 ratio 3. The only long frames were on the first strike. The metal is drawn at 1.5 times CSS pixels on a ratio 2 screen and still looks crisp. Consoles were clean in every run that logged them.

## Facts and house rules

- **Correct against section 4:** 78 to 22, 20 to 26 parts of tin, more tin rings longer, about 1,100 °C, loam with straw and horse manure, two boards, vertical lathe, metal removed only from inside, days to weeks of cooling, the scaling law and the notice that it is an approximation. The claims round 1 objected to are gone, and "This one opens early, so that you can see it" is a graceful repair.
- **Unsourced, not wrong:** the change-ringing rules, the patina sequence and metal filling from the lip up still have no entry in `research/facts.md`. Add sources there; the page can stay as it is.
- **House rules:** no em dash in the built page, styles or source, no uppercase or widely spaced labels, no counters, no middle dots. One h1, a skip link, visible focus on the handles, a visible mute and a back link.

**Not tested.** Real phones, Safari and Firefox. No person has heard the sound.
