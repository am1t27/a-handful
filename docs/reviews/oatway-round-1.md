# Oatway, review, round 1

Reviewed at http://localhost:4170/oatway/ on 24 December 2026, in headless Chrome on an Apple M2 with Metal. All evidence is in `previews/wip/review-oatway/`.

The site was rebuilt twice while I looked (01:36 and 01:40). The load, phone, fallback, method, dormancy, deep link and reduced motion results are from the last build (`index-BaroqiL4.js`). The random layouts, presets, PNG files, timetable and desktop publish frames are from the first build, and the desktop lamp frames from before the last one. The main finding from those (two different maps) shows again on the last build.

## Score: 83 / 100

| Category | Score | Out of |
|---|---|---|
| Art direction and composition | 17 | 20 |
| Originality and memorability | 14 | 15 |
| Typography and hierarchy | 12 | 15 |
| Motion and interaction | 13 | 15 |
| Asset and 3D quality | 9 | 10 |
| Usability and function | 7 | 10 |
| Responsive execution | 4 | 5 |
| Performance and accessibility | 4 | 5 |
| Finishing details | 3 | 5 |
| **Total** | **83** | **100** |

An honourable mention today. The hero, the publish morph and the dormancy scene are at site of the day level. What holds the total down is what happens after the climax: the map you publish is not the map you take away, nobody tells you where to take it, and two of the later sections (How it decides, Objections) are weaker than the first three.

### Why each point came off

- **Art direction, minus 3.** (1) How it decides is 2,425 px of mostly empty black at 1440x900, with 19em captions floating beside dishes: `scroll-1440-05-y4000.jpg` has almost nothing in its right half above the caption. (2) Service today repeats one picture: Bran and Groat are the same tube twice, with a twig at the same place (x of about 630) on both and again at the right edge: `service-1440.jpg`. (3) On the hero, black label boxes sit close to the black text box, so Damp Lane reads as a chip off the panel at 1280x800: `w1280-dish.jpg`.
- **Originality, minus 1.** Pressing the hero dish does nothing. The best toy on the site is introduced as a picture (`scroll-1440-00-y0.jpg`, 1440x900: 9 stations before and after two presses).
- **Typography, minus 3.** (1) The published map breaks its own grammar: ticks on corner stations stick out at 22.5 degrees on a 45 and 90 degree map (Oyama and Kisarazu in `download-tokyo.png`; Granary, Tannery and Mossgate in `download-16.png`). (2) The small print on the poster is about 12 px at 1440 and about 11 px at 390: `scroll-1440-09-y7200.jpg`, `mob-map.jpg`. (3) Line names and their status are more than 400 px apart with nothing joining them, so the joke has to be looked for: `service-1440.jpg`.
- **Motion, minus 2.** (1) Dishes two and three of the method settle on the same network, so two of the three explanations look identical for much of their loop: `method-a-4s.jpg` against `method-b-0s.jpg`, and `mob-s04.jpg` against `mob-s05.jpg`. (2) When oats change, new growth first shows as straight thorns: `plan-add-1.3s.jpg`, `lamp-plan-hold.jpg`.
- **Assets, minus 1.** At 2x the tubes are convincing but slightly plastic. A second, broken highlight runs along the lower edge near Kiln Street and looks like flaking paint, and the side twigs are recognisably one motif reused: `crop-hero-tubes.jpg`.
- **Usability, minus 3.** The two maps disagree, the published state has no way forward, and an objection made in Plan cannot be withdrawn. Details below.
- **Responsive, minus 1.** On a phone, a swipe that starts on an oat moves the station instead of the page. The navigation has no names at 1100 px and below: `w768-plan.jpg`, `mob-plan.jpg`.
- **Performance and accessibility, minus 1.** Links straight to Objections, Map and Dormancy land in the wrong place at 1440x900 (`deeplink-map.jpg`), and keyboard focus is lost after using the lamp.
- **Finishing, minus 2.** See the smaller defects.

## The seven answers

**1. What looks generic or machine-made?**
Very little, which is rare. Three things: the reused twig motif, most visible in Service where it sits in the same column on every line; the way lines are given colours on the published map (below); and the choices in the Objections list, such as "the junction near Tannery to the junction near Peat Works" (`scroll-1440-08-y6400.jpg`), which read like debug output from an agency that is otherwise beautifully spoken.

**2. What weakens the composition?**
The black. The sign band is strong because it is a band. In How it decides it becomes the room, and the dishes lose the pale gel that makes the yellow work. The middle of the page also runs black, black, yellow, black, so the signs stop feeling like signs.

**3. Which interactions feel unnecessary?**
Objections, in its present form. It repeats the Lamp tool from Plan on a second network the visitor has never seen, just after they have made one of their own. The interaction is excellent (`lamp-hold1-1.4s.jpg`); the subject is wrong. Nothing else should go.

