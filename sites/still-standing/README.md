# Still Standing

A pop-up book of five lost buildings, from an invented publisher called Gutterfold. The buildings stand only while you hold the page open.

```bash
npm run build -w sites/still-standing
```

Then open http://localhost:4170/still-standing/.

## How it works

**The folds are solved, not animated** (`src/fold.ts`). Every part is one rigid sheet. Its position is a function of a single number, half the opening angle, so nothing stretches and everything lies flat inside the page when the spread is shut. The kit has walls and levels that stay parallel to the pages, end faces with a 45 degree gusset, faces creased on the gutter, pleats, V-folds, pitched roofs, chained hinges and a bent sheet of constant length.

| Building | Mechanism |
|---|---|
| Crystal Palace | One bent sheet of glazing that bows as its feet close, arched ribs, three gusseted tiers, vellum behind |
| Pennsylvania Station | Stage flats parallel to the gutter, and a pitched roof that lifts its ridge |
| Singer Building | A square tube on a 45 degree V-fold, stored along the page's diagonal, with a dome of curling petals |
| Hall of Nations | Two V-folds back to back that only meet when the spread is flat |
| Nakagin Capsule Tower | Capsules on their own small linkages, held back so that they arrive out of step |

`npm run check:folds` tests all of it at 91 angles: rigid sheets, joined creases, flat when shut, inside the page, never through a page. It tests the creases that are declared in each building, and it does not test whether two sheets pass through each other on the way.

**Each building has its own temperament** (`Fall` in `src/data.ts`). The mechanism is the same; the pull, drag, catches and bounce are not. The Crystal Palace was taken down to be used again, so its panes go first, tier by tier, and the bare ribs stand for a moment. Pennsylvania Station comes down in three stages. The Singer tower hangs, then topples. The Hall of Nations went overnight, so the lamp goes down and comes back on a shut page. Nakagin's capsules let go from the top until two bare shafts are left. The date of loss lands with the page. Each also has its own camera.

**The light** (`src/stage.ts`, `src/shaders.ts`) is a small renderer on three.js: contact-hardening shadows from a lamp with a real size, plus skylight from several directions. Moving frames borrow from the frame before. Because every sheet's last position is known exactly, each point can look up where it was, so soft shadows stay smooth while things move. When everything is still, the frame is repeated with the lamp, sky and pixel grid jittered, averaged, faded in, and then drawing stops.

**The template** (`src/template.ts`) is a one-sheet 90 degree pop-up. The sheet can also be printed with its lines mirrored for the back of the card, and it carries a small drawing of the finished model. All its text is outlines, so the file needs no font. The SVG, the preview on screen and `npm run check:template` read the same list of boxes. The check also proves that no face is loose, which is why each shaft keeps a bare strip, 14 mm wide. It has been checked by geometry, not yet by hand with scissors.

**State** (`src/main.ts`): native scroll sets the page, holding sets the opening. A finger must rest for 170 ms before a hold begins, and an upward or downward swipe always scrolls.

## Versions of the page
- Keyboard: hold Space or Enter on "Hold to open", or use "Keep it open".
- Reduced motion: pages and buildings change state at once.
- No WebGL (`?nogl` to force it): stills of the same book, made by `scripts/bake-stills.mjs`.
- Print: only the template prints, at full size, A4 or US Letter.

## For testing
`?freeze&spread=0..7&open=0..1&fold=0..1&strip=0..1` renders one finished still. Add `word=`, `bare`, `lx=`, `ly=` or a camera value (`az`, `el`, `dist`).

## Assets and licences
- Dela Gothic One and Familjen Grotesk, SIL Open Font License 1.1, through Fontsource. The cover letters and the template title are outlines of Dela Gothic One (`npm run letters`); the template's small text is outlined from Familjen Grotesk (`scripts/outline-text.py`).
- three.js, MIT. opentype.js, MIT, used only by the outline script.
- Models, site plans, pictograms, sound and stills were made for this site. The plans are illustrations, not surveys, and the Crystal Palace's is drawn deeper than it was.
- Facts: `research/facts.md`, section 2 (Wikipedia, Twentieth Century Society).
- Street and place names on the plans:
  - Crystal Palace: [Royal Parks](https://royalparks.org.uk/read-watch-listen/great-exhibition-1851-hyde-park) for South Carriage Drive, [Gardenvisit](https://www.gardenvisit.com/book/london_parks_and_gardens_1907/chapter_2_hyde_park/great_exhibition_of_1851_in_hyde_park) for Rotten Row, [British History Online](https://www.british-history.ac.uk/node/37896) for the site by the Serpentine.
  - Pennsylvania Station: [Library of Congress, HABS](https://www.loc.gov/item/ny0411) and [Wikipedia](https://en.wikipedia.org/wiki/Pennsylvania_Station_(1910%E2%80%931963)).
  - Singer Building: [Wikipedia](https://en.wikipedia.org/wiki/Singer_Building) and [City Investing Building](https://en.wikipedia.org/wiki/City_Investing_Building) for the block's four streets.
  - Nakagin: [Wikipedia](https://en.wikipedia.org/wiki/Nakagin_Capsule_Tower) for Ginza 8-chome. The wide road beside it is unnamed, because no source settled which it is.
  - Hall of Nations: [Wikipedia](https://en.wikipedia.org/wiki/Hall_of_Nations) for Pragati Maidan. Roads are drawn but unnamed.
