# Still Standing, round 1

Reviewed 24 December 2026 against the build of 01:21 at http://localhost:4170/still-standing/. Shots are in `previews/wip/review-still-standing/`; file names below are relative to that folder. Viewport is 1440x900 unless a line says otherwise.

**Total: 83 out of 100.** The idea, the paper engineering and the colour are at site of the day level. It is held under 90 by a no-WebGL version that does not work, a page position that is lost on resize, shadows that turn to grain while anything moves, and one layout used five times.

## Scores

| Category | Score | Why points came off |
|---|---|---|
| Art direction and composition | 17 / 20 | Five spreads share one resting camera, one text column and one tilt (`now-1440-1-rest.jpg` to `now-1440-5-rest.jpg`). At 1920x1080 the lower left of every spread is empty table (`sizes-1920.jpg`). At rest the turned page is about two thirds blank (`now-1440-2-rest.jpg`). |
| Originality and memorability | 14 / 15 | Nothing else does this. One point off: after the second building the visitor knows exactly what the next three will do (`fall-frames.jpg`). |
| Typography and hierarchy | 12 / 15 | At 1920x1080 two headings break badly: "Name / one / you / miss." and "Print / one, / cut it, / fold it." (`1920-blank.jpg`, `1920-print.jpg`). Captions under the year are muddy: 2.2:1 on Singer, 3.0:1 on Penn, 3.3:1 on Hall (`crop-year-captions.jpg`). Small print on the last page is 3.9:1 (`now-1440-7.jpg`). |
| Motion and interaction | 13 / 15 | Contact shadows become visible stipple whenever the lamp moves (`moving-vs-still.jpg`). The caption column is empty for about 1.1 s of every 1.6 s rise, and for as long as a drag is paused (`c-1440-drag-mid-rest.jpg`). |
| Asset and 3D quality | 9 / 10 | Penn Station's waiting room floats above its roof, and fold gussets block two window bays (`crop-joints.jpg`). |
| Usability and function | 7 / 10 | Resizing the window changes the page (`rs-780.jpg`). "Hold to open" is shown over a building that is already standing (`c-1440-keep-on.jpg`). |
| Responsive execution | 4 / 5 | No overflow at any size tested. On phones the header disappears over the sheet (`390-print-header.jpg`) and at 360x800 the main button lands under the tabs (`360-print.jpg`). |
| Performance and accessibility | 3 / 5 | Rises run at 60 fps, but `?nogl` cannot be used (`nogl.jpg`). |
| Finishing details | 4 / 5 | Header text drops to 2.0:1 in the middle of a turn (`midturn.jpg`). The folding steps on the page and on the sheet differ (`now-1440-7how.jpg`, `template-a4.png`). |

## The first five seconds

Excellent. The cover is drawn within 0.2 s, the title lies flat in its own die-cut holes, then stands up letter by letter and is upright by about 1.9 s (`load.jpg`). Nobody needs the idea explained after that. The shadows under the letters are grainy until the picture settles, at about 3 s.

## The seven answers

**1. What looks generic or machine-made?**
Very little of the book, and most of the column beside it. Title, place, sentence, button and checkbox sit in the same spot five times, with the same hint sentence each time. The browser's default disclosure triangle on "How to fold it" is the only unstyled control on the site (`now-1440-7.jpg`). The site plans are good, but their trees and hatched blocks are clearly scattered by a rule.

**2. What weakens the composition?**
Repetition. The resting frame is the same photograph in five colours. Only Hall of Nations and Penn get their own standing camera, and Hall is the best frame because of it: it bleeds off two sides and has scale. Singer is described as too tall for the book, yet it fits neatly inside the frame with its spire clear of the top edge (`now-1440-3stand.jpg`).

**3. Which interactions feel unnecessary?**
None of the main ones. Holding, dragging, the tabs, the lamp and the fold slider all earn their place. The one redundant thing is on the cover, where the same line appears twice in one view: "A pop-up book of five buildings that are not." and "Five buildings that are not."

**4. Which details feel unfinished?**
The no-WebGL version, the labels when "Keep it open" is on, the gap under Penn's waiting room, the header in mid-turn, and the phone header over the sheet.

**5. What would an experienced studio improve?**
It would give each building its own frame and its own way of falling. A concrete lattice, a brick tower and 140 loose capsules now all drop on the same curve in the same half second. It would also cut and fold the template by hand and show a photograph of it, because the README says that has not been done.

**6. What is the single most memorable element?**
Letting go. The building takes 1.6 s to stand and under half a second to vanish, and the caption that replaces it is the date it was lost. The page turn, where the new table colour is wiped in under the turning card, is a close second (`midturn.jpg`).

**7. The five highest-impact improvements, in order**

