# Beaufort, round 3

**Total: 88 out of 100.** The first screen now works, force 11 is a proper plate, and the upright versions of forces 3, 9 and 10 can be read, though two letters on force 3 still touch. It is two points short of the target, mostly because the barb rail still sits on top of the big letters, and on a phone it hides some of them.

Reviewed 24 December 2026 at http://localhost:4170/beaufort/. The site was rebuilt at 03:31:55, while I was looking (plates 0, 3 and 11, and the stylesheet). I set the earlier desktop captures aside and took them again. Everything below is from the later build, `index-CElCte9u.js`. Captures are headless Chrome on an Apple M2 at a device scale factor of 2, phones are emulated, and Chrome was muted, so I have not judged the sound. I did not repeat the keyboard, reduced motion or 1920x1080 checks. Evidence is in `previews/wip/review-beaufort-3/`, and file names are relative to that folder.

I scored the site before I opened round 2 (`first-impression.txt`) and had 87. The desktop views behind that number were of the earlier build, and the later one gave me no reason to change it. One point went up afterwards, on performance, once I had measured it. Nothing else moved.

## Score

| Criterion | Out of | Round 2 | Now | Why points came off |
|---|---|---|---|---|
| Art direction and composition | 20 | 17 | 18 | Thirteen strong plates and a good hush at the end. The rail fights the letters on about half of them |
| Originality and memorability | 15 | 14 | 14 | Still like nothing else, and the first screen now shows the idea |
| Typography and hierarchy | 15 | 13 | 13 | The round 2 faults are gone. What I see now: smoke printed over itself on force 1, and last letters lost at the right edge on 6 and 7 |
| Motion and interaction | 15 | 12 | 13 | The first scroll gets an answer, and the gust is excellent. Force 10 still gives little back for a full breath |
| Asset quality (drawn type) | 10 | 9 | 9 | Roots, slates and tears are beautiful, and the roots now end in points |
| Usability and function | 10 | 8 | 8 | The window list is first rate. The rail is hard to use over big letters, and Gust looks stuck on after a tap |
| Responsive execution | 5 | 4 | 4 | The words on forces 3, 9 and 10 are whole on the phone now. Forces 6 and 7 still lose their last letters under the rail, and sideways the S of "TREES" runs off the page |
| Performance and accessibility | 5 | 5 | 5 | 60 fps at rest on five plates and through a long scroll. The accessibility half is carried over from round 2, not tested again |
| Finishing details | 5 | 4 | 4 | The lists below |
| **Total** | **100** | **86** | **88** | |

## Round 2 items, one by one

| Item | State | What I saw |
|---|---|---|
| 1. "Calm": spacing, the l, text inside the C, last stem on the rail | Fixed | Gaps are about 65 to 70 px at 1440x900, half of what they were. The l is a double column of smoke as tall as the C. The text stands to the left, and the m stops about 45 px before the rail. It reads at once (`p-1440x900-f00.jpg`) |
| 1. The first pixels of scroll | Fixed | At 1470x690 the letters and the smoke lean visibly by 100 px. Force 1 starts to come in just after half a screen, on desktop and phone (`sheet-first1470.jpg`, `sheet-seq1440.jpg`, `sheet-seq390.jpg`) |
| 2. Force 11 | Fixed | The caption is below the word, the header is clear and both lines are on the page. The phone, poor in round 2, now has all three words whole. "spread" still takes a beat on both (`p-1440x900-f11.jpg`, `p-390x844-f11.jpg`) |
| 3. Force 3 upright | Partly, with a new fault | All four words are whole on the phone, and on the poster even at full breath (`blown-f3.png`). But the tail of the g in "light" still runs into the l of "flag" on all three, which round 2 asked to stop (`crop-flag.jpg`). The wider flag now puts the s of "extends" under the number on the rail (`rail-compare.jpg`) |
| 3. Force 9 upright | Fixed | "slates", "removed" and "chimney" are finished words (`p-390x844-f09.jpg`, `poster-f9.png`) |
| 3. Force 10 upright | Fixed | "TREES" is whole on phone and poster, the rim is thick, and the straight band is gone (`p-390x844-f10.jpg`, `poster-f10.png`) |
| 4. A quiet strip for the rail | Partly | Each barb now has a rim, so it no longer turns into specks. The letters still run underneath (`rail-compare.jpg`, round 2 beside round 3) |
| 5. Button over the privacy note at 667x375 | Fixed | `i-667x375-f00.jpg` |
| 5. Roots cut flat | Fixed | `crop-details.jpg` |
| 5. Force 10 ground on short windows | Fixed | It reaches the left edge at 667x375 and 844x390 (`settled.jpg`) |
| 5. Hole in the touch header | Fixed | `p-390x844-f00.jpg` |
| Two hairline headings | Fixed | The print sheet heading follows its force, and "The scale in full" has weight (`i-1470x690-table.jpg`) |
| Force 10 and a full breath | Partly | The letters tip further and the roots lift, but it is nearly the same picture (`b-f10-rest.jpg`, `b-f10-hold.jpg`) |
| Pale strip on a hard scroll to the end | Still there | About 48 px high at 1470x690, gone within half a second (`i-1470x690-strip.jpg`) |
| "Calm" and "Light air" too thin in the table | Fixed | Slim but readable (`i-1470x690-table.jpg`) |
| Relative address for the shared-link image | Still there | Needs the public address, so it can only be done at launch |
| Phone, force 1: "air" behind the button | Fixed | `p-390x844-f01.jpg` |
| Phone, force 2: broken words | Fixed | "leaves" and "rustle" are whole (`p-390x844-f02.jpg`) |
| Phone, force 5: half the y missing | Fixed | `p-390x844-f05.jpg` |

