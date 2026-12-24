# Averse, round 1

**Total: 71 out of 100.** The idea is a site of the year idea. The build currently paints its own name wrong.

Reviewed 24 December 2026 at http://localhost:4170/averse/. The site was rebuilt several times during the review. The clipped lettering, the canopy swap and the held Enter key were tested again on the last build I saw (01:19:33), and all three faults are still there (`z-1440-hero.jpg`, `z-1440-stops.jpg`). Captures are headless Chrome on an Apple M2. All evidence is in `previews/wip/review-averse/`, and file names below are relative to that folder.

## Score

| Criterion | Out of | Score | Why points came off |
|---|---|---|---|
| Art direction and composition | 20 | 16 | The crowd and the product compete for the same space, the copy sits in one repeated dark slab, and puddles and colour reflections read as film and spray paint |
| Originality and memorability | 15 | 14 | Close to full marks. One point off because a visitor cannot tell their own umbrella from the crowd |
| Typography and hierarchy | 15 | 8 | The wordmark reads AVFRSF, the last line reads "stons.", and no heading is protected from the crowd |
| Motion and interaction | 15 | 11 | The scrub is excellent in both directions. Canopies cut through each other, a quick swap picks the wrong umbrella, and holding Enter makes the mend flicker |
| Asset and 3D quality | 10 | 8 | Lovely canopies, dog and bicycle. The frame casts no shadow, the crook is faceted and people are egg-shaped |
| Usability and function | 10 | 6 | Unlabelled navigation, the mending result is often off screen, stale and covered status text |
| Responsive execution | 5 | 3 | The phone making section draws the frame over its own text, and short laptop windows bury the wordmark |
| Performance and accessibility | 5 | 3 | Steady 60 fps, but a blank first screen on a slow connection, weak caption contrast and a scroll trap |
| Finishing details | 5 | 2 | See the defect list |
| **Total** | **100** | **71** | |

If the first two improvements below were done and nothing else, I would expect to score this around 79. With all five it is a real contender for a site of the day.

## What works, and should not be touched

- **The premise.** Within a second you know where you are, and it does not look like any template. The umbrella following the pointer needs no explanation (`a-1440-load-1000.jpg`).
- **The tip-over.** It scrubs cleanly forwards and backwards. At six exact scroll positions, arriving from above and from below gave the same pose each time (`sheet-tipover-pairs.jpg`). A violent scroll up and down never exposed a bare edge of road.
- **The ending.** Rain thins, the road dries, umbrellas fold and people get hair, hats and shadows. Walking back brings the rain back (`sheet-ending.jpg`).
- **The ticket.** Transparent cut corners and a punched hole, whangee drawn with nodes, initials on the collar, accents handled. The download worked by mouse and by Enter (`dl/averse-claim-ticket-562.png`).
- **The engineering floor.** 60 fps with a p95 frame of 16.7 to 16.8 ms at five scroll stops, a clean console in every run, and no horizontal overflow at seven sizes from 360 to 2560 wide.
- **The no-WebGL version.** It is properly designed, and it spells the name correctly (`nogl-1440-s0.jpg`).

## 1. What looks generic or machine-made?

- **One dark torn slab for everything.** Lead, facts, picker intro, mending, form, closing and footer all sit in the same charcoal rectangle with the same ragged edge. In a world this specific it is the one part that looks like a component. A street offers better carriers: a manhole ring, a kerb stone, a doormat, wet newspaper, a chalked board.
- **Puddles that read as grey film.** Wet areas are a flat, desaturated wash with evenly scattered embossed rings. There is almost no sky in them, so the road looks fogged more than wet (`b-1440-sec-05200.jpg`, `d-1440-mk-f-5800.jpg`).
- **Reflections that read as paint.** The soft colour patches sit beside the canopies as airbrushed smudges. The red one looks like a bloodstain (`b-1440-sec-09300.jpg`, top left).
- **Copy that keeps landing the same punchline.** "You know this one." "Drizzle, the patient kind." "good for another winter." "Keep the ticket. It will rain again." Each is good alone. Together they have one rhythm, and the last one is used twice, on the ticket and at the end.
- **People.** The torsos are smooth eggs with sausage arms, and the child's face is flat dots on a ball (`crop-crop1.jpg`). They sit on photographic stone and look like they came from a different kit.

