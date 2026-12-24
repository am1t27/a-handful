# Averse, round 2

**Total: 82 out of 100.** The name is painted correctly now and nearly every round 1 fault is gone. What holds it back is line spacing: two of the big painted headings run into themselves at every size checked, and on short laptop windows a card cuts the feet off one of them. Without WebGL, the making section also falls apart on phones and tablets.

Reviewed 24 December 2026 at http://localhost:4170/averse/. I looked at the site and wrote down scores (84) before opening the round 1 review; the notes are in `scores-before-round-1.txt`. The later tests, at short windows, over a full minute on the hero and without WebGL on a phone, took it to 82. Captures are headless Chrome on an Apple M2, at a device scale of 2 unless noted. All evidence is in `previews/wip/review-averse-2/`, and file names below are relative to that folder.

## Score

| Criterion | Out of | Score | Why points came off |
|---|---|---|---|
| Art direction and composition | 20 | 17 | The hero loses its crowd after about ten seconds. The product shot shares grey stone with grey tram rails. Colour reflections still read as airbrush |
| Originality and memorability | 15 | 14 | Close to full marks. Sheltering, the promise of the premise, is hard to see in the hero |
| Typography and hierarchy | 15 | 11 | The comma of "Underneath," lands on the i of "machine", the g of "Bring" is welded to the b of "bones", and tram rails cross letters and body text |
| Motion and interaction | 15 | 13 | Excellent scrub, swap, spin and ending. Your own umbrella sits on the product while you study it |
| Asset and 3D quality | 10 | 9 | Canopies, beads, dog, frame and crook are first class. The ticket umbrella is flat vector art and the people are still simple |
| Usability and function | 10 | 8 | Everything works. The rail link to Mending lands with its button below the fold |
| Responsive execution | 5 | 3 | The mending card covers its heading on short windows, a rail erases a letter on tablets, and the phone road is drawn at 1x |
| Performance and accessibility | 5 | 3 | 60 fps when the machine was quiet, strong keyboard and reduced motion support, but the no-WebGL version is broken at 900 px and narrower |
| Finishing details | 5 | 4 | See the defect list |
| **Total** | **100** | **82** | |

My estimate: improvement 1 alone brings it to about 87. All five bring it to around 90.

## The painted headings, letter by letter

Read with the crowd hidden, at 1440x900 (`e-head-*.jpg`), then again at the other sizes.

| Heading | Result |
|---|---|
| AVERSE | Correct and complete at 390, 360, 768, 900, 1280, 1366, 1440, 1470, 1920 and 2560 wide |
| The rain only ever sees the top of you. That is the side we design. | Correct, with one weak letter: at 1440x900 a worn patch joins the arm of the r in "ever", and at a glance it reads "eve" with a smudge (`s/z-e.jpg`, top). It is clean at 1280x800. The tails of y, p and g run out of the stripe into the asphalt, which is how a stencil would look |
| Underneath, it is a machine. | **Wrong.** The tail of the comma ends where the dot of the i in "machine" should be. It reads as a comma with a ball on it, above a dotless i (`s/z-comma.jpg`). Same at 390, 768, 1280, 1470 and 1920 |
| the same heading at 768x1024 | **Wrong.** The tram rail runs over the first i, so it reads "t is a machine." (`c-768-making--0_15.jpg`). On phones the rail runs through the U and between "it" and "is" (`c-390-making--0_15.jpg`, `c-360-making--0_15.jpg`) |
| Six kinds of rain | Correct |
| Bring the bones. | **Wrong.** The tail of the g is fused to the top of the b (`s/z-bring.jpg`). Same at every size I looked at, and in the no-WebGL version |
| Leave it with us. | Correct |
| Then it stops. | Correct, with the full tail on the p |

## 1. What looks generic or machine-made?

- **The ticket.** The umbrella on it is a flat drawing with straight gradients, beside a street where every canopy has cloth, seams and beads of water (`b-ticket-1.jpg`, `ticket.png`). It is the one thing people take away, and it looks like clip art of the product.
- **Colour reflections.** They are still soft airbrushed patches. Now that the crowd keeps off the words, several have no visible owner: pink and red smudges on an empty road (`g-crowd-arrival-2.jpg`, `h-hero-1440-9.jpg`).
- **The dark card.** It has become a believable tar patch with cracks and a torn edge, which is a real improvement, but it still carries every piece of copy on the page.

## 2. What weakens the composition?

