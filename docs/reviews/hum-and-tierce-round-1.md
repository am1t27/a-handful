# Hum & Tierce, round 1

**Total: 80 out of 100.** A distinctive, well-made hero, and a bell that really is worked out from the line you draw. It loses points where the interaction contradicts itself: a small pull rings louder than a big one, a drag out and back does not come back, and the drawing or the bronze runs over the words.

Reviewed 24 December 2026 at http://localhost:4170/hum-and-tierce/. The site was rebuilt during the review (`index-IyL-Si9N.js`, then `index-BBUc9zk9.js` at 02:00). The faults marked "retested" were checked again on the second build. Captures are headless Chrome on an Apple M2, muted. All evidence is in `previews/wip/review-hum-and-tierce/`; file names below are relative to that folder.

## Score

| Criterion | Out of | Score | Why points came off |
|---|---|---|---|
| Art direction and composition | 20 | 17 | The outline crosses the headline, bronze slides under the last form, and five of the seven chapters use the same layout |
| Originality and memorability | 15 | 14 | One point off because the first five seconds do not move and nothing shows that the clapper can be pulled |
| Typography and hierarchy | 15 | 12 | Excellent faces and scale. Method digits are 11 px at 3.4:1, and labels land on the headline at 1024 wide |
| Motion and interaction | 15 | 11 | Superb live link between line and bronze. Pull strength is inverted at the low end, drags are not reversible, and two handovers show stray parts |
| Asset and 3D quality | 10 | 8 | The bronze and the patina are first class. Loam, board grain and the still-line bands are not at that level |
| Usability and function | 10 | 7 | Everything works by keyboard and all three take-aways work. Several labels say things that are not true of the bell on screen |
| Responsive execution | 5 | 4 | The phone version is properly designed. 1024x768 has a collision and flat bells crowd the handles |
| Performance and accessibility | 5 | 4 | Faultless frame rate. Some text contrast is low and handles trap a vertical swipe |
| Finishing details | 5 | 3 | See the defect list |
| **Total** | **100** | **80** | |

## What works, and should not be touched

- **The split.** I mirrored the drawing and laid it over the bronze for three shapes: the outline, the mouldings and the lip coincide (`mirror-check.jpg`). Only the clapper disagrees.
- **The Lip handle.** On the first build every bell was redrawn at one size when you let go. The second build fixes that, and a wider bell now looks wider (`sheet-lip.jpg`).
- **The profile maths.** At all 64 combinations of handle extremes, on desktop and on the phone, the drawn outer and inner lines never cross themselves or each other. At 1440x900 the only labels that hit each other are Hum and Prime, at two of the 64. Labels on top of the line are another matter: see defect 14 (`sheet-worst2.jpg`).
- **The mould and pour with odd shapes.** Dinner gong and Steeple were run forwards and backwards through 11 stops. The frames match, with at most 0.35 per cent of pixels differing, which is the moving glow (`sheet-gong.jpg`, `sheet-steeple.jpg`).
- **The weathering.** Verdigris runs down until the bell is the colour of the page, then its own section drawing appears on it (`b-1440-s15750px.jpg`, `m-1440-ho16100.jpg`).
- **Speed.** 60 fps, p95 16.8 ms, on a ratio 2 display at 1440x900 and 1920x1080 (the metal itself is drawn at 1.5): at rest, ringing, dragging, and in every chapter. In the final test the first full scroll had no frame over 34 ms; an earlier run had a single 500 ms hitch that I could not repeat. A cold visit at about 10 Mbit/s is ready in 1.4 seconds with 1.2 MB. Consoles were clean.
- **Small things.** The five marks bend in their own mode shapes when the bell rings (`p-1440-ring500.jpg`). Relief lettering copes with Łódź and ő (`t-1440-insc-cow.jpg`). The no-WebGL version is designed, and so is reduced motion.

## Plain Bob Minor

