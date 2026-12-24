# Oatway, review, round 3

Reviewed at http://localhost:4170/oatway/ on 24 December 2026, build of 04:39:06 (`index-BQ1I5o8b.js`), in headless Chrome on an Apple M2 with Metal, sound muted. Evidence and scripts are in `previews/wip/review-oatway-3/`. Phone results are emulated touch, not a real phone.

I set my scores before opening round 2: 18, 14, 13, 13, 9, 7, 4, 4 and 3, in the order of the table, 85 in all. I then checked every point against something still visible in this build. Two came back. Motion went from 13 to 14 after I watched the middle dish in How it decides thicken properly, and Finishing from 3 to 4 because I could not find a second fault to justify it.

## Score: 87 / 100

| Category | Score | Out of | Why points came off |
|---|---|---|---|
| Art direction and composition | 18 | 20 | The big fans are sliced flat by the black bar under the dish, two of three in Objections (`b-obj0.jpg`, 1440x900). Take the map is still a flat grey page, emptier when the plan is wide (`u-zigzag-map.jpg`, 1440x900) |
| Originality and memorability | 14 | 15 | The "As grown" picture on the poster is a redraw, not the mould they watched grow (`sheet-same.jpg`, 1440x900) |
| Typography and hierarchy | 13 | 15 | Text printed over a tube in Service (`s690-service.jpg`, 1470x690). Station ticks that point away from the name (`crop-tick.jpg`, 1440x900) |
| Motion and interaction | 14 | 15 | The withdraw marks are unexplained on touch (`k-1.jpg`, 390x844) |
| Asset and 3D quality | 9 | 10 | Tubes cut by the lamp end in hard thorns (`b-lamp0.jpg`, 1440x900) |
| Usability and function | 7 | 10 | Two for the poster and ending stuck on an old network (`race-g450-dry.jpg`, 1440x900). One for the routes in tight clusters (`v-cluster.jpg`, 1440x900) |
| Responsive execution | 4 | 5 | A sideways phone shows only a strip of the dish (`r-dish-land.jpg`, 844x390). Crowded 360 opening (`h-360-hero.jpg`) |
| Performance and accessibility | 4 | 5 | Below 60 fps at 1440x900 at 2x (`f.log`, `f2.log`) |
| Finishing details | 4 | 5 | Map labels that cover a branch or touch a stop (`crop-kernel.jpg`, `v-clusterpub.jpg`, 1440x900) |
| **Total** | **87** | **100** | |

When it works, this is site of the day material. The opening is superb, and the visitor's own railway now runs through the whole story: you object to it, see the new map drawn, watch it dry out and bring it back. It is not at 90 because of one intermittent fault that breaks the last act, and one text collision on short laptop screens. By this table the two are worth three points, but the fixes would need checking before anyone claims them.

## Fix before showing anyone

**1. Adding oats can leave the poster and the ending stuck on an old network.** (1440x900 at 2x)

- **What a visitor sees:** the big map is right, but the "As grown" picture on the poster shows a different railway: either our default bay or an early stage of theirs. The downloaded PNG has it too. In Dormancy, the ending, most of their stations are loose oats that nothing connects to: 9 of 12 in one run, 7 of 12 in another.
- **Evidence:** `race-g450-dry.jpg`, `race-g900-dry.jpg`, `race-g900-map.jpg`, `u-zigzag.png`. For comparison, a good run: `race-g200-map.jpg`, `race-g200-dry.jpg`.
- **How often:** it is a matter of timing. It happened in 4 of the 7 runs where I put down 12 oats, at gaps of 0.2, 0.45 and 0.9 seconds. It did not happen in 11 runs of 6 or 7 oats, or in one of 13. Where I logged the moment, it struck at the fourth, sixth and seventh oats, so a short plan can be hit too. Every oat added is another chance.
- **Cause:** a finished map for the previous plan arrives just after a new oat goes down. `place()` in `src/ui/dish.ts` looks up a stop that map does not have, and throws "Cannot read properties of undefined (reading '0')". In `src/ui/stage.ts`, `hear` then never reaches `freed()`, so the queue that feeds the poster picture and the last scene stays blocked. From the code, only a reload clears it.
- **Fix:** ignore a map reply whose stop count differs from the current stations, and call `freed()` even when a reply fails. `race.mjs` with `g1.mjs` and `g2.mjs` reproduces it, not every time.

**2. In Service today, "Please check your platform." is printed on top of the Groat line's yellow tube.** (1470x690, and 1536x730)

- **Evidence:** `s690-service.jpg`, `m-1536x730-service.jpg`. It is clear of the tube at 1440x900, and only just clear at 1280x720 and 1366x768 (`sheet-m.jpg`).
- **Cause:** the text grows with the window's width and the row with its height, so a wide, short window makes them meet.
- **Fix:** a taller minimum row, or place the tube below the measured text.

## Can live with

