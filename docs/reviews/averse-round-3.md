# Averse, round 3

**Total: 87.5 out of 100.** Of the 21 separate items carried over from round 2, 18 are fixed, two are partly fixed (reflections and the phone road), and one, a small worn patch, is still there. The site is close to its target of 90, not at it. One fault should be fixed before anyone sees it: on a phone, letting go after mending the umbrella throws you down the page to the claim ticket.

Reviewed 24 December 2026 at http://localhost:4170/averse/. I scored the site before opening the round 2 review (`blind-scores.txt`, also 87.5). Two things moved afterwards and cancelled out: a complaint about the Mending link was wrong, so usability gained half a point, and the road's stepped letter edges cost half a point under assets. Evidence is in `previews/wip/review-averse-3/`, and file names are relative to that folder. Captures are headless Chrome at a device scale of 2 unless noted.

## Score

| Criterion | Out of | Round 2 | Now | Why points came off |
|---|---|---|---|---|
| Art direction and composition | 20 | 17 | 18 | Colour reflections on puddles still look airbrushed. Every piece of copy sits on the same dark card |
| Originality and memorability | 15 | 14 | 14 | Close to full marks |
| Typography and hierarchy | 15 | 11 | 13 | All headings are correct now. The r of "ever" is still smudged, and rain streaks run over small body text |
| Motion and interaction | 15 | 13 | 13 | Spin, swap, tip-over and mending are excellent. The dry patch has a hard, cut-out edge, and your umbrella parks on the mending heading while you hold the button |
| Asset and 3D quality | 10 | 9 | 8 | The canopies and ticket are first class. The people are doll-like, their long shadows bend, and painted letters have stepped edges beside crisp canopies |
| Usability and function | 10 | 8 | 8.5 | The phone jump after mending |
| Responsive execution | 5 | 3 | 4.5 | Holds at every size checked. Small steps remain in the phone road |
| Performance and accessibility | 5 | 3 | 4.5 | 60 fps and good fallbacks. The no-WebGL ending doesn't match its words |
| Finishing details | 5 | 4 | 4 | The small items listed below |
| **Total** | **100** | **82** | **87.5** | |

My estimate is that fixing the phone jump alone brings it to about 88.5. Reaching 90 also needs better reflections and a softer edge on the dry patch.

## Fix before showing anyone

1. **On a phone, mending the umbrella throws you to the claim ticket.** 390x844 with touch. Hold "Press and hold to turn it back" until the umbrella snaps over, then let go: the page jumps 830 px down to "Leave it with us." and the mended umbrella is gone from view. It happened in three out of three tries, with holds of 1.5 to 3.2 seconds. The event trace shows why: the button is replaced by the "Get a claim ticket" link under the finger, and the release counts as a click on that link. Ignore that first click, or show the link only after the finger lifts. It does not happen with a mouse at 768, 1440 or 1470 wide.
   Evidence: `j-phone-held-1500.jpg`, then `j-phone-released-1500.jpg`. This is emulated touch, and a real phone may treat a long press differently, so check it on one.

## Can live with

| Problem | Viewport | Evidence |
|---|---|---|
| Colour reflections on puddles are soft blobs, some well away from their umbrella. Beside the red wreck they can read as a stain | 1440x900, 768x1024 | `a-hero-13-t44.jpg`, `f-768-0-ready.jpg`, `s/smudge.jpg` |
| The dry patch your umbrella leaves is a hard-edged disc, like a cut-out, most obvious on the wet road at mending. Probably a side effect of making shelter easier to see | 1470x690 | `f-1470-1-hover.jpg`, `s/native.jpg` |
| Painted letters have stepped edges beside crisp canopies, because the road is drawn at a lower resolution to hold 60 fps. You have to look closely | 1440x900, scale 2 | `b-crossing-0.jpg`, `s/zoom.jpg` |
| A worn patch still runs into the r of "ever" | 1440x900 | `b-crossing-0.jpg` |
| The people in the dry ending look like simple dolls beside the canopies, and their long shadows curve like skid marks | 1440x900 | `b-end.jpg` |
| Your own umbrella parks over "the bones." while you hold the mending button | 1470x690 | `f-1470-2-hold.jpg` |
| Without WebGL the ending says "Umbrellas down" on a wet, dark road with two umbrellas still open, then about a screen of bare cobbles | 390x844, 1440x900 with `?nogl`, scale 1 | `e-nogl-390-full.jpg`, `e-nogl-1440-full.jpg` |

## Round 2 items, one by one

### Defects that were open

