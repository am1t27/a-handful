# Still Standing, round 3 (final pass)

Reviewed 24 December 2026 against the build of 04:10 at http://localhost:4170/still-standing/. Shots and scripts are in `previews/wip/review-still-standing-3/`; file names below are relative to that folder. The viewport is 1440x900 at double density unless a line says otherwise. I wrote down my scores and first findings before I opened the round 2 review (`NOTES-before-round-2.txt`). They came to 91. Afterwards I took one point off performance, because one slow run is unexplained. Checking the round 2 items also turned up the mirrored sheet's wording, the phone page crossing the hint, and the two edge-on years.

**Total: 90 out of 100.** Site of the day level, by a small margin. The two things that held round 2 back, web icons lying on a paper book and falls that felt alike, are both gone. What is left is small.

## Scores

| Category | Score | Why points came off |
|---|---|---|
| Art direction and composition | 19 / 20 | At rest, the opening year on the Crystal Palace and Singer pages is edge-on and cannot be read, while the other three pair the years beautifully (`d1440a-crystal-1rest.jpg`, `d1440b-singer-1rest.jpg`). |
| Originality and memorability | 14 / 15 | Nothing else does this. The words still sit in an ordinary web column of title, place, sentence, button and checkbox. |
| Typography and hierarchy | 13 / 15 | In "Singer Building" the g runs into the "il" below it, and in "The Crystal Palace" the y runs into the l. In one flat colour they read as a blob (`z-titles.jpg`). |
| Motion and interaction | 14 / 15 | Five falls, five characters. On a phone, the rising Crystal Palace page still crosses the white words (`m390a-crystal-2rising.jpg`). |
| Asset and 3D quality | 9 / 10 | Behind the Singer tower a green roof slab juts out over nothing, beside an open dark hole (`z-singer.jpg`). |
| Usability and function | 9 / 10 | The sheet with the lines on the back tells you the windows "can stay printed", where nobody would see them (`sheet-back-1.png`). No one has folded a real one yet. |
| Responsive execution | 4 / 5 | At 390x844 the last line of Penn's loss caption touches the book (`z-m-penn.jpg`). |
| Performance and accessibility | 4 / 5 | Three of four runs held 60 fps. One dropped to 40 to 45 fps on Singer and 44 while the Hall rose, cause not found. Keyboard hold, focus rings and reduced motion all work. |
| Finishing details | 4 / 5 | Without WebGL, the typed word is cut off in its field (`z-noglword.jpg`). At rest, torn-looking bits of card show through Penn's light wells (`z-pennrest.jpg`). |

## Round 2 items, one by one

### Group A

| Item | State | What I saw |
|---|---|---|
| 1. Icon squares back into card | **Fixed** in the WebGL version | The turned pages now have real card tabs, with the marks printed in perspective. Nothing covers a year (`d1440b-hall-1rest.jpg`, `d1440c-nakagin-1rest.jpg`). Clicking the Singer tab on the cover opens Singer (`keep-tabclick.jpg`). The `?nogl` version keeps a flat strip of icons at the right edge of the window, clear of the years (`s10.jpg`). |
| 2a. Nakagin sheds both sides | **Fixed** | Capsules go from the top down on both faces, two bare shafts stand for a moment, then the page shuts (`fall-nakagin.jpg`). Still the best moment on the site. |
| 2b. Crystal Palace fall | **Fixed** | Panes vanish tier by tier, the bare ribs stand, then the frame folds. About 1 s in all (`fall-crystal.jpg`). |
| 2c. Glazing passes light | **Mostly fixed** | With the lamp behind, the panes of the big fan window are brighter than their bars. On the barrel roof they are still darker than the ribs, and the building as a whole goes darker (`z-lamp-tr.jpg`). |
| 2d. Hall of Nations fall | **Fixed** | The lamp goes down, the lattice folds in the dark, and light returns to a shut page (`fall-hall.jpg`). The most moving after Nakagin. |
| 2e. Reduced motion keeps its instant change | **Changed, still fine** | It is now a short cross-fade, still visible 0.4 s after letting go (`red-up400.jpg`). Nothing swings or falls. |
| 3. Date lands with the building | **Fixed** | The old caption is gone within about 0.2 s. The loss line arrives with the page or just after it on all five. No overlap in any frame. |
| 4a. Singer clearly too tall | **Fixed** | The spire and part of the lantern are cut, and the dome stays in view, at 1440 and 1470 (`d1440b-singer-3stand.jpg`, `d1470b-singer-3stand.jpg`). |
| 4b. Resting poses | **Mostly fixed** | The Hall now shows "1969 / 1972" as a pair, and Singer has its own pose with the folded tower pointing right. The Crystal Palace and Singer years are still edge-on. |
| 5a. Drawing on the template | **Fixed** | A small drawing, with "It stands about 11 cm high" (`sheet-a4-1.png`). |
| 5b. A person cuts and folds one | **Still there** | The README says it has been checked by geometry, not by hand. |

