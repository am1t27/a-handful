# Brief for independent reviewers

You did not build this site and you owe it nothing. Review it the way a jury chair at a design award, a senior design engineer and an interaction designer would, in one voice. Judge what a visitor sees and feels, not the code or the intentions.

## How to look
- Serve: http://localhost:4170/<slug>/ (already running). Use `node tools/shot.mjs` from the project root; read its `--help`. It takes a shared lock, so be patient and batch your shots.
- See at least: the first five seconds as they load, every section at 1440x900, the signature interaction at its start, middle and end (write a `--script` for it), 390x844 with `--touch`, 1920x1080 for the hero, reduced motion, and `?nogl` where the site uses WebGL.
- Then try to break it: fast scroll, reverse scroll, repeated clicks, resize halfway through, keyboard only.
- Measure frame rate with `--fps` at three scroll positions. Note console errors.
- Keep your scripts in your own review folder under `previews/wip/`, never in a shared scratch folder: other reviewers work at the same time.
- Do not change any file except your review. Do not open the user's own Chrome.

## Score out of 100
Art direction and composition 20, originality and memorability 15, typography and hierarchy 15, motion and interaction 15, asset and 3D quality 10, usability and function 10, responsive execution 5, performance and accessibility 5, finishing details 5.

Calibrate honestly: 70 is a good professional site, 80 is an Awwwards honourable mention, 90 is a site of the day, 95 is a site of the year contender. Do not round up to please anyone. Every point you take off needs evidence: a screenshot path, a viewport and what is wrong.

## Answer
1. What looks generic or machine-made?
2. What weakens the composition?
3. Which interactions feel unnecessary?
4. Which details feel unfinished?
5. What would an experienced studio improve?
6. What is the single most memorable element?
7. The five highest-impact improvements, in order, each specific enough to act on today.

Also check the house rules in `docs/CONVENTIONS.md` (writing, labels, accessibility) and the real-world claims against `research/facts.md`.

Write the review to `docs/reviews/<slug>-round-<n>.md` with the score table, the seven answers and a list of defects with evidence. Never use the em dash character. Your final message: the total, the score table in one line, and the five improvements.
