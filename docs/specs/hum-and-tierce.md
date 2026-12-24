# Hum & Tierce, bellfounders

Named for two of the partials of a tuned bell.

**In one sentence:** draw the outline of a bell, cast it, and ring what you drew.

## Signature interaction
The bell fills the frame, cropped by it, split down its axis. The left half is a foundry section drawing: profile line, wall thickness, dimension lines, five or six handles. The right half is the same bell in solid bronze, live. Drag a handle and both halves change together, and the partials (hum, prime, tierce, quint, nominal) move on their scale as you drag. Then strike it: pull the clapper back and let go, harder pull, louder and brighter strike. You see it ring: the lip visibly breathes in its real mode shapes (exaggerated, radial displacement as cos(m theta) with decaying envelopes) and you hear those same partials.

- Clamp the profile so it can never self-intersect. Keep it always bell-like but allow funny ones (a dinner gong, a tall steeple bell).
- Pitch from a sourced scaling rule (`research/facts.md`, `research/techniques.md`): frequency rises with thickness and falls with the square of diameter. Partials detune believably as the profile leaves the ideal. Say plainly on the page that this is an approximation and that a real founder tunes on a lathe.
- Sound: modal synthesis in Web Audio, each partial its own decay (hum longest), a slightly split doublet for beating, a short strike noise, a generated reverb of a stone tower. It must sound like a bell and not a synth. Use the `earshot` skill (or rendered WAV analysis) to check it. Sound begins on the strike; there is a visible mute.
- Keyboard: handles are sliders with names (lip, waist, shoulder, height, thickness), Space strikes.

## Page
1. **The drawing.** The split bell, immediately playable. Headline: "Draw a bell. Then ring it."
2. **Loam.** Scroll sweeps a strickle board (your profile cut into a wooden edge) around the core and builds the mould from your shape.
3. **The pour.** The only hot colour on the site. Metal enters, the bell goes white, orange, dull red, then bronze as you scroll. Break the mould away. Bell metal composition and temperatures from the facts file.
4. **Tuning.** Camera goes under and inside the bell, looking up at bright lathe rings. The five partials as five horizontal lines you can bow separately; each sounds alone and shows its nodal pattern.
5. **The tower.** Your bell plus five scaled from it. Ring rounds, then a real change-ringing method (Plain Bob Minor), drawn as a blue-line diagram that writes itself as the bells swing. Real permutations, correct.
6. **Weather.** Scroll through four hundred years: polish dulls, brown, then verdigris runs down from the shoulder until the bell matches the page around it. It still rings the same note.
7. **Commission.** Write an inscription (up to about 28 characters) that is cast in relief round the bell. Take away: the bell as a WAV and the section drawing as an SVG with your dimensions, note and weight. Also a link that encodes the profile in the URL.

## Design
- The page is verdigris: mist greens #bfd8ca to #8fb8a6, deep oxide #0d3a36 for ink, tin white #eef4ef for highlights. Bronze is the only metal. Orange appears only in the pour and leaves with the heat. No cream, no brown, no dark ember stage.
- Type: Grenze Gotisch (variable) large for headlines, because medieval bells carried blackletter inscriptions, and Grenze for text. Set headlines big and tight. No other family.
- Navigation: the bell's own dimension lines; the current section is the dimension being measured.
- 3D: real-time lathe geometry with a proper bronze: anisotropic turning marks, slight casting pits, soft environment reflections, contact shadow. Blender for the oak headstock with iron straps, the clapper and the bell frame, exported as GLB with baked occlusion. Relief inscription through a generated normal or displacement map.
- Avoid the "single product centred on a pastel" look: crop hard, split the view, keep the drawing doing half the work.
