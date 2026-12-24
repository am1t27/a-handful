# Still Standing, a pop-up book of buildings that are not

An invented publisher of paper engineering (name it; "gutter" and "fold" are both good words). The book holds five demolished buildings.

**In one sentence:** the buildings stand only while you hold the page open.

## Signature interaction
The book lies on a table in lamp light. Press and hold (or drag the page's edge across) and the spread opens: the building unfolds, leans, and stands. Let go and it folds flat again, quickly. Slow to build, quick to lose (about 1.6 s up, 0.45 s down, tuned by feel). The caption while standing gives what it was; as it falls, the date it was lost.
- The resting state is a closed or nearly closed spread, so that frame must be beautiful: paper edges, a thumb-notch, a sliver of the building showing at about 25 degrees, the title.
- Keyboard: Space or Enter holds; there is a visible "Keep it open" toggle so nobody has to hold. Holding must never block touch scroll: a hold begins only after the finger stays still, and a vertical move hands back to scroll.
- While it stands, moving the pointer moves the lamp, so real shadows swing across the paper.

## Fold maths (do this properly)
Book on a table: right page stays down, left page swings about the gutter (the z axis) from 0 to 180 degrees. In the symmetric frame with half angle phi (pages at plus and minus phi from the vertical mid-plane), a parallel-fold structure maps an open-state point (x, y, z) to x' = x sin(phi), y' = y + |x| cos(phi), z' = z, then rotate the whole by (90 degrees minus phi) about the gutter so the right page stays on the table. Walls stay parallel to the mid-plane, roofs stay parallel to their page, everything ends flat. Use that for boxes, layers and nested boxes; use true V-folds (crease on the gutter) for facades and pyramids. Everything must fold flat inside the page outline. More in `research/techniques.md`.

## The spreads (facts in `research/facts.md`; check every number)
1. **The Crystal Palace**, London. Layers of arched ribs with die-cut glazing and translucent vellum panels. Lost to fire, 1936.
2. **Pennsylvania Station**, New York. A colonnade and the vaulted waiting room, cut deep. Demolished from 1963.
3. **Singer Building**, New York. One thin tower that is much too tall for the book.
4. **Hall of Nations**, New Delhi. A truncated pyramid of triangulated space frame. Folded paper at its best. Demolished overnight in April 2017.
5. **Nakagin Capsule Tower**, Tokyo. Capsules as nested boxes with round windows, arriving out of step. Dismantled 2022.
Then a **blank spread**: "Name one you miss." The visitor's word is pressed into the blank page, and nothing stands up.

## Useful thing (primary action)
**Print one, cut it, fold it.** Generate a true one-sheet 90 degree pop-up template (cut lines, mountain and valley folds, a legend) as SVG and print-ready page for the Nakagin tower, correct enough to actually fold. Preview it folding on screen.

## Design
- Each spread has its own card stock and table colour, saturated and flat: for example ice blue stock on ultramarine, rose granite on burgundy, brick on mustard, concrete grey on marigold, white on celadon. The lamp is warm, shadows are coloured, never black.
- Paper must feel like paper: visible thickness at cut edges, faint fibre, tiny misregistration in the printed ink, soft contact shadows, light through vellum. Three.js with good soft shadows; bake what can be baked. Not glossy, not plastic, not low-poly game art.
- Printed illustration on the pages: site plan, street names, trees, a scale bar, drawn by you as SVG or canvas in one or two inks, consistent across spreads.
- Type: Dela Gothic One (cut-paper weight) for titles, standing up from the page as cut letters on the cover. Familjen Grotesk for text on the table.
- Navigation: thumb tabs on the fore-edge of the book, one per building, in its colour. Page turns between spreads as you scroll or use tabs.
- Composition: three-quarter camera, the book bleeds off the bottom and one side, text sits on the table beside it in real perspective-free HTML.
- Tone: dry and tender. Nothing sentimental. No sepia, no old photographs.
