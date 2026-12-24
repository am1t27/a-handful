# Oatway

A regional transit agency whose chief planner is a slime mould. Put down oats, it plans the railway, you publish the map.

    npm run build -w sites/oatway     # from the project root
    node tools/serve.mjs              # then http://localhost:4170/oatway/

## How it works

**The planner** (`src/model/network.ts`). An adaptive tube network after Tero et al. 2010, on a jittered lattice of about 1,500 nodes: flux `Q = D (p_i - p_j) / L`, and `dD/dt = |Q|^g / (1 + |Q|^g) - D`, with a random pair of oats as source and sink at every step, `g = 1.8` and `I0` starting at 2 as in the paper. What survives is cleaned into a graph, tightened, and given a little waver. A layout that comes out too sparse or too dense is planned again with another `I0`, always in the same order, so the same oats and seed give the same railway. Light multiplies the length of a tube and makes it decay sooner. An objection continues from the tubes already there.

**The search** (`src/model/explore.ts`). A shortest-path tree spreads from the depot over uneven ground. Each vein is as wide as the area it feeds. This part is drawn to look right; it is not from the paper.

**The body** (`src/gl/`). Raw WebGL2, one context for every dish. Each vein is a line segment convolved with a Gaussian, written analytically and summed into half-float textures, so joints do not bead and junctions web together. Fine veins and tubes are summed apart. The sum gives a height, and the height is shaded: pigment over light from below, ochre where the surface turns away, a window reflected in the wet, a shadow on the gel.

**Proportions.** A plan is always made in fixed proportions (wide, square or tall, chosen when the first oats go down) and then fitted to the window, so resizing never changes the railway or its figures.

**The lines** (`src/model/lines.ts`). The network is cut into lines a passenger could ride: each is one continuous run between two stations, or one loop. Runs are joined where they carry straight on. No line splits, and none ends at a junction without a name; where that would happen it shares the neighbouring track as far as the next station, and the two are drawn side by side.

**The map** (`src/model/metro.ts`). Solved once, on a square grid, by simulated annealing. Every link uses horizontal, vertical and 45 degree strokes only. Crossings, crowding, sharp joins and disagreement with the dish cost points. That one layout is scaled to the dish, the poster and the PNG; only names and line plates are placed again for each. It is solved for a dish of standard size, so the window has no say in it. The poster is cut to the height the plan needs, and carries a small picture of the living network, drawn by the same renderer. The living tubes are resampled on to the published paths and moved there, then the vector map takes over.

**Objections.** The Objections dish shows the network from Plan. Oats and lamps have one plan wherever they are shown: the worker keeps each answer, so taking a lamp back returns exactly the plan there was before it. The new map can be published from there, and the poster and timetable follow every objection. The last scene dries out the same railway, with its names.

**Loading.** The hero's two networks (wide and tall) are planned beforehand by `scripts/hero-net.ts` and kept in `src/hero-net.json`; it has to be run again after changing `HERO` in `src/content.ts`. The page draws the hero flat on a 2D canvas first, compiles the shaders in the background, then lights the same veins. Other dishes are planned in two web workers, when they are about a screen away or once the page is idle. `window.__ready` turns true when the GPU has finished the first lit frame.

## Figures on the page

- Track: total length of the plan. The longer side of the planning frame counts as 17 cm, after the panel width in the study.
- Times the shortest tree between stations: track divided by the straight-line minimum spanning tree of the same stations.
- Journeys: mean, over all pairs of stations, of track distance divided by straight distance. This is not the study's "transport efficiency".
- Links that can be cut: tried one at a time, checking that every station is still connected.
- Timetable: track distance from the depot, rounded to a millimetre as printed, divided by the chosen growth rate.

## Controls

Press to place, drag to move, press an oat to rename or remove it. By keyboard: "Add a station for me", then arrow keys (Shift for bigger steps), Enter to rename, Delete to remove. With the Lamp tool on, a list and a button beside it do what holding the lamp does; Objections has the same pair. Every lamp leaves a marker, which is a button that takes that lamp back. By touch, an oat has to be held for a moment before it lifts, and the lamp before it lights, so a swipe always scrolls. Pressing the opening dish puts down an oat there too. The dish holds 16 stations, 12 on a phone.

URL options: `?preset=bay|valley|tokyo`, `?seed=<n>`, `?freeze` (settled still, no motion), `?nogl`.

Turning a tablet or resizing the window rebuilds the opening dish from the network made for that shape, with any oats a visitor put on it.

Reduced motion shows a settled still for each state. Without WebGL2 or half-float targets the same plan is inked on a 2D canvas.

## Tests

    node sites/oatway/test/network.ts 0 50    # first layout, how many
    node sites/oatway/test/metro.ts 0 50      # also accepts a path for an SVG contact sheet

## Sources

- Tero et al., "Rules for biologically inspired adaptive network design", Science 327:439 (2010), https://doi.org/10.1126/science.1177894 : the planning rule, 36 food sources, 17 cm panel, 26 h, and the comparison table.
- Growth rate, 0.1 to a few cm per hour: https://pmc.ncbi.nlm.nih.gov/articles/PMC6817824
- Dormancy as a sclerotium, months to years: https://link.springer.com/protocol/10.1007/978-1-0716-2172-1_3
- The Tokyo preset uses approximate positions for 16 places. It is not the study's set of 36.
- Oatway, its lines and the other station names are fictional.

## Licences

Atkinson Hyperlegible Next: SIL Open Font License 1.1, through `@fontsource-variable`. The code and shaders were written for this site. No images, models or sounds are used.
