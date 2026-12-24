# Still Standing, round 2

Reviewed 24 December 2026 against the build of 02:57 at http://localhost:4170/still-standing/. Shots and scripts are in `previews/wip/review-still-standing-2/`, and file names below are relative to that folder. The viewport is 1440x900 unless a line says otherwise. I wrote my scores down before I opened the round 1 review (`scores-before-reading-round-1.txt`). The split between a few rows moved by a point or less afterwards; the total did not.

**Total: 87 out of 100.** A strong honourable mention, close to site of the day. The idea, the paper and the colour are already past 90. What holds it back is mostly on the surface: flat web icons floating over the paper book, two falls out of five that still feel alike and a third that stops halfway, a caption that arrives before the building has landed, and a tower that is not quite too tall.

## Scores

| Category | Score | Why points came off |
|---|---|---|
| Art direction and composition | 18 / 20 | From the second building on, flat screen-facing icon squares float over the turned pages and cover part of the year (`crop-tabs.jpg`). At rest, Crystal Palace, Singer and Hall of Nations are close to the same photograph (`w-1440-04.jpg`, `w-1440-13.jpg`, `w-1440-17.jpg`). |
| Originality and memorability | 14 / 15 | Nothing else does this. The first fall a visitor sees is the least memorable of the five (`sheet-fall-crystal-palace.jpg`). |
| Typography and hierarchy | 13 / 15 | Old and new captions print on top of each other for about 0.17 s on every fall (`crop-sweep.jpg`). The opening year cannot be read at rest on the Hall page (`crop-hall1972.jpg`). |
| Motion and interaction | 13 / 15 | Three falls have their own character, two do not, and Nakagin sheds only half its capsules (`sheet-fall-nakagin.jpg`). The date of loss appears before the building is down. |
| Asset and 3D quality | 9 / 10 | The Crystal Palace glazing never lets light through; with the lamp behind it, it only goes darker (`lamp-crys-R.jpg`). |
| Usability and function | 8 / 10 | Without WebGL, the page says the word is pressed into the book and shows a blank sheet (`ng1440-blank.jpg`). The printed sheet carries no picture of the finished model (`tpl-a4-1.png`). |
| Responsive execution | 4 / 5 | No overflow at the six sizes I measured. At 1470x690 the last page is taller than the window, so it ends with its heading cut by the header (`p690.jpg`). At 768x1024 the cover has about 240 px of empty table between the button and the book (`z768-cover.jpg`). |
| Performance and accessibility | 4 / 5 | 60 fps nearly everywhere; the Crystal Palace fall drops a few frames at double density. On the print page the body text is 4.2:1 and the small print 3.8:1 (`pr-flat.jpg`). |
| Finishing details | 4 / 5 | Singer's spire stops 5 px short of the top edge (`stand-singer-building.jpg`). The page sweeps under white text and the header (`up-crystal-palace-03.jpg`, `ph390-mid-crystal-palace.jpg`). |

## First five seconds

Excellent, and it should be left alone. The cover is on screen by the first frame I could take. The title lies flat in its own cut-outs, then the letters stand up, "Still" first and "Standing" after it, and are upright by about 2 to 3 s (`sheet-load.jpg`). At double density the card, the cut edges and the shadows look like a photograph of a real object (`hero-2x.jpg`).

## Does each building have its own framing?

Standing: **yes, all five.** Penn from the avenue with the words on the other side, Singer from the pavement, the Hall close under its lattice, Nakagin from above, the Crystal Palace low and wide. Penn and Nakagin are the best (`stand-pennsylvania-station.jpg`, `stand-nakagin-capsule-tower.jpg`).

At rest: **only two.** Penn and Nakagin tilt their year page towards the reader, so "1936 / 1910" and "2017 / 1972" sit side by side. The other three share one pose, with the year page at a grazing angle. Phones frame all five much the same way, which is fine at that size.

## Does each building have its own way of falling, and does it move you?

Measured from letting go, at 1440x900:

