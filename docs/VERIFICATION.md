# Verification

Tested on 24 December 2026, on a MacBook with an M2 chip and 8 GB of memory, against the final builds.

## How
- **By hand, in the owner's Chrome** at 1470x690 and device ratio 2: scrolling, the signature interactions, frame rate, console. This is where the most serious faults showed up, because a Retina screen draws four times the pixels.
- **By script, in the same installed Chrome** without a window but on the real M2 graphics chip, for every required size. A desktop window will not shrink to 360 pixels, so this could not be done by hand.
- **By independent reviewers**, three rounds per site. See [REVIEWS.md](REVIEWS.md).

## Every page at every size
`node tools/matrix.mjs <slug>/` loads the page, scrolls to four depths and back, and records problems. Raw results are in `docs/results/`.

| Page | 1920x1080 | 1440x900 | 1280x800 | 768x1024 | 390x844 | 360x800 | Ready after |
|---|---|---|---|---|---|---|---|
| Gallery | pass | pass | pass | pass | pass | pass | 0.1 s |
| Averse | pass | pass | pass | pass | pass | pass | 1.1 to 1.3 s |
| Hum & Tierce | pass | pass | pass | pass | pass | pass | 0.3 to 0.4 s |
| Beaufort | pass | pass | pass | pass | pass | pass | 0.1 s |
| Still Standing | pass | pass | pass | pass | pass | pass | 0.2 to 0.6 s |
| Oatway | pass | pass | pass | pass | pass | pass | 0.1 to 0.2 s |

Pass means no sideways overflow, no console error or warning, no failed request, and no request to any outside server. Times are from this computer to itself, so a real visitor also waits for the download.

## Size of the finished build
15.2 MB in total: Averse 4.1, Still Standing 2.4, Hum & Tierce 1.4, Beaufort 0.3, Oatway 0.2. Nearly all the rest is the gallery's five video clips.

## Frame rate at device ratio 2
| Site | Result |
|---|---|
| Averse | 60 fps at every stop, after starting at 36 |
| Hum & Tierce | 60 fps in every chapter. The first strike used to stall for up to 0.2 s and was given a warm-up |
| Beaufort | 60 fps on every plate |
| Still Standing | 60 fps rising, falling and with the lamp moving. One review run out of four dropped to about 45 on two buildings, cause not found |
| Oatway | 60 fps in every section measured |

## Also checked
- The finished `dist` folder: every gallery band plays its clip, opens its site, and every site links back.
- Each site copied out alone, installed and built: all five succeed.
- Scrolling fast, scrolling back, repeated clicks, interrupted animation, keyboard, reduced motion, resizing, rotation, touch by emulation, and the versions without WebGL. Details are in the reviews.
- Beaufort returns to an identical page after a fast scroll down, back up, and a gust: 40 of 40 screenshots matched byte for byte.
- Oatway: 20 of 20 runs with 12 stations placed at random speeds matched on the map, the poster, the PNG and the last scene.
- Hum & Tierce: Plain Bob Minor compared with 60 independently derived rows. Partials measured within 2.2 cents of what the page says.
- House rules (`npm run check`): no em dashes, no letterspaced capitals, no zero-padded counters, no AI credits.

## Known limits, accepted
- **Averse:** painted letters have slightly stepped edges up close, because the road is drawn at a lower resolution to hold 60 fps. The figures in the dry ending are simple.
- **Beaufort:** on desktop some artwork still passes behind the wind barbs (forces 2, 4, 9 and 12). At full breath, "spread" on an upright force 11 is hard to read.
- **Still Standing:** the opening year on the resting Crystal Palace and Singer pages is seen edge-on.
- **Oatway:** very tight clusters of stations can get odd routes, and on crowded maps a label can touch a stop. A phone held sideways shows only a strip of the dish.
- **Hum & Tierce:** striking in the very instant the page appears costs one slow frame. On a phone held sideways the bell can be rung but not redrawn; the page asks you to turn it upright. On a few extreme shapes a handle's name hides until you touch it.

## Not verified
- **Nobody has listened to any sound.** It was checked by measurement only.
- **No real phone or tablet was used.** Touch and rotation were emulated.
- **Only Chrome was tested.** Safari and Firefox were not.
- **Nobody has cut and folded the Still Standing sheet.** Its geometry was checked by calculation.
- Beaufort's microphone was tested with a simulated one.
