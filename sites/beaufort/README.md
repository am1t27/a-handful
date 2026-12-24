# Beaufort

The Beaufort wind scale as thirteen plates of type, and the eye of the storm. The scrollbar is wind speed. You can blow on the page.

## Run it

From the project root:

```bash
npm run build -w sites/beaufort
```

Then open http://localhost:4170/beaufort/ (served by `node tools/serve.mjs`).

## How it works

- **Scroll is force.** `src/main.ts` turns scroll position into a force from 0 to 12. Every plate is a pure function of force and time, so stopping holds the page and scrolling back heals it exactly.
- **Letters are outlines.** `tools/extract_masters.py` cuts nine static masters (3 weights by 3 widths) out of variable Science Gothic. They share one point structure, and the font has no other masters, so blending the nine gives the font's own shapes at any weight and width. `src/type.ts` blends, splits edges into short segments, and passes every vertex through a plate's bending function.
- **One file per plate** in `src/plates/`. Each acts out its land description: smoke, leaves, a flag, loose paper, small trees, telegraph wires, a paragraph walking into the wind, snapped twigs, slates, uprooted trees, torn strips, streams.
- **The first plate** sets "Calm" lighter than the font itself goes: the masters are carried on a little past their thin end and given an even outline. Its l is smoke, dense up to the height of the C and thinning to nothing above it. Scrolling leans it from the first pixel, and the cut to force 1 starts after half a screen. One soft breath crosses it a second after loading, once, and never with reduced motion.
- **Short wide pages** (under 680 px high, landscape phones included) give the caption the left 45 percent and draw each plate in the rest.
- **Breath** (`src/wind.ts`) is the only state. It is a short history of how hard you are blowing, read with a delay across the page so that a gust enters at the left and crosses. It empties to zero when you stop.
- **Colour.** Two flat inks to a plate (`src/inks.ts`). Plates cut across each other along an edge that leans further as the wind rises; the last one opens as a circle.
- **Printed controls.** Type runs to the edge of the screen. `src/overprint.ts` prints the wind barbs, the number of the force and the words along the top on the canvas, each cut out with a rim of field colour so that nothing behind can swallow them. The real links and buttons sit over them. Words of the drawings end short of the barbs (`rail` in the scene); only artwork runs through to the edge. On phones only the barb you are at shows: a tap opens the rest as a list with names, and a swipe there scrolls.
- **Captions stay clear.** Each drawing knows where its caption sits and keeps smoke, paper, slates and streaks away from it. `PART=clear` measures stray ink behind every caption while a plate arrives, rests and gusts. A rim of field colour round the letters is the backstop.
- **Words are HTML.** `vite.config.ts` writes them into the page at build time from `src/data.ts`. The canvas is hidden from assistive technology. Without scripts the plates still read as a plain coloured document.

## Ways to blow

Microphone (breath is told from speech by how evenly it fills the low bands), press and hold anywhere on a plate (words included: a still press blows, a drag selects), hold the space bar (a tap still presses the focused button), or the Gust button, whose clicks add up. Microphone sound is only metered on the device. It is not recorded or sent.

## Taking a plate

"What is moving outside?" lists what you might see from a window and goes to that force. Every plate can be saved as a 1600 by 2400 PNG with the force, description and date. It prints at your strongest breath, or as it stands if you do not blow.

## Reduced motion

Each plate becomes one still drawing with a fixed lean, plates change without a wipe, and jumps are instant. Blowing switches the page to a single leaning state.

## Test hooks

- `window.__ready` after the first frame. `?freeze=3` stops the clock at 3 seconds.
- `tools/tour.mjs`, `tools/act.mjs` and `tools/prove.mjs` are scripts for `tools/shot.mjs`: a contact sheet, a visitor's walk-through, and pass or fail checks (`PART=promise|press|first|heal|keys|deny|breath|calmer|touch|contrast|pad|clear|flash`). `tools/exact.mjs` runs the pixel-exact healing and reduced-motion checks on a software canvas, because the accelerated one may smooth the same edge in two slightly different ways. `tools/cloth.mjs` proves that the flag of force 3 never folds through itself, over every phase, scroll position and gust. `tools/clip.mjs` records the gallery clip. `tools/pace.mjs` measures drawing speed with the frame cap lifted. `spike.html` draws plates on their own in the dev server.

## Words and sources

Facts come from `research/facts.md`. Land and sea descriptions use the common modern wording published by the US National Weather Service, with long sea entries shortened. That is not George Simpson's 1906 text. It has no land description for force 12, so "Devastation" is taken from Wikipedia's table. The 1831 sail descriptions are abridged. Fetch Press is invented.

## Licences

- Science Gothic, copyright 2025 The Science Gothic Project Authors, SIL Open Font License 1.1. The licence is in `public/fonts/OFL.txt`. `science-gothic-text.woff2` is a subset, and `masters.json` and `masters.bin` are outlines derived from the same font.
- No other fonts, pictures or sound files. The wind is synthesised, and `public/og.jpg` (the share picture) is a capture of force 8. Its address in `index.html` is relative, so make it absolute when the site has a home.