| Building | Page starts to move | Page lands | Loss caption half visible | Reads as its own fall? |
|---|---|---|---|---|
| Crystal Palace | 0.06 s | 0.34 s | 0.19 s | No. A quick shut. Nothing about it says glass or fire. |
| Pennsylvania Station | 0.06 s | 0.98 s | 0.26 s | Yes. It hangs upright for about a quarter of a second and then gives way. Heavy, and convincing. |
| Singer | 0.26 s | 0.93 s | 0.66 s | Yes. It seems to have been spared, then the whole tower goes over. |
| Hall of Nations | 0.07 s | 0.82 s | 0.34 s | Not really. It is an ordinary close at medium speed. |
| Nakagin | 0.83 s | 1.34 s | 0.15 s | Yes, and it is the best thing on the site, though only half of it comes apart. |

Nakagin did move me. The capsules let go from the top down while the page stays open, and for a moment the walls they hung on are bare (`sheet-fall-nakagin.jpg`). Then the page shuts. But only the right-hand faces are stripped. The columns of capsules on the left faces never let go, in plain view, so the tower is caught half dismantled (`down-nakagin-capsule-tower-06.jpg`). Singer's pause is a good second. The trouble is the order: the visitor learns the gesture on the Crystal Palace, which is over in a third of a second.

## The seven answers

**1. What looks generic or machine-made?** The icon squares on the turned pages. They have rounded corners and a drop shadow, face the screen instead of the page, and appear only once the book has settled. Everything else on the table is card; these are an app. Beyond that, only the column of title, place, sentence, button and checkbox.

**2. What weakens the composition?** The icon squares again, the shared resting pose of three spreads, and Singer's spire almost touching the top edge. A near miss looks like a mistake; a clear crop looks like a tall building.

**3. Which interactions feel unnecessary?** None. Hold, drag, tabs, lamp, "Keep it open", the blank page and the fold slider all earn their place.

**4. Which details feel unfinished?** The tangled captions, the pressed word that is missing without WebGL, the contrast on the print page, and a template sheet that never shows what you are making.

**5. What would an experienced studio improve?** It would take the last web layer off the book, tie the two plain falls to how those buildings were really lost, and hold the date of loss until the building is down.

**6. What is the single most memorable element?** Nakagin coming apart. Close behind is the page turn: "1963" with a dotted outline where Penn Station stood lands beside "1908" while the new table colour wipes in (`sheet-mt.jpg`). The outlines and silhouettes are new since round 1, and they say everything without a caption.

**7. The five highest-impact improvements, in order.** These are group A below.

## Group A: would really lift it towards 90

1. **Turn the icon squares back into card.** The real tabs of the turned pages are already there, mostly hidden behind the left edge. Let them stick out from that edge as far as the ones on the right do, print the same mark on them in the page's own perspective, and make the HTML links invisible hit areas that keep their focus ring and hover label. Nothing should cover a year. This is on four of the five spreads, and it is the first thing a juror would circle.
2. **Finish Nakagin's fall, then give the Crystal Palace and the Hall of Nations falls that come from their facts.**
   - *Nakagin:* let the capsules on the left faces go too, a beat behind the right, so that two bare shafts are left standing. Hold that for about 0.2 s before the page moves. It is the best moment on the site and it is half finished.
   - *Crystal Palace:* make it last about 0.9 s, because it is the first fall anyone sees. Be careful with the fire. The page shows the Hyde Park building of 1851, which was taken down and rebuilt; the fire of 1936 was at Sydenham, as the loss line says. The fall that fits this page is dismantling: the panes go first, tier by tier from the top, the bare ribs stand for a moment, then the frame folds. A warm light rising behind the glazing would be stronger drama, but it would show the wrong building burning, so choose it knowingly. Either way, make the glazing pass light, as the brief asked, so the lamp behind it means something.
   - *Hall of Nations, demolished overnight:* let the lamp go down over about 0.3 s, let the lattice fold in the dark, and bring the light back on a closed page. One slow fade, not a flash.
   - Under reduced motion, keep the instant change they have now.
