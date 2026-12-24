# Beaufort, round 2

**Total: 86 out of 100.** Plates 1 to 12 are now a set I would hang, and almost everything round 1 found is fixed. What keeps it under 90 is the first screen, one weak plate near the end, and the upright versions of three plates.

Reviewed 24 December 2026 at http://localhost:4170/beaufort/. The site was rebuilt once while I looked (02:35, a change to force 10). Everything below stands on that last build. The `a-1440-*` files come from the page loaded just before it, and I use them for no claim about force 10. Captures are headless Chrome on an Apple M2, and phones are emulated. Chrome was muted, so I have not judged the sound. Evidence is in `previews/wip/review-beaufort-2/`, and file names are relative to that folder.

I scored the site before I opened round 1 (`own-notes.txt`) and had 87. I took one more point off motion afterwards, because a later capture showed that the first screen and more of scrolling changes almost nothing.

## Score

| Criterion | Out of | Score | Why points came off |
|---|---|---|---|
| Art direction and composition | 20 | 17 | Twelve strong fields in a fine order. The opening word is spread too thin, and force 11 is crowded at both edges |
| Originality and memorability | 15 | 14 | Nobody else has this. The first screen still explains the idea better than it shows it |
| Typography and hierarchy | 15 | 13 | One family, used superbly. "Calm" reads late, "spread" is torn past reading, two headings ignore the rule that weight means force |
| Motion and interaction | 15 | 12 | The gust, the cuts and the healing are excellent. The first scroll gets no answer, and force 10 hardly notices a full breath |
| Asset quality (drawn type) | 10 | 9 | Roots, slates, wires and torn edges are beautiful. Some roots end in a flat cut |
| Usability and function | 10 | 8 | The window list and the print sheet are first rate. The barb rail is hard to pick out over big letters |
| Responsive execution | 5 | 4 | Short windows and sideways phones now work. Upright, forces 3, 9 and 10 lose letters |
| Performance and accessibility | 5 | 5 | 60 fps everywhere I measured, honest reduced motion, full keyboard use |
| Finishing details | 5 | 4 | See the polish list |
| **Total** | **100** | **86** | |

## The first plate, judged hard

**Does a stranger read "Calm"?** Yes, but after a beat, and it should be at once. Four things slow it down at 1440x900 (`u2-refused.jpg`, `d2-1470x690-00-y0.jpg`):

- The three gaps are about 125 to 140 px each, wider than the word can hold. It reads as C, a, a line, m.
- The C is full of text, so it looks like a panel before it looks like a letter.
- The l is one line of small type, lighter than its neighbours, and it runs off the top of the page. It has no height, so it reads as a rule between "Ca" and "m".
- The last stem of the m stands exactly on the dots of the barb rail. The letter and the navigation share a line, and the m looks like a gate.

The proof that it can work is already in the build. At 1280x600 the text sits outside the C, the gaps are about half as wide (58 to 68 px), and the word reads straight away (`hero-short-1280x600.jpg`). The phone (`p-390-f00.jpg`) is better than the desktop too. Round 1 asked for "edge to edge", and this is where that led. It needs a correction, not a reversal.

**Does it make people want to scroll?** Not enough. The unasked breath at about 1.8 seconds is lovely (`sheet-load.jpg`). Then the page goes still, and the only invitation is a clause in the small text. Worse, scrolling gets no answer. At 1470x690 the frames at 0, 150, 300, 600 and 860 px are nearly the same picture, apart from a slight lean in the smoke. Force 1 first shows by 1000 px (`sheet-first1470.jpg`). On the phone nothing much happens for more than 1000 px (`sheet-first390.jpg`). The page says "scroll to raise the wind", and for more than a full screen no wind rises.

## Every display word, letter by letter

Read at each plate's own stop, at 1470x690 and 390x844, device scale factor 2 (`sheet-s1470.jpg`, `sheet-s390.jpg`).