**4. Which details feel unfinished?**
The published state on the dish: no line names, no legend, no link to the poster, and a sign that still says "Press the dish to put down an oat" when pressing does nothing (`publish-clicked.jpg`). Then the corner ticks, the method loops and the deep links.

**5. What would an experienced studio improve?**
It would treat the published map as the product. One layout, used on the dish, the poster and the PNG. Lines that a passenger could ride from end to end. A finish that carries the visitor from the morph straight to the poster with their name on it. Then it would cut the method section to about half its height.

**6. What is the single most memorable element?**
The publish morph. The fans dissolve, the wet tubes straighten and flatten to yellow line, colour runs outward from the depot, and the stops land (`sheet-publish.jpg`). It reverses cleanly and survived eight interruptions at 0.2 to 1.8 seconds. Dormancy is a close second: a drop of water brings one patch back to life and the wet front spreads from there (`dorm-wet0.7.jpg`).

**7. The five highest-impact improvements, in order**

1. **Publish one map, not two.** The dish and the poster solve the layout separately and get different answers for the same plan. For Around Tokyo, Omiya to Tokyo is blue on the dish and green on the poster, and Takasaki is an interchange on one and an ordinary stop on the other (`compare-tokyo-dish-vs-poster.jpg`). The default network does it too: Sedge Road and Fernhouse swap ring and tick (`reduced-published.jpg` against `reduced-map.jpg`). Solve once, then scale that result, its line colours and its stop types to the poster. Only label positions should be free to change.
2. **Give the climax somewhere to go.** After publishing, change the sign text, show the line names on the dish, and put "Take the map" beside "Back to the dish". The download is about 4,950 px below the Publish button at 1440x900, past three other sections. Consider moving Take the map directly after Plan.
3. **Make the colours behave like lines.** Bran splits and loops at unnamed junctions (`preset-tokyo-map.jpg`, `rand3-map.jpg`), so a passenger cannot say where it goes. Kernel is a single leftover link on the dish map for the default, bay, valley, Tokyo, 12-station and 16-station layouts. Build each line as one continuous path between two ends (or one clean loop), let lines share track side by side where they must, avoid a one-link line unless it is a real branch, and draw corner ticks square to one arm of the corner.
4. **Let people object to their own railway.** Load the visitor's network into Objections, or fold the section into Plan. Either way add "Withdraw the lamp" to Plan, where today only Clear or a preset removes an objection, and both throw the stations away. Name links by their two nearest stations.
5. **Rebuild How it decides.** Halve the height, and make the three dishes show three visibly different states at any moment: a sheet, a mesh with a few tubes swelling, and a sparse network with the lost links fading as faint traces. Do not run the loop backwards; growth that un-happens argues against the caption.

## Defects with evidence

### Serious
- **Two maps for one plan.** As above. 1440x900.
- **Swipe trap on touch.** At 390x844 a 200 px upward swipe that began on Lower Quay moved the station from y 449 to y 247 and the page did not scroll. A swipe on bare gel scrolls correctly (235 px). This breaks the house rule on trapped scrolling. Require a short hold before an oat can be dragged by touch, as the lamp already does.
- **Deep links miss.** Opening `#objections`, `#map` or `#dormancy` directly at 1440x900 leaves the section 524, 524 and 682 px below the top, probably because the timetable fills in after the jump. `#map` shows Objections: `deeplink-map.jpg`. Layout shift for `#objections` was 0.33. Reserve the table's height.

### Moderate
- **Publish can be ignored.** Pressing Publish 0.15 or 0.4 s after a preset did nothing, then or later, though the button looked active. At 0.7 s and after, it worked. Queue the request or disable the button until there is a plan.
- **The answer arrives before the search.** The final figures appear about 1.2 s into growth, while the mould has reached two or three oats; the network is not visible until about 6 s: `plan-grow-1200.jpg`, `plan-grow-6500.jpg`. Hold them until it settles.
- **The plan depends on the window.** The same default stations give 31.0 cm at 1280, 34.9 at 1440 and 34.7 at 1920. Narrowing from 1440 to 1000 px turned a 16-link plan into a 14-link one: `resize-6s.jpg`. A visitor who rotates a tablet gets another railway. Plan in fixed proportions and scale.
- **"The dish is empty" over a full dish.** Clear during growth prints the message on top of the mould for around three seconds: `last-clear-growing-400.jpg`, `last-clear-growing-1500.jpg`.
- **Keyboard lamp.** It works, but focus falls back to the page body afterwards, and the link buttons come before the Lamp button, so Tab from Lamp never reaches them. The README says it does.
- **Some layouts are untidy.** With 12 random stations, Osier Bank and Oatway Central are joined by a small ladder of duplicate track: `rand3-dish.jpg`, `rand3-map.jpg`.

