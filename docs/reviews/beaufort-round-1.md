# Beaufort, round 1

**Total: 81 out of 100.** Most of the thirteen plates are posters I would hang. The first one, the only one everybody sees, is the weakest, and a phone turned on its side breaks the page.

Reviewed 24 December 2026 at http://localhost:4170/beaufort/. The site was rebuilt at least five times while I looked. I repeated the main checks on the last build I saw (01:40, `index-Bp-tXm3p.js`), and the defects below stand on it unless a line names an earlier one. Files beginning `z-1440` and `sheet-gusts.jpg` come from the build just before it (01:34), files beginning `b-`, `w-`, `t-`, `red-` and `r-` from earlier ones. Captures are headless Chrome on an Apple M2. Evidence is in `previews/wip/review-beaufort/`, and file names are relative to that folder. I did not judge the sound by ear, and I tested touch by emulation, not on a real phone.

## Score

| Criterion | Out of | Score | Why points came off |
|---|---|---|---|
| Art direction and composition | 20 | 17 | A superb colour set and strong plates from 2 to 12. The opening is thin, has an empty right third and says "Calm" twice |
| Originality and memorability | 15 | 14 | Each plate acts out its own sentence, and you can blow on it. One point off because the first screen does not tell you so |
| Typography and hierarchy | 15 | 13 | One family, used with real wit. The g of "Light air" is cropped into an a, and floating labels melt into the letters |
| Motion and interaction | 15 | 12 | Reversing heals exactly. "Anywhere" is not anywhere, Space fails where the page recommends it, and repeated Gust clicks cut each other short |
| Asset quality (drawn type) | 10 | 8 | Beautiful roots, slates and wires. The trunk of the big w is not attached to it, and large curves show facets |
| Usability and function | 10 | 7 | The window list and the poster work well. The barb rail cannot be read without hovering, and the top bar vanishes over the table |
| Responsive execution | 5 | 3 | Good from 360 to 1920 wide when upright or tall. Broken on landscape phones and windows about 600 high. The phone table hides every number |
| Performance and accessibility | 5 | 4 | 60 fps everywhere, tiny download, honest reduced motion. The focus ring disappears on dark letters |
| Finishing details | 5 | 3 | See the defect list |
| **Total** | **100** | **81** | |

With the first three improvements done I would expect about 87. All five, done well, make this a real site of the day contender.

## What works, and should not be touched

- **The healing claim is true.** I took full screenshots at 40 scroll positions (every rest and two points in every wipe, clock frozen), threw the page to the end and back, gusted, then compared. All 40 were byte for byte identical, on the 01:14 build and again on the last one.
- **Performance.** 60 fps, p95 frame 16.7 to 16.8 ms, worst frame 17 ms, at seven rests and three moving scrolls, at 1440x900 on the last build and at 390x844 on an earlier one. The console was clean in every run except for a warning caused by my own pixel readings. Script, style, font and outlines are about 140 KB compressed.
- **The gust.** It enters from the left and crosses the page. "Calm" bending over is a small joy (`r-1440-mic-blow0.jpg`), and force 4 and force 9 are thrilling (`sheet-gusts.jpg`).
- **The microphone.** With breath-like noise fed in, the page answered in proportion at three levels and settled to exactly its resting state. Refusal gives a kind, useful message (`d-1440-refused.jpg`).
- **The eye.** It is the only place where a full gust changes 0% of the page. A lovely idea, delivered.
- **"What is moving outside?"** The list whose type grows heavier line by line is the best menu I have seen in a while (`d-1440-window.jpg`).
- **Colour and contrast.** Body text passes 4.5:1 on all thirteen fields and the eye. The closest are force 3 at 4.55, force 8 at 4.59 and force 7 at 4.60, so do not touch those three.
- **Reduced motion.** Every plate is a designed still (`sheet-reduced-motion.jpg`). Seven plates checked twice, 1.2 seconds apart, did not change by a pixel.
- **1470x690.** This laptop size holds: every caption is clear and every word reads (`sheet-1470x690.jpg`). The one fault is force 10, where the point of the R runs into the "Take this plate" button (`crop-1470x690.jpg`).
- **The barb rail works by keyboard.** Enter on a barb took me to forces 8, 2, 12 and the eye, with the address and focus kept in step. Its faults are in how it looks, below.

## 1. What looks generic or machine-made?

- **The opening column.** Headline, short paragraph, filled button, small note: it is the standard landing page stack in a site that is otherwise nothing like one (`zp-1440-hero.jpg`).
- **One wipe, used twelve times.** The edge leans further as the wind rises, which is clever, but the mechanic never changes. By force 8 the visitor knows it. It also slices two captions in half at once, so mid-wipe text is debris (`sheet-midwipes.jpg`, forces 6, 7 and 12).
- **The stroke round the top bar words.** Where big letters pass behind, each word gets a bubble outline, like a sticker. It is legible, but it is a patch, and it is on screen for forces 2, 7, 11 and 12 (`v-1440-rest-02.jpg`).
- **A habit of ending on a dry line.** "There was no type left." "Nothing in here moves." "No microphone, and that is fine." Each is good. Keep the first two.