3. **Let the date land with the building.** Clear the old caption first, in about 80 ms. Then bring the loss line in as the page slaps down, not 0.15 to 1.2 s before it. Nakagin's line now says "Taken apart" while the tower is still whole. This also removes the overlap in `crop-sweep.jpg`.
4. **Finish the framing.** Singer: raise the tower or drop the camera until the spire and part of the lantern are clearly cut by the top edge, as the caption promises, while the dome stays in view. Resting poses: turn the Hall towards about 32 degrees round and 35 degrees up, near Penn's and Nakagin's settings, so "1969 / 1972" can be read as a pair. Give Singer a rest of its own, for example with the folded spire pointing out of the frame.
5. **Finish the template as an object.** Add a small line drawing of the finished model to the sheet, in the empty space to the left of the title. Then have a person print, cut and fold one, correct whatever they trip over, and say on the page that it has been made. A photograph of that model would be worth more than any further rendering.

## Group B: small polish

- Darken the red on the print page, or lighten its small text, until both sizes pass 4.5:1.
- Without WebGL, set the pressed word over the still, or change the status line. The fold slider there also has only two pictures: at 45 degrees the sheet is still flat (`ngt-fold45.jpg`).
- Keep the rising page off the words. White text crosses pale card for a moment on the Crystal Palace, on desktop and phone.
- On a double-density screen the picture drops to rougher edges while the lamp moves (`gr2-cover-moving.jpg` against `gr2-cover-still.jpg`). Nakagin has frame time to spare, so try a step finer; the Crystal Palace has less.
- Hide the tab labels during a hold. Moving the lamp to the lower right pops up "Nakagin Capsule Tower" over the Crystal Palace (`lamp-crys-R.jpg`).
- Fit the last page to a 690 px high window, and close the gap on the tablet cover.
- Each spread takes about 1,485 px of scrolling, and four stops in a row look identical (`ws-1.jpg`). About 1.3 window heights per spread would feel less idle.
- On the cover, the first Tab stop after the skip link is the "Still Standing" link, which is invisible there, so keyboard focus seems to vanish (`kb-6.jpg`). Skip it on the cover, or show it on focus.
- Embed the text font in the downloaded SVG, or turn its text to outlines. It falls back to Helvetica elsewhere.
- Offer a mirrored template so cut and fold lines can be printed on the back.

## Leave these alone

The cover and its opening. The page turn, the years and the dotted outlines. Penn's framing and fall, Singer's pause, and the timing of the rises. The blank page, including "The page is still blank." The colours, the captions' wording, the fold geometry, the phone layout, and the shape of the template.

## Round 1 defects, checked one by one