1. **Repair the no-WebGL version.** In `src/main.ts`, `tick()` goes to sleep whenever the stills renderer returns false, and that renderer only reports on `S.p`. So `S.pos` never reaches the page. Stay awake while `S.pos` differs from the scroll position, while `S.foldWant` is not null and while `S.pressed` is below 1. Then test with the wheel, the tabs and Home, not only with a jump.
2. **Keep the reader's page on resize.** In the `resize` handler, remember the current section and how far through it the reader is, call `measure()`, then scroll to the same place in the new layout. Do not drop a hold while doing it.
3. **Clean up the moving shadows.** The visitor's pointer is nearly always moving, so the grainy version is the one people see. Raise the shadow samples near contact edges, or filter the result, or blend with the previous frame. Judge it on the cover letters and on Nakagin's roof, at 1:1, while the mouse moves.
4. **Make the words match the state.** With "Keep it open" on, the button should offer to let it fall, and pressing it should do that. Fill the empty caption during the rise: keep the hint until the page has passed, or bring the caption in at half open. Show it when a drag is parked halfway.
5. **Give each building its own frame and its own fall.** Let Singer break the top edge. Take the Crystal Palace lower and wider. Move the words to the other side at least once. Then vary the fall. Every building uses one constant, `S.v -= 9.6 * dt` in `advance()`; move it into `data.ts` with a bounce value and set both per building. Singer could topple late, the Hall could drop slowly because it is mostly air, and Nakagin could be slow enough for its capsules to be seen letting go out of step, which they already do too fast to notice. The cameras already live in `data.ts`.

## Defects, with evidence

### Serious
- **`?nogl` is unusable.** After 1,500 px of wheel scrolling the cover is still showing. "Open the book" leads to the cover with its words gone. The tabs for the buildings and the blank page each show the page before the one asked for, without a caption. Holding does nothing. The printable sheet does not fold itself on arrival; I did not try its slider there. Home from the last page shows Nakagin. `nogl.jpg`.
- **Resizing loses the page.** At Nakagin, shrinking the window from 900 to 780 px high leaves the page half turned towards the blank spread, with no words on screen (`rs-780.jpg`). Going to 1280x720 lands on the blank spread itself (`rs-1280x720.jpg`). Resizing during a hold drops the building as well (`resize-hold.jpg`). Turning an emulated phone from 390x844 to landscape did keep the page (`390-landscape.jpg`).

### Moderate
- **Grain in motion.** Left column moving, right column settled: `moving-vs-still.jpg`. Worst under the cover letters and on Nakagin's roof.
- **Penn Station joints.** The gable end of the waiting room stops short of the roof below, leaving a dark slot in the default view. Diagonal gussets show through the arcade near both ends. `crop-joints.jpg`, closer in `close-penn-hall.jpg` and `close-penn-corner.jpg`. Extend the end wall down, and put the creases behind solid bays.
- **Wrong labels when kept open.** Standing, the button reads "Hold to open" (`c-1440-keep-on.jpg`). Held, it reads "Let go and it falls", and letting go does nothing (`c-1440-keep-hold.jpg`).
- **Empty caption.** Blank from about 0.4 s to 1.5 s of a rise, and for the whole time a drag is held halfway (`c-1440-drag-mid-rest.jpg`).
- **Phone header over the sheet, 390x844.** Cream text on cream card, 1.07:1. "Sound is off" and "Back to the shelf" cannot be read (`390-print-header.jpg`). The same happens at 768x1024 and 360x800 (`sizes-768.jpg`, `sizes-360.jpg`).
- **Main button under the tabs, 360x800.** "Print the sheet" is cut off on arrival (`360-print.jpg`). Phones also lose the "Print one" link in the header and get only an unlabelled white tab.

### Minor
- Header text is 2.0:1 just after halfway in the turn from Penn to Singer (`midturn.jpg`).
- Year-page captions are low in contrast on Penn, Singer and Hall (`crop-year-captions.jpg`).
- Tabs for pages already turned slide under the book. At Nakagin the blue and magenta tabs cannot be seen, though their click areas still work, and the label for Hall of Nations covers the hint text (`tabs-backwards.jpg`).
- With "How to fold it" open the small print touches the bottom edge (`now-1440-7how.jpg`), and at 1280x800 and 1920x1080 the heading slides up into the header (`sizes-1280.jpg`, `sizes-1920.jpg`). In landscape windows 720 px high or less, a rule in `src/style.css` hides the instructions altogether.
- A 28 character word is clipped in the input field, though it is pressed into the page correctly (`misc.jpg`, tile "w-edge").
- Tabs replace the address instead of adding to the history, so the browser's Back button leaves the site.

## The rise and the fall, building by building

I rendered twelve opening angles for each building (`rise-1.jpg` to `rise-5.jpg`) and pulled the falls out of a 25 fps recording (`fall-frames.jpg`). I also wrote my own test that looks for sheets crossing each other every 5 degrees from the resting angle to flat, since the site's own check says it does not cover that.