## 2. What weakens the composition?

- **The wordmark is cut off.** At 1440x900 the letters are drawn 699 px tall into a 558 px box, so the bottom fifth is missing. Both Es lose their bottom arm and read as F, the A becomes a triangle and the S has no lower curve (`h-1440-cf-hero.jpg`, clearest with an empty street in `f-1440-he-0.jpg`). At 1920x1080 more is lost (`c-1920-hero.jpg`), and at 2560x1300 the A loses its crossbar entirely (`c-2560-hero.jpg`).
- **Headings lose to the crowd.** After about fifteen seconds on "Bring the bones." six canopies cover it and neither line can be read (`d-1440-head-bones-5.jpg`). The hero goes the same way (`d-1440-head-arrival-4.jpg`). The opening is choreographed so every letter can be read, but only for the first moments.
- **"Underneath," is covered by the product itself.** The large red umbrella parks on the end of the word for as long as you stay at the reading position: six frames over about 16 seconds all read "Undernea" (`sheet-making-16s.jpg`). Scroll on and it moves over "machine" (`d-1440-mk-f-3650.jpg`).
- **The hero product has no stage.** Thin grey ribs lie on grey stone while a saturated crowd umbrella passes behind them (`b-1440-sec-04700.jpg`), and a red canopy sits under the brown crook in the handle close-up (`b-1440-sec-06700.jpg`). The eye goes to the passer-by.
- **The last screen is empty.** After the best idea on the site, the final view is mostly bare cobbles and two slabs (`d-1440-end-rest.jpg`). On the phone the street can be completely deserted, with your own figure gone (`e-390-ph-end.jpg`).

## 3. Which interactions feel unnecessary?

- **Spinning your umbrella dry.** It looks good for a second, but it changes nothing: no shelter, no splash on a neighbour, no dry patch that lasts (`sheet-spin.jpg`). Give it a consequence or stop asking for it in the hero.
- **"Let the wind have it again".** Undoing the repair weakens the one act of care on the page. Leave the umbrella mended and let the visitor move on.
- **Labels that repeat the card beside them.** "Runner" next to a card titled "The runner" adds nothing, and on the phone the label covers the text.

## 4. Which details feel unfinished?

- "stops." has lost the descender of its p and reads "stons." (`crop-stops.jpg`, `h-1440-cf-stops.jpg`). It is the last painted word on the site.
- Canopies slice through the hero umbrella as it closes (`crop-clip.jpg`).
- The bare frame casts no shadow, so it floats like a sticker (`d-1440-mk-f-5800.jpg`).
- The end of the crook is a faceted point, and its outline shows straight segments at close-up size (`crop-wood.jpg`).
- The model contradicts the copy twice. The ribs are described as U-shaped channels but drawn as round tubes (`crop-crop1.jpg`). Shaft and handle are described as "a single stick", but a brass collar joins a thin shaft to a thicker handle (`crop-wood.jpg`).
- The kerb navigation is seven identical dashes. Names appear only on hover, focus or a tap on the marker.

## 5. What would an experienced studio improve?

They would direct the crowd. At the moment it is a simulation that happens to pass over the type, and the reading moments need a choreographer: a gap opens in front of each headline, one canopy crosses it, and the street fills again once you have moved on. They would clear the road for the product shot, light it, and give it a shadow. They would make your umbrella unmistakably yours. And they would end on a held image, not a thinning one: the street dry, everyone looking up, your own umbrella closed in your hand.

## 6. What is the single most memorable element?

The moment the rain stops, the umbrellas fold and you see the people for the first time. The site spends 13,000 px teaching you that people are coloured circles, then takes it back.

## 7. The five highest-impact improvements, in order