### Group B

| Item | State | What I saw |
|---|---|---|
| Print page contrast | **Fixed** | About 5.4:1 for both sizes. |
| No WebGL: pressed word and fold slider | **Fixed, with a new fault** | The word is pressed into the still, and the slider moves through several stages (`s19.jpg`). The input field now cuts off the word. |
| Rising page off the words | **Partly fixed** | On desktop, the Crystal Palace page now clears the words on the left (`r2a-rise2.jpg`). On a phone it still crosses the hint. |
| Rough edges while the lamp moves | **Mostly fixed** | A faint stipple in the glass while moving, clean when still (`z-lamp-moving.jpg`). |
| Tab labels during a hold | **Fixed** | No label with the lamp at lower right (`r2a-lamp-br.jpg`). |
| Last page at 690 px, tablet cover gap | **Fixed** | The page is exactly 690 px high, and the 768x1024 cover is filled (`d1470c-print-1rest.jpg`, `r2d-cover768.jpg`). |
| Too much scrolling per spread | **Fixed** | 1.3 window heights each. |
| Invisible first Tab stop on the cover | **Fixed** | Focus goes from the skip link to "Print one" (`r2a-tab2.jpg`). |
| Font in the SVG | **Fixed** | All text is outlines. |
| Mirrored template | **Fixed, with a wording fault** | Folds are swapped correctly. Step 2 was not adapted. |

### Left over from round 1

| Item | State |
|---|---|
| Shaded year pages low in contrast | **Mostly fixed.** The small "New Delhi" line on the Hall page measures about 4.2:1, up from 2.3:1 (`z-nd.jpg`). |
| Header contrast in mid-turn | **Mostly fixed, as in round 2.** The links change colour as a page passes behind them, and are pale for a frame or two on Singer and the Hall (`fall-singer.jpg`, `fall-hall.jpg`). |
| Street names not in `research/facts.md` | **Still there.** Sources are in the site README. A visitor would not notice. |
| Hall has sharp corners and a row of feet | **Unchanged**, and fine for a model in card. |

## What a visitor would still notice

### Fix before showing anyone

1. **Fused titles.** "Singer Building" at 1440x900, 1470x690 and 1024x720; "The Crystal Palace" at 1440x900. The descender merges with the letter below. Open the line height slightly on the titles that stack a descender over a tall letter (`z-titles.jpg`, `d1470b-singer-3stand.jpg`, `resize-2after-1024-still-held.jpg`).
2. **Penn's loss caption touches the book on a phone.** 390x844, after letting go: the fourth line, "Jersey dump.", lands on the corner of the 1936 page. Shorten the line or lower the book a little (`z-m-penn.jpg`).

### Can live with

1. **Singer's back roof.** 1440x900 and 1024x720, standing: the rear green slab has no wall under its right end, and there is a dark opening beside the tower (`z-singer.jpg`).
2. **The Crystal Palace page crosses the hint as it rises on a phone.** 390x844, for a moment. White words over pale card (`m390a-crystal-2rising.jpg`).
3. **The mirrored sheet's step 2.** A4, lines on the back: the windows end up on the hidden side unless they are cut, but the text says they can stay printed (`sheet-back-1.png`).
4. **The typed word is cut off without WebGL.** `?nogl`, 1440x900: "The corner shop" loses half its last letter (`z-noglword.jpg`).
5. **Double image without WebGL.** `?nogl`, 1440x900: about a second after pressing, Singer is still half faded over its shut page (`nogl-singer-2stand.jpg`).
6. **Bits of card in Penn's light wells.** 1440x900 at rest, only if you look closely (`z-pennrest.jpg`).

## What I tried

- Five spreads by wheel at 1440x900 and 1470x690, and by touch at 390x844: resting, rising, standing, falling. The falls were recorded as frame sequences about 0.1 s apart (`fall-crystal.jpg`, `fall-penn.jpg`, `fall-singer.jpg`, `fall-hall.jpg`, `fall-nakagin.jpg`).
- Resizing from 1440x900 to 1024x720 during a hold: Singer kept standing, reframed itself and fell on release (`resize-2after-1024-still-held.jpg`, `resize-3released.jpg`).
- The blank page on desktop and phone, the print sheet in A4 and US Letter (one page each), the SVG download, "Keep it open", Space on the button, reduced motion and `?nogl`.
- Frame rate at double density: four runs, one of them on Singer and the Hall only. The first showed 40 fps while Singer rose, 45 while it fell, and 44 while the Hall rose, with 95th percentile frames near 33 ms. The next three held 60 on everything they measured. I did not find the cause.
- Console: clean in every run. No horizontal overflow at 390.

## Limits

The sound was not played. The phone was emulated in Chrome. Chrome ran headless, so 60 fps should be confirmed in a normal window. Nobody, including me, has folded a real sheet. Someone should before the link is shared widely, since the page invites people to try.