I derived the course myself (x16x16x16x16x16x12, five leads) and compared. All 366 digits on the page match, the treble line and all five "follow" lines match, and the 60 changes scheduled on the audio output match, ending in rounds with no repeats.

**One error a ringer will hear.** The page rings three rows of rounds before the first change, so 214365 falls on a backstroke. The open handstroke gap comes before rows 3, 5 and 7, and the first change is row 4 (retested: rows start at 0.00, 1.74, 3.77, 5.51 s). A method starts at handstroke. The lead-in counts two rows and the method's own opening rounds make a third. Use one or three lead-in rows.

## Sound

Six WAVs downloaded (four presets or variations of them, plus one very low and one very high bell), and the live output captured before the speakers.

| Bell | Page, Hz (hum, prime, tierce, quint, nominal) | Largest error in the WAV | Hum T60 | Other partials T60 | Reads as real (earshot p_real) |
|---|---|---|---|---|---|
| True bell | 196, 392, 470, 588, 784 | 1.6 cents | about 15 s | 6 to 9 s where measurable | 0.28, likely synthesised |
| Dinner gong | 276, 333, 516, 633, 800 | 1.2 cents | about 17 s | 4 to 9 s | 0.38, likely synthesised |
| Steeple | 187, 490, 509, 639, 875 | 2.2 cents | about 15 s | 4 to 8 s | 0.78, real or produced |
| Cow bell | 337, 562, 816, 864, 1,199 | 1.4 cents | about 14 s | 5 to 8 s | 0.36, likely synthesised |

- **Accurate.** Partials are where the page says they are and the hum outlasts the rest by a wide margin: at 5 s it leads the prime by about 24 dB on the true bell.
- **Not clipped.** Files peak at -1 dBFS. Live, 20 clicks in 1.9 s peaked at -2.3 dBFS and the whole method at -5.7 dBFS, with no full-scale samples. It is not harsh either: 7 to 16 per cent of the energy in the first 0.3 seconds sits between 2.5 and 6 kHz.
- **It is recognisably a church bell.** earshot matches "a large church bell struck once" strongly (z +4.0 to +4.6) for the four presets.
- **It still gives itself away as synthesis.** The earshot score is a small model and weak evidence on its own, but the measurements point the same way, and the causes can be fixed:
  1. **Every strike at a given strength is the same recording.** Ten quick strikes in a row used one buffer. In the tower, 378 blows use six.
  2. **Every bell shares one fingerprint above the nominal.** The true bell, dinner gong, steeple and cow bell all have upper partials at the same 3.01, 4.16 and 5.44 times the note. Change the shape completely and only the bottom four partials move, so the gong and the cow bell sound like church bells with odd tuning. earshot also calls both a church bell.
  3. **The strike is a spike.** On the true bell, gong, steeple and very low bell the loudest sample falls in the first quarter of a millisecond (18 ms in on the cow bell), and on all six the peak is 17 to 20 dB over the first second's average level. There is little weight or bloom behind it.
  4. **The file begins on the attack,** at sample zero, so some players will clip or click it.

## Facts

Checked against section 4 of `research/facts.md`. Correct: 78 to 22 metal, 20 to 26 parts of tin, more tin rings longer, loam with straw and horse manure, two boards, casting mouth down, vertical lathe, metal removed only from inside, partial ratios, the scaling law, and the notice that it is an approximation.

- **"White, and setting" at 1,085 °C and "Orange. Break the mould" from 985 to 700 °C are not in the facts file.** The file says bells cool for days to weeks, so breaking a mould off glowing metal contradicts it. Nothing says that time is compressed. My own understanding is that this alloy is still liquid at 1,050 °C and that metal at 775 °C looks red, so check before keeping the words.
- **"It melts at about 1,100 °C"** overstates the source, which gives about 1,100 °C for the melt. "It is poured at about 1,100 °C" is safer.
- **Three things have no entry in the facts file:** metal going in at the crown and filling from the lip, the patina sequence, and the change-ringing rules. They are reasonable, but the house rule asks for a source there.
- **The numbers hold together.** I turned the exported section about its axis and got 708, 91, 620 and 51 kg at the README's density, against 705, 91, 615 and 51 on the page. Scaling the README's 70.2 cm, 585.9 Hz bell to 1,049 mm gives 392 Hz, as shown. The density and that reference bell are in the README, not in the facts file.

