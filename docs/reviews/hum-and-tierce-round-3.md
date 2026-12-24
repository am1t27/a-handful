# Hum & Tierce, round 3 (final)

**Total: 89 out of 100.** One short of the target. Almost everything from round 2 is properly fixed: iron now meets bronze inside the bell, no text rests half faded, the phone hero is whole, and the tower comes home with a line of its own. Two things keep it from 90, both side effects of the round 2 fixes: a shared bell cuts off the very words it was sent for, and the new loam is mirrored down the middle.

**Build scored:** `index-C3Tf4RYX.js` with `index-CxMumko5.css`, built 24 December 2026, 05:31:26. The brief named 05:21:52 as final, but the site was rebuilt at 05:28:43 and at least twice more while I was starting. I scored the last one, which was still live when I finished at 05:43, and repeated on it whatever I had first seen on an earlier build.

Muted headless Chrome on an Apple M2. Evidence is in `previews/wip/review-hum-and-tierce-3/`; file names below are relative to it. Nothing was played aloud.

## Score

| Criterion | Out of | Round 2 | Now | Why points came off |
|---|---|---|---|---|
| Art direction and composition | 20 | 17 | 18 | The gift view crops its own message. In the middle of Loam a board hangs alone on a bare wall |
| Originality and memorability | 15 | 14 | 14 | Still like nothing else. The gift is a lovely idea that does not land yet |
| Typography and hierarchy | 15 | 13 | 13 | Superb faces. The hero headline flashes behind a shared bell; the first paint is still partly in a fallback serif |
| Motion and interaction | 15 | 13 | 14 | "Ring it" leaves the gift before the words have passed |
| Asset and 3D quality | 10 | 8 | 8 | Bronze, patina and timber are first class. The loam core is a mirror image with a seam |
| Usability and function | 10 | 8 | 9 | Everything works. The receiver cannot read the whole message without waiting about 14 seconds |
| Responsive execution | 5 | 4 | 4 | Good everywhere. The Steeple loses its crown on a phone; one tight spot in landscape |
| Performance and accessibility | 5 | 4 | 5 | 60 fps in the three places measured, clean consoles, keyboard strength now explained |
| Finishing details | 5 | 4 | 4 | The items below |
| **Total** | **100** | **85** | **89** | |

My score before opening the round 2 review was 88 (`first-scores.txt`). The one change since is motion, from 13 to 14, after checks I had not yet made: no half-faded text at 46 stops, no clapper through the wall on three shapes, no stall when ringing straight after drawing, and a proper end to the course.

## Fix before showing anyone

1. **A shared bell hides its message.** The panel says "Somebody had these words cast for you", and the bell says "Rung for". With "Rung for Ada, 1843" on a tall bell, the name is cut off by the curve for about the first four seconds, "Ada" is whole at about 8 seconds and "1843" at about 14. "Ring it" makes it worse: the view starts to leave after about two seconds, so anyone who presses it early never sees the end. Same on the phone. Open with the words centred and small enough to fit the visible face, or start the turn at once and faster, and do not leave until they have passed. 1440x900 and 390x844: `defect-link-words-cut.jpg`, `sheet-giftopen.jpg`, `sheet-giftopen390.jpg`, `sheet-gift.jpg`.
2. **The ordinary hero flashes on a shared link.** "Draw a bell. Then ring it." is there from the first paint, then lies across the bronze and fades, gone by about 0.7 seconds. It is the first thing the receiver sees. Never show it when the page opens as a gift. 1440x900: `defect-link-flash.jpg`; 390x844: `sheet-giftopen390.jpg`, second frame.
3. **The loam core is a mirror image.** Straw, stones and stains repeat left and right like an ink blot, almost a face, with a hard change of tone down the centre. It fills the left half of the screen from the end of Loam until the metal covers it. Turn the texture seam to the back, or offset one half. 1440x900 at ratio 2: `defect-loam-seam.jpg`; 1470x690: `w1470/2-pour-12.jpg`.

## Can live with

- **Loam, half way.** The core has gone and the second board hangs alone until its loam arrives, so the picture says less than the text. 1440x900: `r2/loam-48.jpg`.
- **Letting go of Waist or Shoulder.** The drawing refits itself, so the point you just placed slides away: 40 px across and 47 px down after a 70 px pull on Waist. While you hold it, it stays exactly under the pointer. 1440x900: `r2/08-follow.txt`; the held state is in `handle-Waist.jpg`.
- **Steeple on a phone.** The crown is cut by the top of the picture. 390x844: `r3/phone-steeple.jpg`.
- **Weight changes in the post.** The sender's page and drawing say 670 kg, the receiver's says 675 kg. `r2/svg.jpg`, `link-1440.jpg`.
- **Section label on the bronze.** "Tuning" sits on the Tierce line at 1440x900, and on phones the label covers part of the bell. `walk/3-tuning-50.jpg`, `w390/3-tuning-50.jpg`.
- **Tower, phone held sideways.** The heading touches the "Go Plain Bob" button. 844x390: `r2/land-4.jpg`.
- **First paint.** For about a third of a second the small text and the large G are in a fallback serif. 1440x900: `open/00.jpg`.
- **One word alone.** "note." drops to its own line under the verdict on the opening screen. 1440x900: `hero-1440.jpg`.

