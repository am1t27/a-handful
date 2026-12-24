# Oatway, review, round 2

Reviewed at http://localhost:4170/oatway/ on 24 December 2026, in headless Chrome on an Apple M2 with Metal, sound muted. The evidence is in `previews/wip/review-oatway-2/`. The site was rebuilt at 03:00, a few minutes in. The first load, the first scroll at 1440x900 and the first few runs in the dish (placing, dragging, and possibly the first lamp and publish frames) are from the build before; everything else is from `index-DaiIeSPY.js`. I wrote my scores before opening round 1 (`own-scores.txt`, 86.5). They came down to 85 afterwards, when a late test showed that rotating a tablet or phone breaks the opening.

## Score: 85 / 100

| Category | Score | Out of |
|---|---|---|
| Art direction and composition | 18 | 20 |
| Originality and memorability | 14 | 15 |
| Typography and hierarchy | 13 | 15 |
| Motion and interaction | 14 | 15 |
| Asset and 3D quality | 9 | 10 |
| Usability and function | 7 | 10 |
| Responsive execution | 3 | 5 |
| Performance and accessibility | 4 | 5 |
| Finishing details | 3 | 5 |
| **Total** | **85** | **100** |

A strong honourable mention, close to a site of the day. The opening, the growth and the publish morph are already at that level. Two things hold it back. Some of it breaks on touch devices: rotating wrecks the opening, and in touch emulation (not confirmed on a real phone) the lamp undoes itself. And the last third of the story is not joined up: an objection has no visible result, and the ending belongs to somebody else's network.

### Why each point came off

- **Art direction, minus 2.** (1) The poster is laid out for a square-ish plan, but the desktop dish is wide. My own eight stations filled 89% of the width of the white field but only about two fifths of its height, and the rest is blank: `story4-1470@2.png`. (2) In How it decides the three dishes nearly touch each other while the outer two are cut by the page edges, and the captions line up with neither: `views-1920-6method.jpg`.
- **Originality, minus 1.** The thing you take away is a good metro map that any map generator could have made. Nothing on it shows that an organism drew it, apart from one line of small print.
- **Typography, minus 2.** (1) The result of a plan is one long line of four figures in 18 px text, all at the same weight, so the good news has to be dug out: `story1-1470@2-d-22s.jpg`. (2) At 1920x1080 the headings grow and the help text, station names and figures do not: `views-1920-2plan.jpg`.
- **Motion, minus 1.** "It thickens what it uses" barely thickens. In the first three seconds the second dish grows a few small bulges, then it stays there: `sheet-thick.jpg` (0.1, 1.4, 3.2 and 9 s), `sheet-method.jpg`. Anyone who arrives while reading the heading misses it.
- **Assets, minus 1.** While re-planning, new growth still starts as straight spikes: `crop-thorn.jpg`. At rest the organism is excellent at 2x: `crop-2x.jpg`.
- **Usability, minus 3.** The touch lamp (in emulation), the lamp controls left on the published map, and moving and renaming that nobody is told about. Details below.
- **Responsive, minus 2.** Rotating a tablet or phone, or narrowing a desktop window far enough, breaks the hero and it stays broken: `sheet-rotate.jpg`. At 360x640 the Undercliff label is cut by the screen edge (`views-360@2-0hero.jpg`), and a lamp on a phone changes the page height by 52 px during the hold.
- **Performance and accessibility, minus 1.** Frame rate is excellent. The rotation fault also throws two different uncaught errors.
- **Finishing, minus 2.** The smaller defects below, several of them sentences that are not true at that moment. This agency's humour depends on being exact.

## The seven answers

**1. What looks generic or machine-made?**
Almost nothing. Only the poster, once it is away from the site: white sheet, coloured lines, legend. And "1 links".

**2. What weakens the composition?**
The empty bands above and below the map on the poster when a plan is wide, and the Take the map section around it, which is the one flat grey moment on the page. At 1470x690 the section is 819 px tall, so the legend and date are below the fold when you arrive: `story4-1470@2-take.jpg`.

**3. Which interactions feel unnecessary?**
The lamp now exists twice on the same network, as a tool in Plan and as the whole of Objections. Both work with a mouse. If one has to go, drop it from Plan: that also removes the leftover controls on the published map and the wrapped Publish button.

**4. Which details feel unfinished?**
What happens after an objection, the way back from the map to the dish, and the poster on wide plans.

**5. What would an experienced studio improve?**
It would make the visitor's own railway the subject to the end: object to it, see the map change, watch it dry out, bring it back. All the parts exist. They are not joined.

**6. What is the single most memorable element?**
The publish morph. Fans dissolve, wet tubes straighten and flatten, colour runs out from the depot, stops land: `sheet-pub.jpg`. The growth itself is a close second: `sheet-grow.jpg`.

**7. The five highest-impact improvements, in order**

