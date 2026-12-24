# Averse, umbrella makers

Averse is French for a downpour, and English for not wanting one. The brand makes eight-rib umbrellas and mends them.

**In one sentence:** the whole site is a wet street seen from directly above, and your cursor is an umbrella.

Reference: the opening titles of The Umbrellas of Cherbourg (1964), an overhead shot of coloured umbrellas crossing wet cobbles. Borrow the crossing diagonals, the emptiness between canopies, and that people read as people only through how they walk.

## The world
- A continuous street seen straight down. Page scroll walks you along it. The ground moves 1:1 with the document so real HTML text sits on the road as if painted.
- **Layering trick:** canvas A (ground: cobbles, puddles, ripples, reflections) behind the DOM; the DOM text; canvas B (umbrellas, their shadows, rain, splashes; transparent, `pointer-events: none`) in front. Umbrellas and shadows really pass over live, selectable text. Give painted text a worn-paint mask that follows the cobble joints so it belongs to the stone.
- Ground: a fragment shader over CC0 Poly Haven textures (cobblestone, asphalt, paving slabs; 1k or 2k, webp). Wetness, puddles that gather in low joints, ripple rings where drops land, a blurred sky reflection, and soft coloured reflections of the canopies above. The road changes as you walk: cobbles, a zebra crossing, tram rails, a cast-iron manhole cover carrying the brand mark, a gutter with a drain, paving slabs, a doorway mat.
- Umbrellas: real 3D geometry, eight gores with fabric tension between ribs, scalloped edge, seams, stitching, ferrule, wet sheen. Eight-panel colour variations including one two-tone and one patterned. Slight perspective so canopies near the edge show a little side. Under each edge: shoes stepping out alternately, sometimes a dog, a bag, a bicycle wheel. This detail sells the whole idea, get it right.
- Crowd: 14 to 40 people by viewport, with destinations, different speeds, gentle avoidance, and they step around you.
- Rain falls away from the camera (towards the ground, converging slightly to the vanishing point), lands, ripples. It bounces off canopies.

## Signature interaction
Your cursor is an umbrella. It shelters whatever is under it (no drops land there, the ripple stops, painted text dries slightly). Flick or press and turn to spin it: water flies off the rim tangentially and lands as a ring of splashes. On touch: your umbrella walks with you in the lower third, drag it by its canopy only, page scroll stays native.

**From above you cannot see the product's inside**, so there must be one moment that shows it: in the making section, an umbrella tips over toward the camera and turns inside out to reveal eight ribs, stretchers, runner, shaft and a chestnut crook handle. This is the hero product shot, so spend asset effort here (Blender for the handle and frame, GLB, baked occlusion).

## Page
1. **Arrival.** AVERSE in giant road lettering, partly covered by crossing umbrellas. "Umbrellas for people who would rather not." Primary action: choose a canopy.
2. **The crossing.** Zebra stripes. "The rain only ever sees the top of you. That is the side we design."
3. **Making.** The tip-over and the frame. Scroll scrubs it open: ribs, stretchers, runner locks with a click. Short accurate craft facts from `research/facts.md`.
4. **Canopies.** Six open umbrellas standing on a square, seen from above, each named for a kind of rain. Pick one and it swaps with yours: the crowd's colours stay, you now carry that one for the rest of the page.
5. **Mending.** A blown-out umbrella in the gutter. Press and hold to turn it right side out. "We mend any umbrella we made. Bring the bones."
6. **Claim ticket.** Choose canopy, handle wood, up to three initials; get a cloakroom ticket drawn on canvas with your umbrella from above, download as PNG. No fake order form.
7. **It stops.** Rain thins, light turns, the street dries in patches, umbrellas close one after another, and for the first time you see hats, hair, a bald spot, a child looking up. Closing line and footer.

## Design
- Type: Barlow Condensed stretched vertically about 1.8 to 2.2 times for painted lettering (road markings are elongated for drivers, so from above they look strangely tall). Barlow for text. Nothing else.
- Colour: wet slate blue-greys for the world; road-paint white; canopies rouge #d3212c, rose #f0a6b4, moutarde #e7a613, canard #0f7078, encre #23305e, menthe #a9d3c0. Colour belongs to umbrellas only. The interface never uses it except your current canopy.
- Navigation: a strip of kerb down one side with your umbrella as the marker.
- Sound: rain on canopy, muffled when you are sheltered. Off until asked.
- Must not look like: a night scene, a moody dark site, generic rain on glass.