## Round 2 items

| Round 2 item | State | What I saw |
|---|---|---|
| Clapper through the bell | Fixed | Stays inside and rests on the wall for about four frames, about 160 ms after release. Dinner gong and Steeple are clean too (`sheet-pull.jpg`, `sheet-hits.jpg`, `sheet-gong.jpg`) |
| Text resting half faded | Fixed | 46 stops at 1470x690, none half faded (`r3/fade.txt`) |
| Loam: second board and slab pop in | Fixed | The board comes down as the core sinks, and the loam grows from its edge (`sheet-r3a.jpg`) |
| Loam: weak material | Partly, with a new fault | Straw, stones and board grain are far better. The core is now mirrored, with a seam |
| Phone hero cut by the centre line | Fixed | Copy sits on plain paper at 360, 390 and 768 (`sheet-phones.jpg`) |
| "flat" or "sharp" covered on low bells | Fixed | `r3/phone-flat.jpg` |
| Inscription: second word hard to read | Fixed | Both words are bright (`walk/6-commission-50.jpg`) |
| Inscription: long line still while typing | Fixed | It turns within about four seconds, with the cursor still in the field (`sheet-r3a.jpg`, third row) |
| Shared link says nothing | Partly, with new faults | It has its own opening now, and it is the right idea. See 1 and 2 above |
| Tower: bell numbers | Fixed | Numbered, and lit as they sound (`tower-ringing.jpg`) |
| Tower: line ahead of its dot, plate over the tenor | Fixed | `tower-ringing.jpg` |
| Tower: paper cuts the tenor at 1470x690 | Not settled | At rest the clapper tip still meets the paper (`w1470/4-tower-50.jpg`). I did not ring it at that size |
| Tower: course ends without a word | Fixed | "Sixty rows, and home", with the blue line to download (`final/course-end.jpg`). I did not open that file |
| Weather: button touches the years | Fixed | `w1470/5-weather-50.jpg` |
| Pour: hole in the column | Fixed | The late paragraph is last (`walk/2-pour-50.jpg`) |
| First strike drops frames | Mostly fixed | One of three fresh pages lost 223 ms, nearly all before the press landed; the others 44 and 54 ms (`r3/first.txt`) |
| Ringing straight after drawing | Fixed | No gap above 41 ms, against 100 to 140 before (`r3/draw.txt`) |
| Resizing loses the chapter | Fixed | Tuning and Weather hold their place through five sizes (`r3/resize.txt`) |
| Landscape phone collapses | Fixed | A calm version with presets and Strike, which tells you to turn the phone to draw (`r2/land-0.jpg`) |
| Keyboard: hard strike is a secret | Fixed | "Hold Shift to strike hard" is on the page |
| Empty beats round the tower | Mostly fixed | The bells now hand over (`walk/3-tuning-zz.jpg`, `walk/4-tower-zz.jpg`) |
| Unsupported letters vanish silently | Fixed | "There is no blackletter for that, so it was left out." |
| Placeholder contrast | Fixed | Full ink colour at 0.86 |
| Copy: "go back on", and what Lip does | Fixed | Both rewritten |
| Fallback serif on first paint | Partly | Headline fixed, small text and the G not (`open/00.jpg`) |

## The three take-aways

- **Sound.** The True bell file is 10.8 s, 48 kHz stereo, peak 0.89, with no clipping. Its partials are within 1 Hz of the page (195.9, 391.3, 469.7, 588.5 and 784.2 Hz). It falls about 25 dB in the first three seconds and dies away to silence. Nobody has listened to it.
- **Drawing.** Valid, A4, with the lettering, dimensions, note and partials on it. Good enough to frame (`r2/svg.jpg`).
- **Link.** Brings back the same outline, note and words. See the faults above.

**Speed.** 60 fps, p95 17 ms, in the hero, the pour and the ringing tower at 1440x900, ratio 1. Consoles were clean in every run that logged them, and nothing overflowed sideways at the sizes I checked for it.

**Not tested.** Real phones, Safari, Firefox, and the sound by ear.