1. **Paint the words correctly.** In `src/paint.ts`, `--k` for the h1 comes back from `getPropertyValue` as an unresolved `calc()` string, so `parseFloat` gives NaN and the code falls back to 2. The CSS scale is really 1.60 at 1440x900, 1.42 at 1920x1080 and 3.50 at 390x844. Read the applied value instead, for example `new DOMMatrix(cs.transform).d`. I tested this by setting the resolved number on the h1, and the whole word appears (`g-1440-k-corrected.jpg`, my simulation, not the site). The same line leaves the phone wordmark 173 px tall where 303 px was designed. Separately, extend the canvas below the last line by about a third of the drawn letter height so the p in "stops." keeps its tail. Then cap the h1 height by the space above the copy slab, because at 1366x650 the slab covers the word even once it is drawn correctly (`g-1366-short-650.jpg`).
2. **Give every heading right of way.** `crowd.avoid` is filled from `W.busy`, which lists cards and the picker but no headings. Add each painted line. While a heading is in the middle of the window allow one canopy across it at a time, never two on the same word, and send the rest along the gaps between lines. Start the hero umbrella below "it is a machine." so the sentence can be read before the umbrella tips. In reduced motion, place the frozen crowd off the letters, since nobody will ever step aside there (`red-1440-s0.jpg`, `red-1440-s2000px.jpg`).
3. **Rebuild the making section and the umbrella grip for phones.** The frame is held a third of the way down the window while the cards scroll straight through it, so the ribs, stick and label lie on the sentences they explain (`e-390-ph-mk-30.jpg`, `e-390-ph-mk-46.jpg`, `e-390-ph-mk-64.jpg`). Reserve the top 55 per cent for the frame, hold the card in the lower part, change cards between poses and drop the floating labels. Also let a vertical swipe that starts on your canopy scroll the page: at present it moves 0 px, against 385 px for the same kind of swipe beside it, and the canopy sits exactly where a thumb rests. The spec asks for dragging by the canopy, so keep that for sideways and deliberate drags and give vertical swipes back to the page.
4. **Stage the product shot.** Keep the crowd out of a clear circle around the hero umbrella until it has fully closed, which also ends the canopies cutting through it. Add a soft frame shadow and a darker, quieter patch of road. For the rib and handle stops, model a true open channel, one continuous tapering stick and a rounded crook tip, at close-up resolution. If the collar stays, change "a single stick".
5. **Design the first five seconds for a cold visit.** At about 10 Mbit/s the page is a flat slate field with loose text and no brand name for at least 4.7 seconds (`cold-700.jpg`, `cold-3000.jpg`, `cold-4500.jpg`). The heading is transparent until WebGL draws. Reuse what the no-WebGL version already has: show the white DOM wordmark, the slabs and a small compressed cobble tile at once, then fade the shader in underneath. The hero road is mainly the two `fan` textures (2.3 MB of the 3.8 MB total), so draw once those arrive and load the rest behind it.

## Defects

Severity: A breaks the message or a function, B is clearly visible, C is polish.

