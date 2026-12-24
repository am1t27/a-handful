# Attribution

Everything not listed here (models, shaders, layouts, illustrations, sounds, words) was made for this project.

## Images and textures
Used by Averse only. All CC0 1.0 (public domain), from Poly Haven, downloaded at 2k, then cooled in colour and packed as webp by `sites/averse/tools/pack.py`.

| Files in `sites/averse/public/tex` | Asset |
|---|---|
| `fan-*` | [Patterned Cobblestone](https://polyhaven.com/a/patterned_cobblestone) |
| `sett-*` | [Cobblestone 01](https://polyhaven.com/a/cobblestone_01) |
| `asphalt-*` | [Asphalt 02](https://polyhaven.com/a/asphalt_02) |
| `slab-*` | [Stone Pavers](https://polyhaven.com/a/stone_pavers) |

The still images in `averse/public/still`, `still-standing/public/stills` and `beaufort/public/og.jpg` are captures of the sites themselves.

## Typefaces
All SIL Open Font License 1.1, self-hosted, through [Fontsource](https://fontsource.org).

| Typeface | Used in |
|---|---|
| Barlow, Barlow Condensed | Averse, gallery |
| Grenze, Grenze Gotisch | Hum & Tierce, gallery |
| Science Gothic | Beaufort, gallery. Beaufort also ships a subset and outline data derived from it, with the licence in `public/fonts/OFL.txt` |
| Dela Gothic One, Familjen Grotesk | Still Standing, gallery (Dela Gothic One) |
| Atkinson Hyperlegible Next | Oatway, gallery |

## Libraries
| Library | Licence | Notes |
|---|---|---|
| [three.js](https://threejs.org) 0.188 | MIT | Averse, Hum & Tierce, Still Standing |
| [Lenis](https://github.com/darkroomengineering/lenis) | MIT | Averse |
| [opentype.js](https://opentype.js.org) | MIT | Still Standing, build script only, not shipped |
| Vite, TypeScript, Playwright | MIT, Apache 2.0, Apache 2.0 | Tooling, not shipped |

## 3D production
The bell foundry's headstock, clapper and frame were modelled in Blender 5.2 by script: `sites/hum-and-tierce/blender/parts.py`, with the editable `parts.blend` beside it. Every other model is generated in the browser by the site's own code, so there is no Blender file for it. If you publish the Blender script, its licence has to be compatible with the GPL; renders and models are not affected.

## Sound
All sound is synthesised in the browser. No recordings are used.

## Facts
Real-world facts come from `research/facts.md`, which lists a source for each. The brands, people and places on the sites are invented, except the five buildings, the scientists and the historical figures named there.
