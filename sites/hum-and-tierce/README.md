# Hum & Tierce, bellfounders

Draw the outline of a bell, cast it, and ring what you drew.

`npm run build -w sites/hum-and-tierce`, then http://localhost:4170/hum-and-tierce/

## How it works
- `src/profile.ts` is the single source of truth: six numbers become an outer and an inner line. The wall is a positive level offset of a monotone curve, so the outline cannot cross itself. The drawing, bronze, boards, mould, sound, downloads and link all read from it.
- `src/view.ts` is one projection shared by the SVG drawing and the WebGL camera (a level, long, shifted lens), so the two halves meet on the axis.
- `src/pose.ts` holds each chapter as a pure function of its scroll progress. Fast, reverse and frozen scrolling land on the same frame.
- `src/bell-dsp.ts` is the sound: modal synthesis as plain arithmetic, the same code in tests, in the page (rendered ahead in a worker) and in the WAV download. A harder pull shortens the clapper's contact, which makes the strike both louder and brighter: four strengths are rendered and mixed, so both rise all the way with the pull. Each blow is its own mixture of two different landings, the partials above the nominal move with the shape of the wall, and moving air makes every held note wander slightly.
- `src/ring.ts` is the visible ringing: real mode shapes (m, n), slowed to a few cycles a second and enlarged many times.
- `src/ringing.ts` generates Plain Bob Minor from its place notation.
- `src/clapper.ts` finds the angle at which the ball really meets the wall of this bell. In a flat bell, where a normal clapper could never reach, it hangs a longer one with a short flight.
- `src/gl/bake.ts` paints the loam and the oak once, at load, as floating point textures; `src/gl/mould.ts` wraps them round the mould and lets the loam build up behind the board.
- A link with `?bell=` opens on the inscription, as something somebody sent. Ringing it, or scrolling, leads into the drawing.
- `src/gl/` is the live scene, `src/flat.ts` the version without WebGL (`?nogl`).
- `blender/parts.py` builds the headstock, clapper and frame, with occlusion baked to vertex colour, into `public/models/parts.glb`.

Test hooks: `?nogl`, `?freeze=<seconds>` (the bell mid-ring), `?bell=<18 letters>&text=<words>`, `window.__ready`.

## Tests
- `node tests/profile.test.mjs`: 10,000 random and extreme outlines, no crossings, positive wall, link round trip. Also checks the model against a real Taylor bell (70.2 cm, 214 kg, 586 Hz): it gives 212 kg and 584 Hz.
- `node tests/strike.test.mjs`: level and brightness never fall as the pull grows; two blows are never the same.
- `node tests/method.test.mjs`: sixty changes, no repeats, one place at most, treble hunts, lead heads 135264 156342 164523 142635.
- `node tests/render-audio.mjs <dir>`: strikes as WAV with measured partials; `tests/listen.py` reads them with earshot.
- `tests/final.sh`: all of the browser checks and the screenshot matrix.
- `tests/clip.mjs`: records the eight second gallery clip.
- `tests/gift.mjs` (the whole message in view, short and full length, no headline first, same weight at both ends), `sent.mjs` (every way out of a sent bell, the sender reloading, no WebGL), `sharps.mjs` (long note names on phones), `contact.mjs` (the blow lands and is held, for every preset), `round3.mjs` (sent bells, tower, the reader's place after a resize), `typing.mjs` (the inscription turning while the field has focus), `first.mjs` and `release.mjs` (slow frames and delay on a first strike, and on a strike right after a handle is let go), `hitch.mjs` (slow frames on a first scroll).
- `tests/lip.mjs`, `shapes.mjs`, `use.mjs`, `tour.mjs`, `act.mjs`, `touch.mjs`, `extremes.mjs` (labels and headline at all 64 corners of the handle ranges), `round2.mjs`, `levels.mjs`, `gpu.mjs`: scripts for `tools/shot.mjs` (every control, every chapter, motion, real touch events, output levels, frame cost).

## What is sourced and what is ours
- Metal, temperatures, moulding, tuning, partial ratios and the scaling law: `research/facts.md`, section 4.
- Still lines and still rings of each partial, and the pitch of a bell of known size (70.2 cm, fundamental 585.9 Hz): Perrin, Charnley and dePont, Normal modes of the modern English church bell, 1983, tables 1 and 2, https://www.hibberts.co.uk/wp-content/uploads/2022/01/perrin_charnley_depont_1982.pdf
- The upper partial ratios of a real bell: https://en.wikipedia.org/wiki/Strike_tone
- Sound bow of one thirteenth of the diameter: https://keltektrust.org.uk/sob11.html
- Bell metal density, 8,590 kg per cubic metre: https://roofobservations.com/weights-of-metals-and-alloys/ (published values run from about 8,250 to 8,900)
- Two rows of rounds, hand then back, so that the first change is at handstroke: Frank King, Ringing Elementary Minor Methods on Handbells, https://www.cl.cam.ac.uk/~fhk1/Bells/hbellbook.pdf ("the second round is the conventional backstroke round before the first change")
- Cooling for days, and longer for the biggest: https://englandarchive.org/makers/the-craft-of-bell-founding and https://www.russianbells.com/founding/bellmaking.html
- Bronze dulls, browns, then greens over decades: https://www.beyondeveryart.com/why-bronze-turns-green-patina/ (runs starting at the shoulder are our drawing of it)
- Plain Bob Minor, x16x16x16,12: https://rsw.me.uk/blueline/methods/view/Plain_Bob_Minor
- Ours, not measured: how waist, shoulder, height and flare detune the partials, decay times and levels, and the exact curve of each mode between its measured still points. The page says the sound is an approximation.

## Third-party assets
| What | Source | Licence |
|---|---|---|
| Grenze Gotisch (variable) | https://fontsource.org/fonts/grenze-gotisch | SIL OFL 1.1 |
| Grenze | https://fontsource.org/fonts/grenze | SIL OFL 1.1 |
| three.js | https://threejs.org | MIT |

No recorded sound, photographs, textures or downloaded models. All models are built by `blender/parts.py`, all surfaces and sounds are computed.