## 2. What weakens the composition?

- **The first plate.** At 1440x900, "Calm" is about 360 px wide, sits off centre and touches the bottom edge by the thickness of one stroke, so the crop looks like an accident. The right third is empty without feeling vast. "Force 0, Calm" is repeated in small type beside it. At 1920x1080 it is weaker still (`w-1920-rest-00.jpg`). On a phone the great word of the plate is 120 px wide, tucked in a corner (`zp-390-hero.jpg`).
- **The cropped g.** On desktop, "Light air" loses its descender at the bottom edge and reads as "Liaht air" (`b-1440-rest-01.jpg`). The phone version keeps the descender and is better.
- **The rail over the letters.** Fourteen small barbs 8 px from the edge, changing ink as letters pass beneath, become noise on forces 7, 11 and 12 (`crop-rail.jpg`).
- **Force 9 upright.** On phones, tablets and the poster, the slates spell "s l v e o" over a large empty field. The word "slates" is lost (`p-390-ph-09.jpg`, `poster-09.png`).

## 3. Which interactions feel unnecessary?

- **Two microphone buttons on the first screen.** One in the bar, one in the column. Keep the large one there and let the bar version appear after force 0.
- **A microphone button that changes both its label and its pressed state.** "Stop listening, pressed" is a contradiction when read aloud. Change one or the other.
- **Fourteen rail stops before the page itself.** There is a skip link, but one stop with arrow keys would be kinder.

Nothing else is padding. Scroll, breath, the window question and the poster belong together.

## 4. Which details feel unfinished?

- The trunk under the big "w" of "sway" ends as a flat stick in the gap between its legs. It never touches the letter (`crop-evidence.jpg`, right).
- Messages and rail labels are ink boxes with no rim, so over ink letters they melt in. "That is force 6" fuses with the top of "whistling" (`d-1440-chosen6.jpg`), and "Force 8, gale" fuses with the s (`y-1440-rail-key8.jpg`).
- On the posters, which are the thing people keep, a root crosses "Fetch Press" on force 10 and a loose letter touches "impedes" on force 8 (`crop-evidence.jpg`, left). The force 0 poster drops "2026." onto a line of its own (`poster-00.png`).
- Large curves are visibly made of short straight pieces. See the shoulders of the g and a in "Light air" (`b-1440-rest-01.jpg`).
- The built page has no Open Graph title or image, so a shared link to a site made of posters shows no poster.

## 5. What would an experienced studio improve?

- It would let the first screen breathe once, unasked, so that the promise is seen before it is read.
- It would treat the caption as a solid object in every plate and at every size. The builder has started this. It works at 1440x900 and on upright phones, and fails when the window is short.
- It would vary the wipe at two or three moments: a torn edge into 11, slates carrying the new colour in at 10.
- It would put the wind barb and the speed on the poster. The barb is the site's own emblem and the poster omits both.
- It would make the table the second great moment. The thirteen stripes with type growing from hairline to black are already the best summary of the idea (`z-1440-col-row1.jpg`).

## 6. What is the single most memorable element?

Blowing on the page and watching the slates of force 9 lift off the roof, then stopping and seeing every one return to its nail.

## 7. The five highest-impact improvements, in order

1. **Build a layout for short screens.** Below about 640 px of height, and on every landscape phone, reserve the left 45% for the caption and draw the type only in the rest. Merge the hero column and the force 0 caption into one block. Drop the sea line when room runs out. Set a minimum letter height, and if the plate's words cannot reach it, draw one word instead of three. Test at 844x390, 932x430 and 1280x600.
2. **Keep the promise of "press and hold anywhere" and "hold the space bar".** Let a still press of 230 ms gust even when it starts on caption text, and leave selection to a drag or double click. After a refusal, a Gust click or the skip link, a held Space must blow and never scroll or ask for the microphone again. Let each new Gust click extend the gust.
3. **Remake the first plate.** Set "Calm" edge to edge like "Light air", cropped with intent or standing clear of the edge. Remove the second "Force 0, Calm". One second after load, send a single soft breath across so the smoke and the word lean and recover. Give the phone the same scale of gesture.
4. **Fix the last sheet.** Give the top bar a solid backing or hide it over the table, where it is unreadable. On phones, put the knots, km/h and metres a second under each name inside its stripe, so the table needs no sideways scroll.
5. **Protect every small label from the big letters.** Give messages, rail labels and the focus ring a rim of bare paper, as the solid button already has. Mark the current force on the rail with its number, always visible. Reserve the same clear zone round the words on the saved posters, and attach the trunk of the w.

## Defects with evidence