| Round 2 defect | Now | Evidence |
|---|---|---|
| The card covers the feet of "the bones." on short windows | Fixed. The gap is 46 px at 1366x650, 44 px at 1280x640 and 52 px at 1470x746 | `s/l.jpg` |
| The comma of "Underneath," sits on the i of "machine" | Fixed at 390, 768, 1280, 1366, 1440 and 1470 wide, and without WebGL | `s/letters.jpg`, `s/native.jpg`, `s/l.jpg` |
| The tram rail erases the first i at 768 | Fixed. The rails now start below the heading | `s/native.jpg`, `c-768-making-0_45.jpg` |
| Empty slabs in the making section without WebGL | Fixed at 390 and 768 | `s/nogl390.jpg`, `s/nogl768.jpg` |
| The g of "Bring" is fused to the b of "bones" | Fixed. The letters are close but clearly separate | `s/native.jpg` |
| No crowd on the wordmark after 12 seconds | Fixed. A passer-by's umbrella was on the word in 9 of 11 samples between 8 and 60 seconds, and the name stayed readable. The phone hero also keeps moving | `s/hero2.jpg`, `s/n.jpg` |
| Rails painted over cards and their text | Fixed at 1440 and 1470 wide. Not rechecked at 1920 | `s/b1.jpg`, `s/c1470.jpg` |
| Your umbrella covers the frame | Fixed. With the pointer mid-screen it stood beside the frame in all three poses tried | `k-frame-1_6.jpg`, `k-frame-2_3.jpg`, `k-frame-3.jpg` |
| The rail runs through "Underneath," on phones | Fixed at 390. Not rechecked at 360 | `d-phone-03.jpg` |
| The phone road is drawn at 1x | Partly fixed. The source now allows up to 1.35x, and it looks better, with small steps still visible | `d-phone-00.jpg`, `s/zoom.jpg` |
| The Mending link lands with its button below the fold | Fixed at 1440x900 and 1470x690 | `k-kerb-mending.jpg`, `n-1470-kerb-mending.jpg` |
| "It stops" lands with "stops." cut off | Fixed. The whole word is in view | `k-kerb-after.jpg` |
| A worn patch runs into the r of "ever" | Still there | `b-crossing-0.jpg` |
| Dark number on navy cloth on the Crachin ticket | Fixed with a paper-coloured edge | `k-crachin.jpg` |
| Your shadow falls on the closing line | Fixed. Your figure stands clear of the card | `k-end-centre.jpg` |

### Improvements and polish

| Round 2 item | Now | Evidence |
|---|---|---|
| 1. Repair the layouts that break the words | Fixed, see above | |
| 2. Put people back on the hero | Fixed, see above | |
| 3. Clear the set for the product shot | Fixed. No rails behind the frame, and the steel stands out on darker stone | `b-making-1_6.jpg` |
| 4. Print the real umbrella on the ticket | Fixed. It has cloth, seams and beads of water, and the crook matches | `g-ticket.png` |
| 5. Make shelter visible in the hero | Fixed. The dry stones and whiter paint are easy to see. **New side effect:** the hard edge listed above | `a-hero-09-t22.jpg` |
| Keep the wreck's handle off the full stop | Fixed | `b-mending-0.jpg` |
| Fade or stretch reflections | Partly fixed. On asphalt they now break up with the texture. On puddles they are still blobs | `b-crossing-0.jpg`, `s/smudge.jpg` |

The other polish items (kerb links, the r, the phone road, the closing line) are in the defects table.

### Left over from round 1

| Item | Now | Evidence |
|---|---|---|
| Mending button and umbrella rarely in view together | Fixed when you arrive by the kerb link, at 1440x900 and 1470x690 | `n-1470-kerb-mending.jpg` |
| "It stops" link | Fixed | `k-kerb-after.jpg` |
| Reflections look like paint | Partly fixed | `s/smudge.jpg` |

## Checks

- **Frame rate:** 59 to 60 fps with a p95 of about 17 ms at seven stops, 1440x900 at scale 2, while holding the shared lock.
- **Robustness:** no console errors and no horizontal overflow in any run. Resizing from 1440 to 900 to 1920 wide recovered.
- **Reduced motion:** two hero frames 1.5 seconds apart were identical.
- **Ticket:** the download works, with initials, wood and canopy matching the choices.
- **House rules:** no em dash in the page, source or README.

## Limits

- The phone was emulated, not a real device.
- Sound was not listened to. Every browser was muted.
- Frame rate comes from headless Chrome, so I can't confirm the studio's figures for a real Chrome window.