| | Defect | Where | Evidence |
|---|---|---|---|
| A | Wordmark clipped at the baseline, reads AVFRSF | 1280x800, 1440x900, 1920x1080, 2560x1300 | `c-1280-hero.jpg`, `h-1440-cf-hero.jpg`, `c-1920-hero.jpg`, `c-2560-hero.jpg` |
| A | "stops." painted without its descender | 1440x900 | `crop-stops.jpg` |
| A | Headings unreadable for seconds at a time under the crowd | 1440x900 | `sheet-bones-16s.jpg`, `sheet-arrival-16s.jpg` |
| A | Frame, stick and label drawn over the fact text | 390x844 | `sheet-phone-1.jpg`, `sheet-phone-2.jpg` |
| A | Swiping up from your own canopy does not scroll. Breaks the house rule on trapping touch | 390x844 | Scripted touch: 0 px against 385 px |
| A | Changing your mind during a swap is ignored. Pick Giboulée, then Grain 0.2 s later: you carry Giboulée, while the screen reader message says "You are now carrying Grain" | 1440x900 | `h-1440-swapback.jpg`. `pick` in `street.ts` ignores the umbrella you started from until the swap ends |
| A | Holding Enter on the button that says "Press and hold" turned the umbrella inside out and back 21 times in 0.7 s of simulated key repeat | 1440x900 | `f-1440-mv-heldenter.jpg`. Ignore repeated keydown events |
| B | Tabbing to the mending button puts the umbrella above the window, so a keyboard user mends something they cannot see | 1440x900 | `h-1440-cf-mendfocus.jpg`, `h-1440-cf-mendenter.jpg` |
| B | With a mouse, button and umbrella are only comfortably in view together for about 250 px of scroll | 1440x900 | `f-1440-mv-9880.jpg` works, `f-1440-mv-10200.jpg` does not |
| B | Blank first screen on a slow connection | 1440x900 | `cold-3000.jpg` |
| B | After resizing to a small landscape window, the crook covers the "One piece of wood" text and the copy slab covers the wordmark. Resizing itself recovers cleanly | 900x700 | `d-1440-rs-900-mk.jpg`, `d-1440-rs-900.jpg` |
| B | Copy slab overlaps the wordmark in short windows | 1440x760, 1366x650 | `g-1440-short-760.jpg`, `g-1366-short-650.jpg` |
| B | Crowd canopies cut through the closing hero umbrella | 1440x900 | `crop-clip.jpg` |
| B | The crowd also covers fact cards, although cards are on its avoid list | 1440x900 | `d-1440-mk-f-4900.jpg`, `d-1440-mk-f-5100.jpg` (the teal canopy) |
| B | Your umbrella has the same design as several in the crowd, so you lose yourself | 1440x900 | `d-1440-sp-6-still8s.jpg`: yours and three identical ones |
| B | Captions under the canopies: about 3.8:1 on average and about 2.4:1 on pale stone, estimated from pixels | 1440x900 | `crop-captions-ticket.jpg`, "So fine you notice only once you are soaked." |
| B | The ticket confirmation can be covered by your own umbrella | 1440x900 | `d-1440-tk-2-done.jpg` |
| C | The confirmation goes stale: "Ticket 562 is in your downloads." stays while the ticket shows 292 | 1440x900 | `d-1440-tk-3.jpg` |
| C | "With a keyboard, Enter does it in one go." is shown on phones | 390x844 | `e-390-ph-mendbtn.jpg` |
| C | The screen reader text uses untranslated colour names: "canard", "encre with printed drops" | All | Live region text |
| C | Footer links are 24 px tall on the phone and the marker button is 40 px | 390x844 | Measured |
| C | Ten tab stops come before the first action, and the only skip link jumps past three sections | 1440x900 | `d-1440-kb-1.jpg` |
| C | "It stops" in the navigation lands on a mostly empty road with the heading half below the fold | 1440x900 | `f-1440-nav-stops.jpg` |

## Facts and house rules

- **Craft facts agree with `research/facts.md`:** Samuel Fox, 1852, the Paragon, the U section, channelled ribs that flex, the runner and catch spring, shaft and handle as one piece, chestnut, malacca and whangee, eight ribs.
- **Not in the fact file:** the meanings of averse, giboulée, ondée, grain, déluge, crachin and bruine. They match the ordinary French senses as I know them, but the rule says facts come from that file, so add a dictionary source.
- **Writing and label rules:** no em dash in the page, the source or the README. No eyebrows, counters, middle dots or arrow glyphs. Position is shown by the kerb marker, as asked.
- **Accessibility rules:** focus is clearly visible, the hold has a one-press key equivalent, and sound is off with a visible toggle. The touch trap and the points above are the exceptions.

## Limits of this review

- I could not listen to the sound. I only checked that the button changes state.
- Frame rate is from one fast machine with no real phone. Test a mid-range Android before trusting it.
- Pointer positions affect some shots. In the `d-1440-head-*` and `d-1440-mk-*` sets the pointer was parked on the kerb, so the moutarde umbrella at the right edge is the visitor's own and was not counted against the crowd.
- Numbers in the `d-1440-mk-*` file names are targets, and the real scroll position can differ a little. The `z-1440-pair-*` files are exact.
- The grey band at the top of `d-1440-mk-fast-*.jpg` is a capture artefact: the fixed navigation shifts with it, and a video of the same scroll does not show it.
