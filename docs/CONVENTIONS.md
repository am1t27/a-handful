# Conventions for every site

## Files
- Everything a site needs lives in `sites/<slug>/`: `index.html`, `src/`, `public/`, `package.json`, `vite.config.ts` (`base: './'`), `tsconfig.json`, `README.md`, and `blender/` if used. No imports from outside that folder.
- Vanilla TypeScript, Vite, and only the libraries the site needs (three, gsap, lenis, opentype.js are fine). Fonts through `@fontsource*` packages or files in `public/fonts`. No network requests at runtime.
- Do not run `npm install` inside a site folder. Add dependencies from the project root with `node tools/lock.mjs npm install <pkg> -w sites/<slug>` (the lock stops two sessions installing at once). three, gsap, lenis, vite, typescript and the fonts named in your spec are already installed.
- Do not touch another site's folder, the root `package.json` scripts, or `tools/`.

## Writing and labels (hard rules)
- Never use the em dash character (U+2014), in copy, code comments, docs or commit text. Use commas, colons, parentheses or a hyphen.
- No uppercase letterspaced labels or eyebrows above headings. No monospace micro labels. No zero-padded counters, no "2 / 6" counters. No meta lines joined with middle dots. No arrow glyph tacked onto buttons.
- Captions are sentence case, upright. Show position visually (a rail, the layout).
- Sentence case for UI. Plain verbs. No invented testimonials, statistics or awards. Real-world facts only from `research/facts.md`.
- No credit to any AI tool anywhere.

## Look (avoid)
Cream with a high-contrast serif and terracotta; near-black with one acid accent; hairline broadsheet; rounded card kits; glass; glowing blobs; fade-up on every section; one italic or coloured word in a headline.

## Quality floor
- Semantic HTML with real text in the DOM, landmarks, one h1, skip link, visible focus.
- Works by keyboard. Every drag or hold has a button or slider equivalent.
- `prefers-reduced-motion`: the composition stays, continuous motion stops or becomes a still per state.
- No WebGL: a designed static fallback, not an error message. `?nogl` forces it for testing.
- Sound only after a gesture, with a visible mute.
- Native scroll stays native. Hold or drag interactions must not trap touch scrolling.
- devicePixelRatio capped (2 desktop, 1.5 or lower on phones, adaptive if frames are slow). Pause rendering when the tab is hidden. No allocations in frame loops.
- Layout holds at 1920x1080, 1440x900, 1280x800, 768x1024, 390x844, 360x800 with no horizontal overflow.
- Every button and link does something real.
- A back link to the gallery: `<a href="../">` with text that fits the site. In dev it may 404, that is fine.

## Test hooks
- `window.__ready = true` once assets are loaded and the first frame has drawn.
- `?freeze=<seconds>` renders a deterministic still at that time where practical. `?seed=<n>` for anything random.
- Log one line with the WebGL renderer string in dev only.

## Tools (run from the project root)
- Build a site: `npm run build -w sites/<slug>`; serve everything built: `node tools/serve.mjs` on http://localhost:4170 (`/averse/`, `/hum-and-tierce/` and so on). It serves `sites/<slug>/dist` directly, so rebuild and reload is enough. It is probably already running.
- Screenshot: `node tools/shot.mjs <url> --size 1440x900 --scroll 0,0.25,0.5 --out previews/wip/<slug>-name`. See `--help`. It takes the GPU lock by itself, so it may wait for other people. Screenshots are downscaled with `--scale`, use 0.5 for quick looks.
- Script an interaction: `node tools/shot.mjs <url> --script path/to/steps.mjs` where the module exports `default async (page, shot) => {}`.
- Blender: `node tools/lock.mjs .venv-blender/bin/python sites/<slug>/blender/script.py`. Save the `.blend` next to the script.
- Include a favicon in `public/`, or every page logs a 404.
- Playwright drives the installed Chrome (`channel: 'chrome'`) with a throwaway profile. Never open the user's own Chrome from a build script.