## 1. What looks generic or machine-made?

- **The still-line bands.** Bow a partial and flat white strips with a speckle appear, as if tape had been stuck on the bell. They have one width from lip to crown, hard edges and no light on them (`w-1440-bow0.jpg`, `w-1440-bow4.jpg`). This should be the moment physics becomes visible.
- **The mud.** The copy says wet sand, clay, straw and manure. The picture is a smooth grey-green block that reads as concrete (`b-1440-s2700px.jpg`). The board's grain is stretched into melted stripes.
- **One layout, five times.** Loam, pour, tuning, weather and commission all put a heading and short copy at the left and the object at the right. Only the hero and the tower do something else.

## 2. What weakens the composition?

- **The outline runs through the headline (retested).** Pull the waist out by only 70 px and the line touches "it."; pull it to its limit and the wall crosses both lines, with the "Waist 944 mm across" label pasted over the h1 (`z-1440-waist70.jpg`, `z-1440-waist.jpg`). This is the first thing most people will try.
- **The bronze runs under the last form (retested).** With Dinner gong the heading, the input, the help line, a download link and the footer all lie on polished metal (`z-1440-gong-commission.jpg`, `t-1440-insc-gong.jpg`). Cow bell does it too (`t-1440-insc-cow.jpg`). The same gong puts headstock timber behind "Four hundred years of rain" and the frame behind "Nobody plays a tune" (`sheet-gong.jpg`).
- **The navigation rail covers the best edge in the picture.** Its pale strip stands on the lip and the highlights of the bell at 1440x900 (`a-1440-load3000.jpg`).
- **The method diagram is an afterthought.** It is the most beautiful idea in the tower and gets a 733 by 198 px box in the corner. During the first six seconds of ringing it is blank (`w-1440-bob3200.jpg`).

## 3. Which interactions feel unnecessary?

- **Bowing by dragging sideways.** A press already sounds the note, and nothing on the line suggests a bow. Either show a bow and make speed matter clearly, or ask for a press and hold.
- **Two readings of the same width.** The new build says "Lip 1,049 mm across" and, 12 px below, "Half of 1,049 mm" (`h1920-1920-s0.jpg`). Keep one.
- **Scroll writes the blue line before you ring.** By the time a visitor presses "Go Plain Bob" the diagram has been given away, then it is wiped.

## 4. Which details feel unfinished?

- **A strickle board and post stick out of the finished bell (retested)** as the pour hands over to tuning (`z-1440-ho7900.jpg`, `z-1440-ho8050.jpg`).
- **The clapper floats in the air above the crown (retested)** between tuning and tower (`z-1440-ho10650.jpg`, `m-1440-ho10800.jpg`).
- **The empty mould is labelled "White, and setting" (retested).** Scrolling down slowly, the words stay wrong for about 300 px, until the pour starts (`z-1440-pour.jpg`). "Ready to pour" exists but never appeared on the way down.
- **The drawn clapper is crude.** Notched where shaft meets ball, square at the end, and a different shape from the bronze one beside it (`p-1440-pull300.jpg`, `mirror-check.jpg`). It is also the only part without a label.
- **The dimension line is broken by its own text** under "1,049" (`crop-hero-details.jpg`).
- **"Vivos voco" is cast on the bell when nobody has typed anything,** but it is missing from the drawing and the link.

## 5. What would an experienced studio improve?

They would make the first five seconds invite a hand. Frames at 1.2 and 7 seconds are the same picture. The section should draw itself in about a second, the clapper should give one small swing, and the grip should be named. They would treat the words as an obstacle the metal knows about, so that no shape can cover them. They would light the inside of the bell for the bowed partials. And they would give the tower one full-screen moment, with the blue line as large as the bells.