## Fix before showing anyone

1. **The rail sits on the words.** Worst at 390x844: on force 3 the number covers the s of "extends", on 6 and 7 the barbs run through the last letters of every line, and on 11 through the end of "damage" (`p-390x844-f03.jpg`, `p-390x844-f06.jpg`, `p-390x844-f07.jpg`, `p-390x844-f11.jpg`). At 1470x690 and 1440x900 it does the same to "whistling", "telegraph" and "walking" (`p-1470x690-f06.jpg`, `p-1470x690-f07.jpg`). Stop the display type short of the rail, or on phones show only the current barb. This is the one change most likely to move the score.
2. **Gust looks stuck on after a tap.** At 390x844 the button is still filled five seconds later, with the page calm, and stays filled on force 5 (`g-390-btn-c.jpg`, `g-390-hold-0.jpg`). It is the hover style. Keep hover styles for devices that can hover.
3. **Posters lose their edge in the print sheet.** The sheet is filled with the plate's ink colour, so any artwork in that ink that reaches the edge of the poster melts into the page. At 1440x900 force 10 looks torn off at the bottom, the pole of force 3 comes loose on the left, and the roof of force 9 has no edge at the left and bottom (`take-dialog-f10.jpg`, `take-dialog-f3.jpg`, `take-dialog-f9.jpg`). The saved files are fine. Fix it for every plate at once, with a thin edge or a different backing.

## Can live with

- **Force 3, 390x844 and the poster:** the g of "light" touches the l of "flag" (`crop-flag.jpg`). A little more space between the last two lines would do it.
- **Force 1, 1440x900 and 390x844:** three strands of smoke start on one spot, so the words near each i are printed over each other (`p-1440x900-f01.jpg`, `crop-details.jpg`). The tail of the g also touches the bottom of the window.
- **Force 8, 390x844:** the answer to the window question covers the top of "twigs" just as you arrive (`g-390-win-c.jpg`).
- **Force 10, 844x390 and 667x375:** the S runs under the rail and off the page (`settled.jpg`).
- **Force 10, 1440x900:** a full breath deserves a bigger reply (`b-f10-hold.jpg`).
- **The end of the page, 1470x690:** the brief pale strip after a hard scroll (`i-1470x690-strip.jpg`).

## Leave alone

Apart from the rail: the first plate, forces 5, 8, 9, 11 and 12 on desktop, the eye, the window list, the saved posters for forces 0, 9, 10 and 11, and the colophon.

## Measurements

- **Frame rate:** 60 fps, p95 frame 17 ms, at 1470x690 and scale 2, on forces 0, 4, 8, 10 and 12 and during six seconds of continuous scrolling (`fps.log`). That is this Mac, not a phone.
- **Console:** clean in every completed run. No sideways overflow at the three main sizes.
- **Facts:** the table and notes agree with section 1 of `research/facts.md`.