### Small
- Pressing an existing oat opens the rename form, and the next press on the gel only closes it, so quick placing loses a station.
- Names are cut at 18 characters without notice: "Porridge Interchan is closed." in `plan-removed-0.5s.jpg`.
- Kernel line is dormant, yet a bright yellow twig grows from it: `service-1440.jpg`. The default poster still shows it as the only line to Fernhouse, and the timetable gives Fernhouse an arrival time.
- Without WebGL the oats stay behind, off the lines, while the network straightens: `nogl-publish-1.2s.jpg`.
- Resizing during the morph leaves one label floating on its own for a moment: `resize-0.5s.jpg`. It recovers.
- On the 16-station PNG, Damp Lane is printed well away from its ring, and the Culvert Park terminus almost touches the title band: `download-16.png`.
- On the 390 px hero, the Mossgate and Undercliff labels are 43 px from their oats, about twice the distance of the others.
- The phone rename form wraps Remove on to a second, narrower row and covers neighbouring names: `touch-rename.jpg`.

## Load time
Fixed during this review. On the first build the hero was bare gel and oats until about 3.7 s at 1x and 5.1 s at 2x (`sheet-load-1440@1x.jpg`, `sheet-load-1440@2x.jpg`), on a heavily loaded machine. On the last build there are two moments, not one:
- **Something grown is visible almost at once.** At 1440x900, 1x and 2x, a flat inked drawing of the same network is on screen in the 0.15 s frame, with its labels in their final places.
- **The wet organism follows.** The drawing cross-fades into the shaded body, which looks finished by about 0.55 s at 1x and 0.6 s at 2x (`sheet-swap.jpg`). At 1920x1080 and 2x, with the machine busier, the 0.5 s frame is still halfway through the fade (`sheet-load-swap.jpg`).
- **After that nothing jumps.** The 1, 2, 4 and 8 s frames hold still apart from the living movement (`sheet-reload.jpg`, `sheet-reload-8s.jpg`).
- **Emulated phone, 390x844 at 3x:** the drawing shows at 0.15 s and the wet body by about 0.55 s (`sheet-swap-390.jpg`). In an earlier run on a busy machine it took about 1.07 s to draw anything, behind one 882 ms long task. Measure a real phone.

The fade is well judged, because both versions share the same shape. No points off for it.

## What held up
- **Frame rate:** 60 fps with a 95th percentile frame of 16.8 ms on the hero, method, growing plan, objections and dormancy at 1440x900, 1x.
- **Console:** clean in every mode and size.
- **Layouts:** no label overlapped another label on the dish or its published map in five random layouts and three presets (measured). By eye, no label crosses a line on the published maps. On the living dish some names do sit on a fan, such as Rushmere in `preset-valley-dish.jpg`. The fifth layout ended with 4 stations, because of the rename behaviour above. An oat dragged on top of another is pushed to a sensible distance: `kbd-ontop.jpg`.
- **Lamp:** the line withdraws within 0.3 s and the new route avoids the light. Four objections in a row all gave sensible networks: `sheet-lamp1.jpg`, `sheet-lamp2.jpg`. Touch hold works too: `touch-lamp-hold.jpg`.
- **Keyboard:** place, move, rename, remove and publish all work, with clear focus rings.
- **Fallbacks:** without WebGL, and with float targets disabled, the inked version is a designed alternative, not an apology: `sheet-nogl.jpg`. Reduced motion keeps every composition.
- **PNG:** opens correctly, 3100 by 2192, sharp, with the right title, date and legend.
- **Overflow:** none at 360, 390, 768, 1280, 1440 or 1920.

## Numbers and claims
- **Network figures are true.** I recomputed track length, ratio to the tree, average detour and survivable cuts from the page's own geometry for the three presets. All twelve match.
- **Study table, 36 food sources, 26 hours, growth range, dormancy and light avoidance** all agree with section 3 of `research/facts.md`.
- **Timetable:** arrivals and next-day wording are correct. But journeys use unrounded distances, so the printed columns do not multiply out: 1.6 cm at 0.1 cm an hour is shown as 15 h 50 min, not 16 h (`timetable-slow.jpg`). Compute from the printed figure or print two decimals. The humour here depends on being exact.
- **"9 of 11 links can now be cut without losing a station"** in Objections drops "one at a time", which Plan includes. As written it is false.
- **"The shortest possible tree"** is the shortest tree that joins stations directly. A tree with junctions, which the mould uses, can be shorter. Say "the shortest tree between stations".
- **"Our planner runs the rule from that paper"** is fair for the network. The README says the spreading search is drawn to look right and is not from the paper; the page presents it under "It goes everywhere" without saying so. One honest sentence would suit this agency.
- **Two efficiencies:** the table gives transport efficiency of 0.85 with no explanation, while Plan reports a different measure. Define the first in a few words.

## House rules
No em dashes, no uppercase or letterspaced labels, no counters, no middle dots, no arrows on buttons. Real text, one h1 and a working skip link. The breach is trapped touch scrolling.