## 6. What is the single most memorable element?

Pulling one line of a drawing and watching bronze follow it exactly on the other side of the cut. The close second is the bell that weathers until it disappears into the page.

## 7. The five highest-impact improvements, in order

1. **Make the pull and the drag tell the truth.** Measured live and retested at 1440x900: a 2 or 20 px pull peaks at -5.7 dBFS, 45 px at -19.5, 120 px at -12.4, and it takes about 300 px to beat the 2 px one. In `main.ts`, `up()` sends any pull under 0.06 to `strike(0.55)`. Keep that for a click with no movement and let every real pull go through `throwClapper(pull)`. Crossfade the three rendered strengths, because brightness is flat from 90 to 160 px (centroid about 935 Hz) and then jumps to 1,170. Then make drags reversible: pull Height down and back in one gesture and the bell goes from G, 392 Hz, 705 kg to F, 346 Hz, 630 kg, because the clamped thickness is stored. Waist does the same to the shoulder. In `drawing.ts`, copy all six parameters at `pointerdown` and set each move from that copy.
2. **Give the words right of way.** In the hero, fit the bell on release so that its outline at headline height stays 24 px clear of the h1, and dim the h1 while a handle is held. In the commission, tower and weather poses, limit scale and axis by the bell's real radius at the height of the copy, not only by lip radius, and test with Dinner gong and Cow bell. At 1024x768 the "Shoulder" label covers the last letter of "bell." (`m-1440-hero1024.jpg`), so add the h1 and the shape buttons to the boxes that `place()` avoids.
3. **Open with an invitation.** Draw the section line over about a second, let the clapper swing once without sound, and label it "Clapper, pull and let go" in the same style as the other parts. Redraw the clapper from the bronze model's profile. Reduced motion gets the finished frame.
4. **Clean the handovers.** The board returns because the blend into tuning takes `crack` from 1 back to 0, which makes the whole mould group visible again in `gl/mould.ts`. Set `crack: 1` in the tuning pose, or never draw that group after the pour. Make the clapper follow the bell's tilt. Hold the thermometer at "Ready to pour" until the metal flows, and include the words in the `frameThermo` cache key. Fade the tower copy before the timbers and bells reach it (`m-1440-ho12700.jpg`), and on the phone hold the tuning copy back until the bell has turned (`n-390-pour-leave.jpg`).
5. **Take the sound from accurate to alive, and give the tower its stage.** Vary the seed, beat phase and strike point slightly on every blow. Let the upper partials move with height, waist and thickness, and shorten the decay for thin or small shapes so that a cow bell is not a church bell. Soften the first millisecond and add a few milliseconds of low clapper weight. Start the WAV with about 10 ms of silence. In the tower, start the method at handstroke, enlarge the diagram to at least half the window with digits of 14 px or more, and leave it blank until the visitor rings.

## Defects