- **The hero empties.** The opening frame is superb. I then left the pointer alone for a minute. From about 12 seconds on, in all eight remaining samples, nobody crosses the word: one or two canopies touch the edges and your own sits below (`h-hero-1440-2.jpg` to `h-hero-1440-9.jpg`, same pattern in `h-hero-1470-*.jpg`). The brief asks for a name partly covered by crossing umbrellas. This is a side effect of giving headings right of way.
- **Tram rails run through things.** They are painted over the tar cards and their text ("bent at one", "this is the" in `s/z-wood.jpg`; "Eight ribs" in `a-making-1_5.jpg`), over the headings on small screens, and directly behind the shaft in the stretcher pose, at nearly the same angle and the same grey (`a-making-2_2.jpg`).
- **Your umbrella blocks the product.** It steps aside for cards but not for the frame, so a pointer resting mid-screen hides ribs in three of the four poses (`a-making-1_5.jpg`, `a-making-2_2.jpg`, `a-making-2_9.jpg`, `g-ribs.jpg`).

## 3. Which interactions feel unnecessary?

None now. Spinning earns its place because it really dries the canopy: the beads thin out and are gone within a second or two, and the cloth is still clean just after you let go (`f-spin-10.jpg`, `f-spin-25.jpg`, `f-spin-end.jpg`). Undoing the repair has been removed, which was right.

## 4. Which details feel unfinished?

- The mending card on short windows (first defect below).
- At rest at the bottom of the page, a central pointer puts your closed umbrella and shadow on the closing line "Umbrellas down." (`a-end.jpg`).
- The Crachin ticket prints near-black numerals over navy cloth (`ticket.png`).
- The handle of the wreck touches the full stop of "bones." at 1440x900 (`s/z-bring.jpg`).

## 5. What would an experienced studio improve?

They would set the type by hand. Stretched lettering needs its own line spacing, and someone should have looked at each pair of lines. They would then direct the crowd over the hero in place of only keeping it away, so there is always exactly one umbrella on the name. And they would clear the set for the product: no rails, no visitor, slightly darker stone.

## 6. What is the single most memorable element?

Still the moment the rain stops and the umbrellas come down. It is better than in round 1: long shadows, hats, a child looking straight up at you, and your own figure holding the closed umbrella you chose (`a-after-1.jpg`, `a-end.jpg`, `s/z2.jpg`).

## 7. The five highest-impact improvements, in order

These are the ones that would really lift the site towards 90.

1. **Repair the layouts that break the words.** Four small jobs, all in the type and layout. The trials are mine, injected into the page, not the site.
   - **Line spacing.** `.line + .line` in `style.css` has a top margin of `var(--size) * .17`. For `#making` and `#mending` only, use `var(--size) * .23 * var(--k)`, which follows the letter stretch. Both collisions disappeared at 360, 390, 768, 1440 and 1470 wide (`i-fix-make-*.jpg`, `i-fix-mend-*.jpg`). On short windows the lower line then meets the parked red umbrella at the feet of "machine." (`h-fix-make-1470x746.jpg`, `h-fix-make-1366x650.jpg`), so start that umbrella lower by the same amount.
   - **The mending card.** Put `#mending h2` and `#mending .copy` in normal flow. With 16svh above, 7svh between and 12svh below, the card cleared the heading by 53 px at 1470x746 and 45 px at 1366x650 (`h-fix-mend-*.jpg`). Do this together with the line spacing: more space alone pushes the heading further under the card (`i-fix-mend-1470.jpg`).
   - **The tram rails.** Start them below "it is a machine.", draw the tar patches over them, and bend them away from the shaft in the stretcher pose.
   - **No WebGL at 900 px and narrower.** The phone rules give `.facts` a top of 150svh and a height of 400svh, and `.nogl .facts` never resets them. Adding `top: auto; left: auto; right: auto; height: auto` to it brought the cards back to 128 to 200 px high, directly under the umbrella and clear of the next heading (`j-nogl-fix-390.jpg`, `j-nogl-fix-768.jpg`).
2. **Put people back on the hero, one at a time.** Keep the rule that protects the words, but add a cue: when nobody has been on the wordmark for about two seconds, send one person across it on a diagonal from just outside the window, alternating sides. Keep three or four more in the free areas: the top edge, the lower right and the left margin. `density` for the arrival is .26 in `crowd.ts`, and the heading rule then removes most of those.
3. **Clear the set for the product shot.** Make your umbrella step out of the frame's circle as it already does for cards (the crowd uses `crowd.big` for this). With the rails moved as in improvement 1, darken the stone a little under the bare frame so grey steel stands out.
4. **Print the real umbrella on the ticket.** Render the chosen canopy from above with the existing 3D model into the ticket canvas, beads included, with the crook to match. Move the number clear of the cloth or give it a paper-coloured edge so it reads on Crachin.
5. **Make shelter visible in the hero.** After seven seconds standing still over the E, the dry patch left behind is barely noticeable (`f-herodry.jpg`). On wetter stone near the end it is lovely: whiter paint, clear joints, no film (`e-dry-2.jpg`). Bring that strength to the first screen by starting your umbrella over a puddle, clearing the film within about two seconds, and letting the patch last five or six.

