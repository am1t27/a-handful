# Beaufort, the wind scale you can blow on

A digital edition of the Beaufort scale from an invented press (name it, something plain). No 3D. Pure type.

**In one sentence:** the scrollbar is wind speed, and the type has to survive it.

## Signature interaction
Scroll position is force, 0 to 12, never scroll velocity, so a paused reader keeps a stable page. On top of that: **blow into your microphone** and the page gusts. Without a microphone, press and hold anywhere (or hold Space) to blow. Mic audio stays on the device, say so beside the button. Ask only when the button is pressed, and handle refusal gracefully.

## How the type moves
Display letters are drawn from font outlines on canvas and deformed per vertex, so stems bend, words flap, letters tear. Extract several static masters of Science Gothic (thin and condensed to black and extended) with fontTools into `public/fonts`; the outlines are point-compatible, so interpolate points in JS for continuous weight and width. At 0 the type is thin, narrow and still. At 12 it is black and wide. Real HTML text exists for every plate; the canvas is `aria-hidden`. Body copy is DOM text, always legible and selectable; only display type suffers.

Each force acts out its own 1906 land description (wording in `research/facts.md`, public domain):
- 0 Calm: smoke rises vertically. A single thin column of tiny letters rising straight up. Vast empty plate.
- 1 Light air: smoke drifts, vanes do not. The column leans.
- 2 Light breeze: wind felt on face, leaves rustle. Letters tremble at the tips.
- 3 Gentle breeze: the word is a light flag, extended.
- 4 Moderate breeze: raises dust and loose paper. Scraps of small text lift off the page.
- 5 Fresh breeze: small trees sway. Letters on long stems, bending from the root.
- 6 Strong breeze: umbrellas used with difficulty, telegraph wires whistle. Words strung on wires that vibrate.
- 7 Near gale: inconvenience felt walking against the wind. A paragraph leans into it, its measure compressed.
- 8 Gale: twigs break off. Letters snap and go.
- 9 Strong gale: chimney pots and slates removed. Letters laid as slates on a roof come loose.
- 10 Storm: trees uprooted. Words topple with their roots.
- 11 Violent storm: lines torn into strips.
- 12 Hurricane: everything streams sideways. Keep scrolling and you reach **the eye**: total silence, one still word, the calmest composition on the site. Then the colophon.

Transitions between plates should be one continuous rise of wind, with colours cutting like printed plates, not a stack of unrelated sections. Reversing scroll must heal the page exactly.

## Useful thing (primary action)
"Look out of a window. What is moving?" The visitor taps what they see (smoke drifts, leaves rustle, umbrellas are difficult), the page goes to that force, and they can take today's plate: a poster PNG with the force, the description, the date and the type caught mid-gust by their own breath.

## Design
- Thirteen flat two-ink pairs, chosen as a set, cool and pale at 0 through sea greens and signal colours to storm indigo. One full-bleed field and one ink per plate. No gradients, no textures, no cream. Think signal flags and offset lithography. Check contrast for body copy on each.
- Type: Science Gothic only, and let its width axis carry the drama. Sizes: display should nearly always touch or cross an edge.
- Navigation: thirteen meteorological wind barbs (staff, half feathers, full feathers, pennants, drawn correctly for the speed of each force) down one edge, with detents. Show speed in knots, km/h or m/s in plain words.
- Sea descriptions and history appear as short readable notes, not cards.
- Sound: synthesised wind, off until asked.
- References: Apollinaire's Il pleut (long slanting streams of letters where words stay readable), Hansjorg Mayer, signal flags.
- Performance: canvas 2D, cap points, one loop. Reduced motion: each plate is a still drawing of its force, with a static lean.