- **It feels like card.** Edges have thickness, gussets fold the way real ones do, and the lean before the push is convincing.
- **Crystal Palace:** clean by eye. The vault bowing up from a squeezed tube is the best single movement. My test finds strips of vault glazing crossing between 25 and 30 degrees, but I could not see it in a close-up.
- **Penn Station:** the visible faults are the joints listed above. The hall passes through the roof at every angle, which reads as a slot, not a collision.
- **Singer:** the tower rising off the diagonal is excellent. Inner linings cross from about 80 degrees on. They are hidden from the default camera.
- **Hall of Nations:** no crossings until fully flat, where the two halves meet. This is the most honest mechanism in the book.
- **Nakagin:** capsules do arrive out of step. Neighbouring capsule ends overlap slightly in the middle of the rise. I could not see it at normal size.
- **Ending flat:** in use a building falls to the 25 degree resting angle with a small bounce, not to flat. It only closes fully when the page turns.

## Controls tested

- Letting go at 0.45 s and 0.8 s, holding again 0.25 s into the fall, and ten quick clicks all behave: the paper reverses from where it is, with no jump.
- Dragging the edge across, back and across again tracks the pointer well. A drag to the right is treated as a plain hold.
- Space and Enter hold and release. Tabbing away while holding Space lets the building fall, which is right. The skip link and focus rings work.
- **Touch never traps scrolling.** Swipes starting on the book, on the hold button, after 120 ms, after 400 ms and after 1.2 s of holding all scrolled, and the building dropped each time. Only a mostly sideways drag stays with the page.
- Tabs work forwards and backwards. Fast scrolling and reversing recover cleanly.
- Reduced motion keeps every composition and changes state at once (`reduced.jpg`).
- The blank page handles long words, two letters, Hindi and an empty entry (`misc.jpg`). It is the quietest and best-judged moment on the site.
- Frame rate: 60 fps during four of the five rises with recording on, 51 fps on the Crystal Palace (95th percentile frame 33 ms), and a 16.7 ms median across a jump from page 1 to page 5. The three scroll stops also read 60 fps, but the site stops drawing when still, so that figure says little. The console was clean throughout.

## The printable template

**A person could cut and fold this.** I downloaded both files and checked the geometry from the SVG alone. Every region folds the right way, all paths agree on where each face ends up, and the back wall closes at exactly 90 degrees. Shut flat, the model reaches 128 mm from the fold, inside the 148.5 mm of A4 and the 139.7 mm of US Letter. The A4 print is a single page at the right size. Nobody has yet cut one, and I have not either.

What to improve:
- Two bare strips, 6 mm wide, hold the shafts square (`template-a4.png`). In 160 gsm card they are the first thing that will tear. Widen them to 8 or 10 mm, or warn people.
- The legend says "Fold away from you" and "Fold towards you". Clear, but add the words mountain and valley, which paper folders look for.
- The sheet and the web page give different four-step instructions. Only the sheet says to close it flat and press.
- "Leave the windows, or cut them if you are patient" does not say which of the two rings to cut.
- Cut and fold lines print on the face people will see. Offer a mirrored version for the back of the card.
- Body text in the downloaded file falls back to Helvetica because the font is not embedded.
- There is no picture of the finished model on the sheet.

## Facts and house rules

- **Captions:** every date, number and name in the five spreads, on the year pages and on the template agrees with section 2 of `research/facts.md`. I checked them one by one. The scale bars hold for the Crystal Palace's length, the Singer tower's 65 ft and Nakagin's 1.3 m windows.
- **The Crystal Palace plan is too deep for its own scale bar.** By the printed 100 metre bar the building is 563 m long, which is right, but 225 m deep, where `facts.md` gives 139 m. Make the plan shallower or drop the bar.
- **Street names are not in `facts.md`**, and the README says so. The house rule allows real-world facts only from that file, so add them with sources or remove them.
- **"Five demolished buildings"** in the page description and the no-script text is wrong for the Crystal Palace, which burned. The visible copy avoids this.
- **Hall of Nations:** `facts.md` describes chamfered corners and, from a single snippet, contact with the ground at only about eight points. The model has sharp corners and a continuous row of feet (`now-1440-4stand.jpg`).
- **Writing and labels:** no em dashes, no uppercase or monospace labels, no counters, no arrows on buttons, no slanted captions. Clean.
- **Quality floor:** two items fail, the no-WebGL fallback and readable header text on phones.

## Limits of this review

- I did not judge the sound. The browser ran muted.
- Phone results come from Chrome's touch emulation, not a real phone.
- The `rise-*.jpg` frames were shot minutes before the 01:21 build. The building and fold source files had not changed since then, so the geometry stands.
- I had read the brief before I opened my first screenshots, so my first impression was not fully a visitor's.