## Small polish

- Offset two links in the kerb navigation: Mending, so its button is in view on arrival (`e-kerb-done.jpg`), and "It stops", a little further than now, so the whole of "stops." is in view (`g-land-after.jpg`).
- Keep the worn patch off the r of "ever" at 1440x900.
- Draw the phone road sharper. It renders at 1x CSS pixels (390 px wide) on a 3x screen, so paint edges look stepped beside crisp canopies (`s/q.jpg`). Try 1.5 on a real phone and watch the frame rate.
- Fade reflections out when their umbrella leaves the window, or stretch them along the wet joints.
- Keep the visitor's figure and shadow off the closing line, as is done for cards elsewhere.
- Move the wreck a few pixels right so the handle clears the full stop.

## Leave these alone

The canopies and their beads, the spin, the tip-over and its scrub, the crook, the closing of the red umbrella into a passer-by, the canopy swap, the ending, the no-WebGL version on wide screens, the first paint, the copy, and the right of way on every heading except the hero. More work on any of these is more likely to cost something than to add to it.

## Round 1 defects, checked one by one

| Round 1 defect | Now | Evidence |
|---|---|---|
| Wordmark clipped, reads AVFRSF | Fixed at all eleven sizes looked at | `a-load-1500.jpg`, `c-1920-hero.jpg`, `g-hero-2560x1300.jpg` |
| "stops." without its descender | Fixed | `a-after-0_5.jpg`, `d-red-after-1.jpg` |
| Headings unreadable under the crowd | Fixed in five headings over about 22 seconds each. **New problem:** the hero is now deserted | `s/h1.jpg`, `s/l1.jpg` |
| Phone frame, stick and label drawn over the fact text | Fixed | `s/p390a.jpg`, `s/p390b.jpg` |
| Swiping up from your own canopy does not scroll | Fixed: 375 px from the canopy, and a sideways drag still carries it | `f-touch-drag.jpg` |
| Changing your mind during a swap is ignored | Fixed: Giboulée then Grain 0.2 s later gives Grain, on screen and in the status text | `g-swapback.jpg` |
| Held Enter flips the mend back and forth | Fixed: 20 repeats, one repair | `g-heldenter.jpg` |
| Tabbing to the mending button hides the umbrella | Fixed | `d-key-mend.jpg` |
| Button and umbrella rarely in view together | Little changed: from their positions, both are fully in view for about 290 px of scroll at 1440x900. Round 1 estimated 250 | `a-mending-0_25.jpg`, `b-mend-hover.jpg` |
| Blank first screen on a slow connection | Fixed: name, copy and cobbles at 0.6 s on 10 Mbit/s, the living street from about 3 s | `g-cold-600.jpg`, `g-cold-3000.jpg` |
| Crook covers "One piece of wood" at 900x700 | Fixed | `g-wood-900.jpg` |
| Copy slab overlaps the wordmark in short windows | Fixed for the wordmark. The same fault is still there on "the bones." | `g-hero-1366x650.jpg`, `g-mend-1366x650.jpg` |
| Crowd cuts through the closing hero umbrella | Not seen at 12 stops | `s/h2.jpg` |
| Crowd covers the fact cards | Not seen | `s/m2.jpg`, `s/h2.jpg` |
| Your umbrella looks like others in the crowd | Fixed: no twin in any frame I checked | `g-own-pink.jpg`, `g-own-pink-2.jpg` |
| Weak caption contrast | Fixed: about 5.5:1 to 6.2:1 measured from pixels. The brightest specks behind "Bruine" drop to about 3.5:1 | `f-caption-bg.jpg` |
| Confirmation covered by your own umbrella | Fixed | `b-ticket-2.jpg` |
| Stale ticket confirmation | Fixed: it clears when a choice changes | `g-ticket-stale.jpg` |
| Keyboard hint shown on phones | Fixed | `c-390-mending-0_4.jpg` |
| Untranslated colour names for screen readers | Fixed: "teal with a white band", "mint" | Status text |
| Small touch targets | Fixed: 44 px or more in height everywhere measured | Measured |
| Ten tab stops before the first action | Fixed: "Choose a canopy" is the second stop. The street navigation now comes last | `d-key-2.jpg` |
| "It stops" link lands with the heading half below the fold | Partly fixed: "Then it" is whole, but nearly half of "stops." is still below the fold | `g-land-after.jpg` |
| Frame without a shadow, round ribs, faceted crook, collar on a "single stick" | All fixed | `s/k.jpg` |
| Puddles as grey film, reflections as paint | Partly fixed: puddles are better, reflections are not | `g-crowd-arrival-2.jpg` |