| Round 1 defect | Now | Evidence |
|---|---|---|
| `?nogl` unusable | **Mostly fixed.** Wheel, hold and print work at desktop and phone size, and keep open works on desktop. There, Hall, blank, print, Nakagin and Home each settled on the right page with its words, 2 to 4 s after the click. The pressed word is missing. | `sheet-ng.jpg`, `sheet-ngp.jpg`, `sheet-ngs.jpg` |
| Resizing loses the page and drops the hold | **Fixed.** Penn kept its place and stayed standing through 1000x760, 700x820 and back. Nakagin kept its page at 780 and 720 px high. | `sheet-rs.jpg`, `sheet-rsn.jpg` |
| Shadow grain while the lamp moves | **Partly fixed.** Now a faint stipple. Edges also go rough at double density. | `crop-grain.jpg`, `sheet-pn2.jpg` |
| Penn's waiting room floats, gussets block bays | **Fixed.** | `crop-joints-compare.jpg` |
| Wrong labels when kept open | **Fixed.** The button reads "Let it fall", and pressing it does that. | `keep-open.jpg`, `kept-pressed.jpg` |
| Caption empty during the rise or a parked drag | **Fixed, with a new problem:** the two captions now overlap as they swap. | `drag-part.jpg`, `crop-sweep.jpg` |
| Small print on the last page, 3.9:1 | **Still there**, at 3.8:1. | `pr-flat.jpg` |
| Phone header over the sheet | **Fixed.** It has a backing strip. | `ph390-rest-print.jpg` |
| Main button under the tabs on small phones | **Fixed** at 360x740. "Print one" is in the phone header. | `ph360-rest-print.jpg` |
| Header contrast in mid-turn | **Mostly fixed.** Each link changes as the colour passes it. It is weak for one or two sampled frames. | `mt-06.jpg` |
| Year-page captions low in contrast | **Partly fixed.** Penn's 1963 page is 6.5:1. In shade, Singer 1908 is 3.6:1 and Hall 1972 is 2.3:1. | `sheet-pn2.jpg`, `crop-hall1972.jpg` |
| Tabs of turned pages hidden | **Fixed, with a worse side effect:** the flat icon squares. | `crop-tabs.jpg` |
| One layout and one fall used five times | **Partly fixed.** Five standing frames, two resting ones, three distinct falls. | tables above |
| Singer fits too neatly | **Partly fixed.** It now stops 5 px from the edge. | `stand-singer-building.jpg` |
| Bad heading breaks at 1920 | **Fixed.** | `z1920-print.jpg`, `z1920-blank.jpg` |
| Instructions squeezed or hidden in low windows | **Fixed.** They open and scroll fully at 900 and 690 px high. | `pr-how-bottom.jpg`, `p690-how.jpg` |
| Long word clipped in the field | **Fixed** with 28 characters. | `b690.jpg` |
| Back button leaves the site | **Fixed.** | `16-r1a.mjs` output |
| Template: thin strips, unclear rings, two sets of steps, no fold names | **Fixed.** Strips are 14 mm. | `tpl-a4-1.png` |
| Template: no picture, no mirrored version, font not embedded | **Still there.** | `tpl-a4.svg` |
| Crystal Palace plan too deep for its scale bar | **Resolved** by removing the bar. | `src/prints.ts` |
| Street names not in `facts.md` | **Partly fixed.** Sources are now in the README, which I did not open. The house rule still asks for them in `research/facts.md`. | `sites/still-standing/README.md` |
| "Five demolished buildings" | **Fixed.** It now says "lost". | `index.html` |
| Hall has sharp corners and a full row of feet | **Unchanged**, and acceptable for a model in card. | `stand-hall-of-nations.jpg` |

## The printable template

**Yes, a person could cut and fold it.** I downloaded both sizes and checked them without using the site's own test. After every cut the sheet is still one connected piece, with nothing falling loose. There are 16 cuts, just under a metre in total, and 40 folds. The smallest face is 8 mm deep, which is fiddly but possible in 160 gsm card. Cuts stay 25 mm or more from the left edge. Both papers print as exactly one page, and the two sets of instructions now match.

I would allow a patient adult well over half an hour. The hard part is step 3, coaxing thirteen boxes forward together, and that is where a picture of the finished tower is missed. Nobody has yet folded a real one, and I have not either.

## What I tried

- **Reaching the spreads:** the wheel in uneven steps with 31 stops, a fast fling down and back, tabs forwards and backwards, the browser's Back button. No page was lost or left half turned.
- **Holding:** mouse, drag, Space and Enter, 14 quick clicks, letting go early, scrolling away while kept open. The paper always reversed from where it was.
- **Touch, emulated:** a swipe that starts on the book scrolls the page. A still finger opens it.
- **Frame rate, double density:** at 1470x690, 60 fps on all five buildings with the lamp moving and during the fall. At 1440x900, where the canvas is sharper, Nakagin held 60 fps up and down. The Crystal Palace rose at 58 to 60 fps and fell at 56 fps (95th percentile frame 33 ms). The canvas draws at 1.5 to 1.75 times CSS pixels, not 2.
- **Reduced motion:** every composition is kept and changes at once (`sheet-rm.jpg`).
- **Console:** clean in every finished run. One run stopped early because of an error in my own script; I repeated its checks in another.
- **House rules:** no em dashes, counters, uppercase labels or arrows. The dates, numbers and names in the captions agree with section 2 of `research/facts.md`.

## Limits

I did not hear the sound. Phones were emulated in Chrome. The caption and landing times come from one run each. The browser was headless, so the 60 fps figure should be confirmed in a normal window.