| Force | Desktop | Phone upright |
|---|---|---|
| 0 | C, a, smoke, m. Reads "Calm" after a beat | Reads "Calm" sooner |
| 1 | "Light air", every letter whole, the g keeps its tail | "Light" whole. The a of "air" sits partly behind the window button |
| 2 | "rustle leaves" whole. The l leans on the e, which suits it | Breaks as "rustl", "e leav", "s ru". Hard to read |
| 3 | "wind extends light flag", all whole | The fold crushes the s, the t and the last g (`sheet-crops2.jpg`). At another moment the g of "light" joins the l of "flag" (`p-390-f03.jpg`) |
| 4 | Scraps read as phrases, as intended | The same |
| 5 | "sway" and "small trees" whole | Half of the y is off the page |
| 6 | "whistling in telegraph wires", last letters clipped by the edge, fine | "whistling heard in telegraph wires", the same |
| 7 | "inconvenience felt when walking against the wind". All there. The best plate | Whole, broken as "inconve", "nience" |
| 8 | "twigs", snapped and still instant | "twi", "gs", reads well |
| 9 | "slates", with the last s flying off. Reads | "sla", "remo", "chim". No word is finished |
| 10 | "TREES" whole | "TRE", "E" and a slab. The S is lost |
| 11 | "wide-" runs under the header. "spread" is split into tops and bottoms about 240 px apart. Only the tops of "damage" are on the page | "wide", "spre", "dam". Poor |
| 12 | "hurricane" and "devastation" go by in pieces, as they should. The small line reads | The same |
| Eye | "still", perfect | Perfect |

## 1. What looks generic or machine-made?

Very little. The stack of heading, paragraph, filled button, outlined button and note is still a landing page column, only now inside a C. The straight cut between plates is used for eleven of the thirteen changes. The torn edge into force 11 and the growing circle of the eye show how good a special one is.

## 2. What weakens the composition?

- The first plate, as above.
- Force 11, the one plate that looks like a mistake. The top line fights the header, the caption sits in the middle of a torn word, and the last line falls off the page. It also spends the torn look just before force 12 needs it.
- The rail. On forces 3, 6, 7, 9 and 12 the barbs change ink over the last letters and turn into specks (`d2-1470x690-10-y10488.jpg` shows force 9).
- On short windows the ground of force 10 stops at a hard vertical edge in mid page, like a box (`p-844-f10.jpg`, `sheet-short.jpg`).

## 3. Which interactions feel unnecessary?

None now. The Gust button, the microphone, the hold and the space bar are four ways to do one thing, and each has its reason.

## 4. Which details feel unfinished?

- Roots cut flat along an invisible line under the caption (`sheet-crops2.jpg`, top left, and the force 10 poster).
- "The scale in full" and the heading of the print sheet are always hairline and wide, even for force 8. Everywhere else, weight means force.
- With the microphone item hidden on the first plate, touch layouts keep its empty space, so the bar reads "Gust", a hole, "Sound" (`p-390-f00.jpg`, `p-844-f00.jpg`).

## 5. What would an experienced studio improve?

It would make the first centimetre of scrolling do something. It would draw the upright versions of forces 3, 9 and 10 as their own compositions, because the phone and the saved poster both use them. It would rebuild force 11. Then it would stop.

## 6. What is the single most memorable element?

Holding the mouse down on force 9 and watching the slates leave the roof, then letting go and seeing each one return. The print sheet, where you blow on your own poster before saving it, is close behind.

## 7. The five highest-impact improvements, in order

### Would really lift the site towards 90

1. **Remake the first plate's spacing, and let it answer the first pixel of scroll.** Bring the gaps to roughly half of what they are, as at 1280x600. Move the text out of the C, or make the C stand clear of it. Give the l the height and weight of a letter: dense smoke up to the height of the C, thinning above it. End the m at least 24 px before the rail. Then tie the lean of the smoke and the letters to scroll from 0, so that 100 px of scroll shows a visible change, and start the cut to force 1 at about half a screen. Test: compare the frames at 0 and 150 px. If you cannot tell them apart, it is not done.
2. **Rebuild force 11 so that "wide-spread damage" survives being torn.** Keep the halves of each line within about a quarter of the letter height. Put the caption above or below the word, never inside it. Clear the header. Let the last line stay on the page. If three lines cannot fit, tear one word, "damage", at full width.
3. **Redraw the upright forces 3, 9 and 10 for phones and posters.** Force 3: limit the fold so no letter gets narrower than about half its width, and open the lines so the g of "light" cannot touch "flag". At full breath the saved poster is unreadable on its last two lines (`poster-f3.png`). Force 9: finish the word "slates", smaller tiles if needed. Force 10: keep the S on the phone, stop the first row's ground from cutting a straight band through the E and the S, and give the poster letters the thick rim they have on screen (`poster-rest-f10-s.jpg`).
4. **Give the rail its own quiet strip.** Either stop the big letters just short of it, or lay the plate's field colour behind it. A smaller lift than the first three, but it is on every screen.

### Small polish

