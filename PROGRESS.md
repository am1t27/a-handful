# Progress

All five websites and the gallery are built, reviewed three times each, and tested. Scores and what the reviews changed are in [docs/REVIEWS.md](docs/REVIEWS.md), test results and known limits in [docs/VERIFICATION.md](docs/VERIFICATION.md).

## Decisions
- One self-contained Vite and TypeScript app per site, with no shared imports, so any folder can be lifted out.
- `npm run build` assembles the gallery and the sites into one static `dist/`.
- Feel and frame rate are checked by hand in a real browser window at device ratio 2. The viewport matrix runs in headless Chrome, because a desktop window will not shrink to 360 pixels.
- `tools/lock.mjs` allows one GPU browser or Blender render at a time, which 8 GB of memory needs.

## Lessons worth keeping
- Screenshots at device ratio 1 hide slow loading and low frame rates. Always test at ratio 2 as well.
- Read painted and canvas lettering letter by letter. "AVFRSF" was approved once.
- Reach every section by scrolling, not only by links. Layout faults hid there.

## Open
- Nobody has listened to the sound, used a real phone, tried Safari or Firefox, or cut and folded the Still Standing sheet.