## Defects open now

Severity: A breaks the message or a function, B is clearly visible, C is polish.

| | Defect | Where | Evidence |
|---|---|---|---|
| A | The tar card covers the feet of "the bones.". At 1366x650 about a quarter of the letter height is lost and it reads "the hones" | 1366x650, 1280x640, 1470x746, 1440x760 | `g-mend-1366x650.jpg`, `g-mend-1280x640.jpg`, `s/z-1470m.jpg`, `g-mend-1440x760.jpg` |
| A | The comma of "Underneath," sits on the i of "machine" | Every size checked, and no WebGL | `s/z-comma.jpg`, `s/ng.jpg` |
| A | The tram rail erases the first i of "it is a machine." | 768x1024 | `c-768-making--0_15.jpg` |
| A | Without WebGL, the four facts become empty slabs of about 800 to 1000 px each after a screen or more of bare road. The last one covers "Six kinds of rain", and its own text lies under the canopies. Probably a side effect of rebuilding the phone making section | 390x844, 768x1024 with `?nogl` | `s/y1.jpg`, `s/y4.jpg`, `d-nogl-390-full.jpg` |
| B | The g of "Bring" is fused to the b of "bones" | Every size checked, and no WebGL | `s/z-bring.jpg` |
| B | No crowd on the wordmark after about 12 seconds | 1440x900, 1470x746 | `s/l1.jpg` |
| B | Rails painted over tar cards and their text | 1440x900, 1920x1080 | `s/z-wood.jpg`, `c-1920-making-3_8.jpg` |
| B | Your umbrella covers the frame | 1440x900 | `a-making-2_2.jpg`, `g-ribs.jpg` |
| B | The rail runs through "Underneath," | 390x844, 360x800 | `c-390-making--0_15.jpg` |
| B | Phone road drawn at 1x | 390x844, 360x800 | `s/q.jpg` |
| C | The Mending link lands with the button below the fold | 1440x900 | `e-kerb-done.jpg` |
| C | "It stops" lands with nearly half of "stops." below the fold | 1440x900 | `g-land-after.jpg` |
| C | A worn patch runs into the r of "ever" | 1440x900 | `s/z-e.jpg` |
| C | Dark number on navy cloth | Crachin ticket | `ticket.png` |
| C | Your shadow falls on the closing line | 1440x900 | `a-end.jpg` |

## Facts, house rules and robustness

- **Facts:** Samuel Fox, 1852, the Paragon, the U section, the runner and its spring, one-piece sticks, chestnut, malacca and whangee all agree with section 5 of `research/facts.md`. The meanings of the French rain words are still not in that file. They match ordinary French as I know it.
- **House rules:** no em dash in the built page, the source or the README. No eyebrows, counters, middle dots or arrow glyphs. The only uppercase rule is on the initials field, where it belongs.
- **Reduced motion:** two hero frames two seconds apart were identical, and the crowd is placed off the letters (`d-red-hero.jpg`).
- **No WebGL:** complete and designed at 1440x900 (`d-nogl-1440-full.jpg`), apart from the two heading collisions. Broken at 390 and 768 wide, see the defect list.
- **Breaking it:** resizing in the middle of the tip-over keeps the place and comes back to the same pose (`i-rs-0.jpg`, `i-rs-820.jpg`, `i-rs-back.jpg`). A violent scroll both ways showed no bare edge in any of 229 video frames. Six rapid canopy picks and repeated sound clicks recovered. No console errors in any run and no horizontal overflow at the six sizes measured from 360 to 1920 wide.

## Limits of this review

- **Frame rate:** my first pass, with the machine fairly quiet, held 60 fps with a p95 of about 17 ms at seven places at 1440x900 and device scale 2. Later passes at 1470x746, while other Chrome windows were using the GPU, ranged from 22 to 60 with no pattern (scale 1 was sometimes slower than scale 2). I can't separate the site from its neighbours there, so I didn't mark it down for those numbers.
- **Phone numbers** come from an emulated phone on the M2, not a real device.
- **Sound** was not listened to. I only checked that the button changes state.
- Four stills taken in the middle of a scroll (`d-fast-1.jpg`, `d-fast-2.jpg`, `d-kerb-mending.jpg`, `d-kerb-hover.jpg`) show a grey band at an edge, with the fixed navigation shifted too. The video of the same kind of scroll and the settled stills do not have it, so it is a capture fault.