5. **Fix the collisions and cuts.** At 667x375 "What is moving outside?" covers the microphone privacy note, so only "this" can be read (`w-667x375-f00.jpg`). Let the roots end in points under the caption. Carry the ground of force 10 to the left edge on short windows. Close the hole in the touch header.

Further polish, in no strict order:

- Set the two hairline headings in the weight of their force, or at least heavier.
- Let a full breath on force 10 do more. The letters shift a few degrees, while forces 3 and 9 are transformed (`sheet-hold-b.jpg`).
- On a hard scroll to the end, a pale strip about 75 px high shows under the dark last page for a moment (`g-1440-strip0.jpg`, `b-1440-fast-end.jpg`). The page background is still the colour of force 0. Match it to the current plate.
- "Calm" and "Light air" in the table are about one pixel thick at 25 px. A little more weight would help.
- The shared-link image uses a relative address. Some services need a full one.

With 1 to 3 done well I would expect about 90. The polish alone will not get there.

## Leave alone

- Forces 5, 6, 7, 8 and 12 on desktop, and the eye. No more work on these.
- The ink pairs. Every pair passes 4.5:1. The closest are 3 (4.55), 8 (4.59) and 7 (4.60).
- The gust, the way it settles, and the healing.
- The window list, the print sheet, the refusal message, the colour table and the colophon text.
- Reduced motion, where every plate is a designed still (`sheet-rm.jpg`).
- The force numbers on the rail, the keyboard behaviour and the focus rings.

## Round 1 defects

| # | Then | Now | Evidence |
|---|---|---|---|
| 1 | Sideways phone broken | Fixed. Every caption is clear at 844x390, 932x430 and 667x375, apart from the new note in 5 above | `sheet-p844.jpg`, `sheet-short.jpg` |
| 2 | Phone table hid the numbers | Fixed, and handsome | `p-390-table.jpg` |
| 3 | Header lost over the table | Fixed, solid backing | `table-1440.png` |
| 4 | Space after a refusal asked again | Fixed. Space blows, one request only | `w-refused-space.jpg` |
| 5 | Press and hold dead on text | Fixed for headings and paragraphs on desktop. Dragging still selects | Scripted, `log-verify.txt` |
| 6 | Short windows overlapped | Fixed at 1280x600 and 1366x560 | `sheet-short.jpg` |
| 7 | Focus ring invisible | Fixed, with a rim | `sheet-focus.jpg` |
| 8 | Skip link, then Space, scrolled | Fixed. It gusts and stays put | `w-1440-skip-space.jpg` |
| 9 | Artwork crossed poster words | Fixed. The rule that protects the words now cuts the roots flat, a new small fault | `poster-rest-f10-s.jpg` |
| 10 | Message melted into the type | Fixed, with a rim | `w-msg-2x.jpg` |
| 11 | Repeated Gust clicks cut each other | Fixed. Twelve clicks hold for over 5 seconds, then settle | `sheet-gust.jpg` |
| 12 | Trunk of the w detached | Fixed | `w-f5-2x.jpg` |
| 13 | Flag splinters, "flag" cut off | Partly fixed. The desktop reads whole. The phone and the poster still splinter | `sheet-crops2.jpg`, `poster-f3.png` |
| 14 | No number on the rail | Fixed | `sheet-s1470.jpg` |

New problems caused by the fixes: the over-wide "Calm" and its stem on the rail, the roots cut flat, and the hole in the touch header.

## Measurements

- **Frame rate:** 60 fps, p95 frame 17 ms, at rest and held on seven plates, and while scrolling, at 1440x900, 1470x690 at scale 2 and 1920x1080 at scale 2. The emulated phone matched, with one dip to 58 fps and a single 58 ms frame while holding on force 10. That is this Mac's graphics chip, not a phone's.
- **Healing:** nine positions, clock frozen, page thrown to the end and back. All nine screenshots were identical.
- **Breaking it:** fast scroll, reverse scroll, a resize to 820x1100 and back, and repeated clicks left nothing broken. No sideways overflow at any size.
- **Console:** clean in every run.
- **Microphone:** with silent, generated breath noise the page gusts and returns to rest. My test was too coarse to say whether it is proportional.

## Facts and house rules

Checked against section 1 of `research/facts.md`. Names, speeds, wave heights, land and sea wording, the 1831 sail list, the dates and the barbs all agree. The two sentences round 1 asked to correct now read correctly, and the colophon is frank about its sources. No em dashes, middle dots, tracked capitals, counters or arrows in the page or its source.