1. **Repair the opening after a rotation.** The hero has one set of stations for wide screens and another for narrow ones. When the size crosses between them, the oats change, the new network fails with an error, and the old mould stays, drawn across the headline. When the set changes, rebuild the stations, labels, fans and network together. Test 1024x768 to 768x1024 and 390x844 to 844x390, both ways.
2. **Make the lamp and the published map hold their state.** In touch emulation, lifting the finger clicks the "Withdraw" button that has just appeared under it, and the objection is cancelled. Accept a click on that button only if the press began on it. Reserve the space for "Withdraw the lamps" so nothing moves during a hold. After publishing, hide the lamp list and "Shine it here", and make "Change the stations" open the dish ready to edit.
3. **Show what an objection did.** Objections ends with a sentence. The map and timetable that changed are two and one sections higher up, and nothing in the section links to them. After the verdict, offer "Publish the new map" and run the morph there, or at least "See the new map". This turns a repeat of the lamp into the second act.
4. **Dry out the visitor's own network.** The last scene uses a fixed, unnamed network even when you have planned one: after I planned three stations it still showed a larger, nameless one (`end-1470-dorm.jpg`). Use their stations and names, and let the drop of water bring back their railway. This is the ending the site has earned.
5. **Make the poster a keepsake.** The map already fills the width, so making it bigger will not help. Give the sheet the proportions of the plan, or open up the vertical spacing in the layout. Then print the living network small beside the legend, "as grown", next to the map, "as published". That one inset puts the whole idea on the image people will share.

## What would really lift it, and what is polish

**Towards 90:** the five above. Items 1 and 2 stop it losing points; items 3, 4 and 5 raise the ceiling. If there is time for one more: let the second method dish thicken much further, more slowly, and start only when it is properly in view, since it is the actual scientific idea.

**Small polish:** everything under Moderate and Small below that is not in the five. The most useful is one line of help: an oat can be dragged to move it and pressed to rename it.

**Leave alone:** the look of the hero (only its resizing needs work), the organism's material, the growth timing, the publish morph and its length, Service today, the timetable, the look of the drying scene (only its network should change), the type and colour, the no-WebGL and reduced motion versions. More work there would only risk them.

## Defects with evidence

### Serious
- **Rotating breaks the opening.** Going from 1024x768 to 768x1024, the mould runs across the headline, the oats lie apart from the network and the labels belong to neither. It was the same 6.5 seconds later, and only recovered when rotated back: `sheet-rotate.jpg`, first two frames. 768x1024 to 1024x768 and 390x844 to 844x390 also break. So does narrowing a window from 1440 to 820 px (`resize-1440-hero820.jpg`); 1440 to 900 and to 1000 were fine. The console shows "Cannot read properties of undefined (reading '0')" in one direction and "(reading 'x')" in the other. Reproduce with `rotate.mjs`.
- **A lamp held by touch cancels itself, in emulation.** New since round 1, caused by the Withdraw marks. At 390x844 in Chrome's touch emulation, holds of 0.7, 1.8 and 2.5 seconds in Objections all placed the lamp and lost it on release; the event log shows the click going to `lamp-mark` (`touchlamp.mjs`). The same happens in Plan (one mark while held, none after). After release the text still says "Objection received. The planner is withdrawing" for more than two seconds, then returns to "No objections received". The emulation never sent the long-press event a real phone would, and that event may suppress the click, so check this on a phone first. The list and button do work.

### Moderate
- **The page changes height under the finger.** The same hold makes the Plan section above grow from 1,022 to 1,074 px. Chrome hides this by moving the scroll position; a browser without scroll anchoring would shift the dish by 52 px in the middle of the hold.
- **Lamp controls survive publishing.** Publish with the Lamp tool chosen, and the line list and "Shine it here" stay under the finished map: `story4-1470@2-pub.jpg`. Pressing the button drops the published map and returns to the dish: `s-shine.jpg`.
- **"Change the stations" does not let you.** It scrolls to the published map, where you must press "Back to the dish" as well: `story4-1470@2-back.jpg`.
- **Moving and renaming are secret.** The help line only mentions pressing the dish. Dragging works well, and so does the name form, but a visitor finds them by accident: `sheet-story2.jpg`.
- **Tight clusters are planned badly.** With 14 stations, eight of them crowded together, neighbours are left unconnected and journeys average 6.21 times the straight line: `sheet-limit.jpg`. An extreme case, and the map still reads well.

### Small
- Around Tokyo says "Press the dish to add an oat of your own", but it already holds the maximum of 16, so pressing gives "The dish holds 16 stations": `limit-1440-full.jpg`.
- Objections says "This is the network you planned" to visitors who have planned nothing. The Map section words this correctly.
- The difference in Objections does not match the printed figures: 21.8 to 22.1 cm is called "0.2 cm longer", 30.8 to 31.4 "0.5 cm longer". Subtract the rounded numbers, as the timetable now does.
- "6.1 cm of track, 1 links": `resize-1440-objtwo.jpg`.
- With a lamp placed, "Publish the map" drops to a second row at 1470x690: `s-end.jpg`.
- Publishing during growth leaves "The planner is looking for the oats" under the heading "Published": `views-768-8pub.jpg`.
- "Add a drop of water" does nothing when the dish is already wet, and does not say so.
- On a phone the name form covers two or three neighbouring labels: `s-r1c.jpg`.
- On the 390 px hero, Undercliff is printed on the track beside Granary's oat, far from its own: `mob-390@2-00hero.jpg`.
- Opened at `#plan`, the page looks right, but `window.__ready` was still false after 30 s once and 7 s once, and true by 9 s a third time. It matters only to tests, or to anything else that waits for it.

