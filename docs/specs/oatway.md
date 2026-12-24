# Oatway, a railway planned by slime mould

A regional transit agency whose chief planner is a Physarum polycephalum. Played completely straight, in the voice of a competent public body.

**In one sentence:** drop oats on the dish, a slime mould plans the railway, and you publish it as a transit map.

Real basis: Tero et al., Science 2010, in which slime mould linked 36 food sources laid out like the cities around Tokyo into a network comparable to the real rail system. Facts and numbers in `research/facts.md`. Similar toys exist (click to drop food, Tokyo preset). Ours wins through the agency, the finish of the organism, and the moment the living network straightens into a published map.

## Signature interaction
1. Place stations (oat flakes) on the dish. They get plausible names. Drag to move, press again to remove.
2. The mould grows from the depot, floods, finds the oats, then withdraws to a few strong tubes. It must read as a network within about six seconds, never as noise. Pre-warm the hero so the first frame is already a grown network.
3. **Publish.** The tubes straighten into 45 and 90 degree lines, take line colours, and stations become ticks and interchanges. The best four seconds on the site. Reversible.
4. **Object.** Slime mould avoids light. Press and hold to shine a lamp on a line you do not want: the mould withdraws and replans around it. Objections are made with a lamp.

## Making it work
- Visual organism: GPU agents (Jones 2010) with ping-pong textures, tuned for stable transport networks, plus shading as a wet raised body: height from trail, normals, soft specular, darker ochre edges, a slight shadow on the agar, visible pulsing flow along tubes (shuttle streaming). Half-float fallback; if float targets are missing, a CPU or precomputed fallback.
- Network extraction: read the trail back at low resolution, run shortest paths between stations over a cost of 1 / (trail + epsilon), merge shared segments into a graph, simplify, then solve an octilinear layout for the published map (small least-squares or snapping; hand-tuned is fine). Show only figures you really compute: total length, average detour, how many single cuts the network survives, against a minimum spanning tree of the same stations.
- A deterministic seeded graph model may guide the agents so results are reliably good. The visitor should never see an ugly network.

## Page
1. **The dish.** Full-bleed living network with stations, black sign band across the top (Vignelli-era signs had a black band where they hung from the ceiling). Headline in the agency's voice, for example "Our chief planner has no brain. The trains run on time."
2. **Service today.** Plain status lines, dry: good service, one line dormant until it is damp again.
3. **Plan a line.** The interactive dish, full height, with a small honest toolbar: place, remove, lamp, publish, clear, three presets (a bay, a valley, the region around Tokyo).
4. **How it decides.** Explain exploration, reinforcement and pruning with three small live dishes, not icons. Cite the paper.
5. **Timetable.** Journey times at the true growth rate of slime mould, in hours. A real table.
6. **Objections.** The lamp.
7. **Take the map.** PNG of the published map with your station names, date and legend.
8. **Dormancy.** The dish dries, the mould becomes a hard crust and waits. Footer. Any touch wets it again.

## Design
- Pale cool agar (#dde4e3 or so, not cream), mould yellow #f6c500 with ochre depth, black and white signs. Line colours (transit red, blue, green, violet) appear only on published maps. The yellow must read strongly at thumbnail size: rely on ochre edges, shadow and relief.
- Type: Atkinson Hyperlegible Next only. Signage scale: large, tight, left aligned on black bands. No uppercase tracking.
- Navigation: a line diagram in the black band, stops named for sections, the mould's yellow filling the line as you move.
- Do not add a dashboard. Do not use rounded cards. The dish is round only where a petri dish would be; the main one bleeds off the frame.
- Humour comes from being exact.