| # | Where | What | Evidence |
|---|---|---|---|
| 1 | Clapper, all sizes | Pulls under about 27 px at 1440x900 ring louder than pulls of 45 to 200 px. Retested | `dl/live-pull14.wav`, `dl/live-pull60.wav` |
| 2 | Height and Waist handles | Out and back in one drag changes the bell for good. Retested | `g-1440-back-height-rest.jpg` |
| 3 | Hero, 1440x900 | Outline and Waist label over the h1. Retested | `z-1440-waist.jpg` |
| 4 | Hero, 1024x768 | Shoulder label hides part of "bell.", Waist label touches Cow bell | `m-1440-hero1024.jpg` |
| 5 | Commission, 1440x900 | Copy, input and links over bronze with Dinner gong and Cow bell. Retested | `z-1440-gong-commission.jpg` |
| 6 | Pour to tuning | Strickle board and post through the finished bell, also at 1920x1080. Retested | `z-1440-ho7900.jpg`, `h1920-1920-s9600px.jpg` |
| 7 | Tuning to tower | Clapper detached above the crown. Retested | `z-1440-ho10650.jpg` |
| 8 | Pour | "White, and setting" over an empty mould, desktop and phone. Retested | `z-1440-pour.jpg`, `n-390-pour0_03.jpg` |
| 9 | Tuning labels | With Dinner gong: "276 Hz, an octave below the note" and "333 Hz, the note itself" while the note is 400 Hz. The words never change with the shape | `e-1440-gong-tuning.jpg` |
| 10 | Tower | First change rung at backstroke. Retested | `dl/bob.json` |
| 11 | Tower | Digits 11 px on screen, about 3.4:1 | `w-1440-bob12000.jpg` |
| 12 | Loam | The drawing fills the cope by height while the model sweeps it by angle, so at 2,700 px the left shows a third of a cope and the right a full one | `b-1440-s2700px.jpg` |
| 13 | Keyboard | Right arrow moves the Shoulder, Waist and Lip handles left. Retested. Up and down arrows would carry no such promise, or let the arrow follow the handle | `g-1440-kbd-waist.jpg` |
| 14 | Hero, extreme shapes | On 28 of the 64 extreme shapes a label lies on the profile, and its background wipes out part of the line or the wall. On two flat shapes the Height and Shoulder diamonds overlap. Retested | `y-1440-worst-00000000zzzz.jpg`, `y-1440-worst-0000zz00zz00.jpg` |
| 15 | Phone, 390x844 | A vertical swipe that starts on any handle changes the bell and does not scroll. One that starts on the clapper does not scroll either. The house rule forbids the trap. The five sideways handles could give vertical swipes back to the page. The tuning lines already do this correctly, and swipes from clear areas scroll as they should | Touch test, six handles, clapper and four clear spots |
| 16 | Phone | On flat bells the Flare, Thickness and Lip diamonds overlap. With short sharp-note bells the Lip label covers "sharp" | `n-390-shape-Dinnergong.jpg`, `n-390-worst-000000000000.jpg` |
| 17 | Phone, pour | The mould's foot covers "705 °C, Dull red" | `n-390-pour0_7.jpg` |
| 18 | Phone, tuning | Copy crosses the bell and cannot be read during the handover | `n-390-pour-leave.jpg` |
| 19 | SVG | 28 wide letters run past the outline of the gong (retested). A long line on Steeple shrinks to about 10 units on a 1,414 unit page | `e-1440-svg-gong.jpg`, `dl/gong-latest.svg`, `e-1440-svg-steeple.jpg` |
| 20 | SVG | Letters outside basic Latin fall out of the blackletter, though the bronze sets them correctly | `e-1440-svg-cow.jpg` |
| 21 | Inscription | While you type a long line, only its end faces you: "(new)?" of a 28 letter text | `t-1440-insc-steeple.jpg` |
| 22 | Contrast | Placeholder about 2:1. Pour copy falls to about 4.5:1 where the background darkens | `e-1440-commission.jpg`, `b-1440-s5400px.jpg` |
| 23 | Cold load | Before the script runs, the Strike button sits in the bottom left corner, then jumps to the right | `cold10-500.jpg`, `cold10-1500.jpg` |
| 24 | Ringing | The outline moves but its hatching stays put, so hatch shows outside the line | `p-1440-ring500.jpg` |

**Take-aways.** WAV, SVG and link all worked for six bells, with sensible file names and valid SVG. The link brought back the shape (to within 0.05 per cent) and the inscription every time, including `&`, an apostrophe, brackets and accents. Every handle works with arrows, Home and End, and Space strikes from a slider without scrolling. Mute survives a reload.

**House rules.** No em dash in the markup, styles, scripts or README. No uppercase or widely spaced labels, no counters, no middle dots, no italics. One h1, a skip link, visible focus, a visible mute and a working back link. The breaches are the swipe trap (defect 15) and the unsourced facts above.

**Not tested.** Nobody has listened to it: the sound was judged by measurement and by earshot's models only. A real phone, Safari and Firefox were not tried.
