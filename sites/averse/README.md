# Averse

A wet street seen from directly above. Your pointer is an umbrella.

## Run
From the project root: `npm run build -w sites/averse`, then `node tools/serve.mjs` and open http://localhost:4170/averse/.

## How it works
One world unit is one CSS pixel; the ground is y = 0 and x, z are document coordinates.

- `src/ground.ts`, canvas behind the page. It sits inside the document and moves with it, so stone and text cannot slip apart. One shader lays fan cobbles, asphalt, setts, slabs, gutter and porch by document height, then paint, iron, rails, water, ripples and the colour reflected from canopies.
- `src/paint.ts`, headings are real DOM text (selectable, read aloud). Their position is copied into small coverage textures and the shader paints them into the stone, worn at the joints.
- `src/air.ts` + `src/shaders.ts`, transparent canvas in front: canopies, people, shadows, rain, splashes. It ignores pointer events.
- `src/rig.ts`, one linkage for cloth, ribs, stretchers and runner, so opening, folding and blowing out always agree.
- `src/crowd.ts`, `src/people.ts`, walkers with destinations, planted feet and avoidance.
- `src/making.ts`, the tip-over, a pure function of scroll. `src/mending.ts`, the blown-out umbrella. `src/ticket.ts`, the PNG ticket, printed with pictures of the real 3D canopy and stick (`Air.portrait`). `src/sound.ts`, rain made from noise, off until asked.
- `src/still.ts`, the street without WebGL.
- The umbrella is procedural geometry: folded U-channel ribs, stretchers, a sliding runner, and one continuous tapering stick with a bent crook. No Blender file was needed.
- First paint: the plain wordmark over one 53 KB cobble tile, then the shader fades in underneath at the same scale and position. The fan and asphalt textures load first, the rest after the street is on screen.
- The first screen is directed for as long as it is watched: one walker at a time crosses the name on a diagonal and others keep to the open edges (`crowd.ts`, `parts` and `route`). Every other painted heading has right of way: walkers cross one at a time, by the short way. The road clears and darkens while the bare frame is on show (`making.ts`, `stage`).
- On windows up to 900 px wide the frame holds the top of the screen and one fact card at a time sits below it.

## Test switches
`?freeze=<seconds>` still frame, `?seed=<n>`, `?nogl` static version. `window.__ready` turns true after the first frame.

## Touch
A vertical swipe that starts on your umbrella scrolls the page. Hold for a quarter of a second, or pull sideways, to pick it up.

## Keyboard and reduced motion
The umbrella on the kerb is a button: arrow keys walk it, Space or Enter spins it, a click shows the section names. Enter on the mending button turns the umbrella in one go. With reduced motion the rain, crowd and sway stand still and the page redraws only when you scroll or act.

## The rain words
Checked on 24 December 2026.

| Word | Dictionary sense | Source |
|---|---|---|
| averse | Pluie subite, abondante et généralement de courte durée | https://www.larousse.fr/dictionnaires/francais/averse |
| giboulée | Grosse averse soudaine, généralement courte, souvent accompagnée de grêle ("les giboulées de mars") | https://www.larousse.fr/dictionnaires/francais/giboulée |
| ondée | Pluie soudaine et courte | https://www.larousse.fr/dictionnaires/francais/ondée |
| grain | Averse soudaine, de courte durée, souvent accompagnée de vent | https://www.cnrtl.fr/definition/grain (TLFi) |
| déluge | Pluie torrentielle | https://www.larousse.fr/dictionnaires/francais/déluge |
| crachin | Pluie très fine, persistante et pénétrante | https://www.larousse.fr/dictionnaires/francais/crachin |
| bruine | Petite pluie fine, qui tombe par gouttes imperceptibles | https://www.larousse.fr/dictionnaires/francais/bruine |

## Assets
All ground textures are from Poly Haven, licence CC0 1.0. Downloaded at 2k, packed with `tools/pack.py` (colour cooled, normal and height packed together, webp).

| File | Asset |
|---|---|
| `tex/fan-*.webp` | https://polyhaven.com/a/patterned_cobblestone |
| `tex/sett-*.webp` | https://polyhaven.com/a/cobblestone_01 |
| `tex/asphalt-*.webp` | https://polyhaven.com/a/asphalt_02 |
| `tex/slab-*.webp` | https://polyhaven.com/a/stone_pavers |

`tex/first.webp` is the fan cobble again, toned to match the wet shader, for the first paint. `still/*.webp` are pictures of this site's own 3D umbrella and people. Type: Barlow and Barlow Condensed, SIL Open Font License 1.1, from the Fontsource packages, latin subsets in `public/fonts`. Libraries: three (MIT), lenis (MIT).