- **Some station ticks point away from their name.** Damp Lane's tick goes left while its name sits on the right. Map lovers will spot it. 1440x900, dish and PNG: `a-pub2.jpg`, `crop-tick.jpg`.
- **"As grown" is a redraw, not the picture they grew.** The tubes match, but the big fans move to other stations. 1440x900: `sheet-same.jpg` (dish, Objections, poster).
- **Labels can sit on the map itself.** "Kernel line" covers part of its own branch, and "Nether Green" touches its stop, both in awkward layouts. 1440x900: `crop-kernel.jpg`, `v-clusterpub.jpg`.
- **Tight clusters still get odd routes.** Near neighbours stay unconnected and journeys average 3.32 times the straight line. It was 6.21 for a similar layout in round 2. 1440x900: `v-cluster.jpg`.
- **The withdraw marks are unexplained on touch.** They look like no-entry signs, sit away from the lit patch, and the word "Withdraw" only shows on hover or keyboard focus. "Withdraw all objections" does work. 390x844: `k-1.jpg`.
- **Turning a phone sideways leaves the dish mostly off screen.** Nothing breaks, but you have to scroll back up to it. 844x390: `r-dish-land.jpg`, `r-pub-land.jpg`.
- **The opening is crowded on very small phones.** Seven names share a strip about 165 px high. 360x640: `h-360-hero.jpg`.
- **Tubes cut by the lamp end in hard thorns** for a moment, the one point where the mould looks like a model. 1440x900: `b-lamp0.jpg`.
- **Fans are cut off flat at the bottom of the dish.** 1440x900: `b-obj0.jpg`.

**Frame rate, measured:** 1440x900 at 2x, two runs: opening 46 and 49, searching 46 and 51, settled 56 and 55, publishing 53 and 57, drying 60 and 60. The load average was about 5 in the second run. Round 2 measured 60 at 1470x690 at 2x, which is fewer pixels. Screenshots can't show whether this is noticeable.

## Round 2 items, checked

### The five improvements

| Round 2 | Now |
|---|---|
| Opening breaks after rotation | **Fixed.** 1024x768 to 768x1024 and back, 390x844 to 844x390 and back, and a window from 1440 to 820 and back. No errors: `sheet-h.jpg` |
| Lamp and published map lose their state | **Fixed.** See the serious and moderate items below |
| An objection has no visible result | **Fixed.** "Publish the new map" redraws it on the spot, then "See it on the poster": `sheet-b1.jpg` |
| The ending dries out somebody else's network | **Partly.** It is now the visitor's own, with their names, and the water brings it back: `sheet-b2.jpg`. The stuck queue breaks it in some runs |
| The poster is not a keepsake | **Partly.** The sheet now takes the proportions of the plan, with "As grown" beside "As published": `a-poster.png`, `sheet-png.jpg`. The same fault can put the wrong picture there |

### Serious and moderate

| Round 2 | Now |
|---|---|
| A lamp held by touch cancels itself | **Fixed in emulation.** Holds of 0.7, 1.8 and 2.5 s in Objections, and 1.8 s in Plan, all stayed: `k.log`. Still not tried on a real phone |
| Page height changes under the finger | **Fixed.** Plan stayed at 1,022 px through the holds in Objections, and at 1,023 px through the one in Plan |
| Lamp controls survive publishing | **Fixed:** `w-lamppub.jpg` |
| "Change the stations" does not let you | **Fixed.** It opens the dish ready to edit: `w-edit.jpg` |
| Moving and renaming are secret | **Fixed.** The help line says both |
| Tight clusters planned badly | **Partly,** see above |

### Small

| Round 2 | Now |
|---|---|
| Around Tokyo invites an oat when full | **Fixed.** "The dish is full: drag an oat, or remove one." |
| Objections calls our network yours | **Fixed** |
| Differences do not match the printed figures | **Fixed** in the two I could check: 29.0 to 28.9 is "0.1 cm shorter", 41.8 to 40.8 is "1.0 cm shorter" |
| "1 links" | **Fixed.** "There is one link, and it matters." |
| Publish drops to a second row with a lamp placed, 1470x690 | **Fixed:** `w-lamptool.jpg` |
| "Published" over "The planner is looking for the oats" | **Fixed.** It waits for the plan first |
| "Add a drop of water" is silent when damp | **Fixed.** The button answers "It is damp enough" |
| Phone name form covers neighbouring labels | **Mostly fixed.** It now sits along the bottom of the dish and hid one label of six: `q-rename.jpg` |
| Undercliff misplaced on the 390 hero | **Fixed:** `t-hero.jpg` |
| Opening at `#plan` is slow to report ready | **Fixed.** About 0.2 s, twice, and it lands on the section |
| Damp Lane's label sits on the opening's text panel at 1024x768 | **Fixed.** It is clear of the panel, beside its tube: `h-tab-0-1024.jpg` |

### Points taken off in round 2

| Round 2 | Now |
|---|---|
| Blank bands on the poster for wide plans | **Fixed** |
| Method dishes cut by the page edges, captions out of line | **Fixed:** `sheet-method.jpg` |
| "It thickens what it uses" barely thickens | **Fixed.** Clear by 6 seconds: `sheet-method.jpg` |
| Plan figures all one weight | **Fixed.** The numbers are bold |
| Help text and names do not grow at 1920 | **Fixed:** `v1920-plan.jpg` |
| New growth starts as straight spikes | **Partly.** Cut ends are still pointed under the lamp: `b-lamp0.jpg` |
| Undercliff cut by the edge at 360x640 | **Fixed,** though the strip is crowded |

New faults: round 2 did not report the Service overlap, and has no frame of it at 1470x690. I can't say which change caused the stuck queue, but it only shows because the ending and the poster now follow the visitor's plan.

## What held up

- The full desktop story at 1440x900 at 2x with seven stations, two halves in separate runs, and the touch story at 390x844 with six: no errors, no sideways overflow.
- Every section at 1470x690 except Service: `sheet-s1.jpg`, `sheet-s2.jpg`.
- `?nogl` is a complete designed version, map included: `sheet-n.jpg`, `n-publate.jpg`.
- The study figures, growth rates, dormancy and light avoidance agree with `research/facts.md`. The build has no em dashes, uppercase labels or middle dots.
- The most memorable moment is still publishing: wet tubes straighten into a transit map you believe.