| # | Weight | Where | What is wrong | Evidence |
|---|---|---|---|---|
| 1 | High | 844x390 touch | The hero column and the force 0 caption print over each other. Forces 3 and 7 put their headings under the top bar. Force 6 loses all its words. Force 5 piles both words together. Force 10 flattens TREES into slivers. On force 8, letters run behind the whole caption (71% of the area of its main line) | `sheet-landscape-phone-and-short.jpg`, `z-844-z-rest-00.jpg` |
| 2 | High | 390x844 and 360x800, table | 336 px of a 1000 px table is visible and the first number starts at 401 px, so only names show. Nothing hints at a sideways scroll, and hidden text makes the stripes uneven | `zp-390-table2.jpg` |
| 3 | High | 1440x900, 390x844, table | "Fetch Press", "Gust", "Microphone" and "Sound" are pale text with no backing. They vanish on the pale rows and collide with row text on the others | `z-1440-col-row1.jpg`, `z-1440-col-row2.jpg` |
| 4 | High | After refusing the microphone | The message says to hold the space bar. Focus is still on the button, so Space does not blow and asks for the microphone a second time | `d-1440-refused.jpg`, `d-1440-refused-space.jpg` |
| 5 | Medium | Press and hold | Presses on text, buttons and the rail do nothing. That is 48% of the first phone screen, 35 to 41% of the other phone plates measured, and 25% of the desktop hero. The buttons and rail are fair, the text is not. Measured on a build from about 01:35 | `p-390-hold-0.jpg` (held for 0.9 s, no response) |
| 6 | Medium | 1280x600 and 1366x560 | The microphone note overlaps "Force 0". On force 8 at 1280x600 the letters sit behind the heading and main line (44% and 39% of their area). A rim now keeps that text readable, but it looks like an error | `z-1280-z-rest-00.jpg`, `z-1280-z-rest-08.jpg`, `t-1366-rest-00.jpg` (earlier build) |
| 7 | Medium | Rail by keyboard, forces 8 and 12 | The focus ring is ink on ink and cannot be seen. The label has no edge | `y-1440-rail-key8.jpg`, `d-1440-railfocus-12.jpg` |
| 8 | Medium | Skip link, then Space | The page scrolls 860 px and does not gust | Scripted, 1440x900 |
| 9 | Medium | Posters 8 and 10 | Artwork crosses the printed words | `poster-08.png`, `poster-window10.png` |
| 10 | Medium | Message box, force 6 | Merges with the display type | `d-1440-chosen6.jpg` |
| 11 | Low | Gust button | Six quick clicks give a shorter gust than one. The first click's timer ends the later ones, so the wind is already falling 0.15 s after the last click | Scripted, 1440x900 |
| 12 | Low | Force 5 | The trunk of the w is detached | `v-1440-rest-05.jpg` |
| 13 | Low | Force 3 | The travelling fold briefly turns letters into splinters. In nine frames over about eight seconds, "wind extends light" was readable in most and broken in two. "flag" never fits on the desktop flag, which shows "fla" | `sheet-flag.jpg` |
| 14 | Low | Rail | The current force is shown only by a slightly larger barb. There is no number until you hover | `crop-rail.jpg` |

**Fixed while I was reviewing, and checked again on the last build:** the force 11 caption was covered by its own letters for about 240 px of scrolling after the wipe (`sheet-force11-fixed-during-review.jpg`), a gust on force 4 buried its caption (`e-1440-cover-4-gust.jpg`), a held gust on force 12 hid its title (`g-1440-gust12-b.jpg`), and smoke crossed the words on poster 1 (`crop-poster-collisions.jpg`).

## Facts and house rules

I checked the copy against section 1 of `research/facts.md`, not against the original sources.

- **Speeds, wave heights and names:** all thirteen rows agree with the fact file.
- **Land descriptions:** forces 1 to 11 are word for word. Force 0 drops the leading "Calm;". Force 12 is "Devastation", and the colophon says where that comes from.
- **Sea descriptions:** forces 3 and 7 to 12 are shortened, and the colophon says so.
- **Wind barbs:** all thirteen are correct, including the half feather set in from the end at 5 knots, the pennant at 50 and the feathers on the correct side for a westerly.
- **History:** the dates, the Woolwich, the quotation, 1807, 1838, Simpson's five stations, six observations and 1946 all agree.
- **Needs correcting:** "Speeds and wave heights follow the Met Office." In the fact file only the knots and wave heights do. The km/h figures and the metres a second ranges come from Wikipedia. A related point, not an error: the Met Office calls force 9 "Severe gale", so a reader who follows that source will find a different name.
- **Needs softening:** "It measured nothing but canvas." The table just above it describes force 1 by steerage way and forces 2 to 4 by the speed of the ship. "It measured the ship, not the air" would be true and just as good.
- **House rules:** no em dashes in the built page or anywhere in the site's source (scanned), no letterspaced capitals, no counters, no middle dots, no arrows on buttons. Sentence case throughout the interface. The back link works. The rules on visible focus and on captions staying legible are the two that slip, as listed above.