## Round 1 defects, checked

| Round 1 | Now |
|---|---|
| Two maps for one plan | Fixed. Same lines, colours and stop types on dish and poster for all three presets, my own plans and a 14-station stress test |
| Climax with nowhere to go | Fixed. "Published", line names, "Take the map", and the map section comes straight after Plan |
| Colours that do not behave like lines | Fixed. Continuous lines, shared track side by side, square ticks, in five random layouts (`sheet-rand.jpg`) |
| Objections used a strange network | Fixed. It is your plan, and lamps can be withdrawn. The withdraw marks caused the touch defect above |
| How it decides too long, black, repetitive | Mostly fixed. Pale, about half the height, three different states. The middle dish barely shows its idea |
| Damp Lane label reads as a chip off the text panel at 1280x800 | Fixed there (`s-1280.jpg`). At 1024x768 and 1000x760 the label sits just above the panel and its track runs behind it |
| Labels far from their oats on the 390 hero | Still there for Undercliff |
| Service: Bran and Groat the same picture, status too far from the name | Fixed. Groat has its step and its old print, and the status sits about 100 px from the name |
| No section names in the navigation at 1100 px and below | Fixed from 768 up. Phones show the current name only, which is enough |
| "Junction near" wording in the Objections list | Fixed. Every link is named station to station |
| Broken second highlight, one twig motif | Highlight fixed at 2x (`crop-2x.jpg`). Twigs vary more, though still one family |
| Phone name form wraps Remove | Fixed. It still covers neighbouring labels |
| Swipe trap on oats | Fixed. A swipe from an oat scrolls the page; a short hold picks it up |
| Deep links miss | Fixed. All seven land at 0 px |
| Publish ignored after a preset | Fixed at 0.15 and 0.4 s |
| Figures before the search ends | Fixed. They arrive with the finished network, about 6 s |
| Plan depends on the window | Fixed in Plan: the network keeps its shape when resized or rotated. Tablets and phones start with a different default, which is reasonable. The hero is where resizing now fails |
| "The dish is empty" over a full dish | Fixed |
| Keyboard lamp loses focus | Fixed. Tab order and focus are right, also after withdrawing |
| Ladders of duplicate track | Not seen again |
| Quick placing loses a station | Fixed |
| Names cut without notice | Fixed. 24 letters, and the form says so |
| Kernel dormant yet growing | Fixed. The dormant line is now Chaff, dry and cracked, and is not on the map |
| Small print on the poster | Fixed. About 14 px at 1440 |
| Hero dish does nothing | Fixed, and charming: the mould goes to find your oat (`r1a-1440-hero-press.jpg`) |
| Timetable does not multiply out | Fixed at 0.1, 0.3, 1.0 and 2.3 cm an hour. The same mistake is now in Objections |
| Wording of cuts, shortest tree, artist's impression, efficiency | All fixed |
| Spiky new growth | Still there, less often |
| Oats left behind without WebGL, floating label on resize during the morph, 16-station label spacing | Not seen again in the frames I took; not re-tested step by step |

## What held up
- **Frame rate:** 60 fps, 95th percentile 16.8 ms, at 1470x690 with a scale factor of 2 and at 1440x900 with 1, in the hero, service, growing plan, publishing, objecting, method and drying. One run gave 21 to 58 fps while the machine's load average was over 100; the repeat was back at 60.
- **First seconds:** a complete drawing of the network at about 0.3 s, the wet version by 1.2 s, no jump: `load-1470@2-t300.jpg`, `load-1470@2-t1200.jpg`.
- **The PNG:** 3100 by 2192, sharp, with my title and a 24-letter station name set cleanly.
- **Every plan I made, including 14 stations in awkward places, published as a map I would believe.** That is the hardest thing here, and it is done.
- **Going back:** I moved a station after downloading, published again, and the poster updated and kept my title: `again-1440-map2.jpg`.
- **Fast scroll** to the end and back: every section intact, console clean.
- **Keyboard:** place, move, rename, delete, lamp and publish, with visible focus.
- **Overflow:** none at 360, 390, 768, 1280, 1440, 1470 or 1920.
- **Fallbacks:** the no-WebGL and reduced motion versions are designed, not apologies: `sheet-views-1440nogl.jpg`, `sheet-views-1440-rm.jpg`.

## Claims and house rules
The study table, 36 food sources, about 26 hours, growth rates, dormancy and light avoidance agree with section 3 of `research/facts.md`. I did not recompute the network figures; round 1 did. No em dashes, uppercase labels, counters, middle dots or arrows on buttons. Touch scrolling is no longer trapped.
