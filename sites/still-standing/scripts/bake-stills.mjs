// Takes the pictures the no-WebGL version uses, from the real thing. From the project root, after a build:
//   node tools/shot.mjs "http://localhost:4170/still-standing/?freeze&n=2" --wait 0 --script sites/still-standing/scripts/bake-stills.mjs --out previews/wip/bake
import { readFileSync, writeFileSync } from 'node:fs';
const IDS = ['crystal-palace', 'pennsylvania-station', 'singer-building', 'hall-of-nations', 'nakagin-capsule-tower'];
const JOBS = [['cover', 'spread=0'], ...IDS.flatMap((id, i) => [[`${id}-shut`, `spread=${i + 1}&open=0`], [`${id}-open`, `spread=${i + 1}&open=1`]]), ['blank', 'spread=6'], ['print-flat', 'spread=7&fold=0'], ['print-low', 'spread=7&fold=0.34'], ['print-high', 'spread=7&fold=0.68'], ['print-up', 'spread=7&fold=1']];
// ONLY=singer,print bakes just the names that start with those.
const only = process.env.ONLY?.split(','), jobs = only ? JOBS.filter(([n]) => only.some((o) => n.startsWith(o))) : JOBS;
export default async (page) => {
  let total = 0; const corners = JSON.parse(readFileSync(new URL('../src/stills-corners.json', import.meta.url)));
  for (const [size, w, h, dpr] of [['wide', 1600, 1000, 1.25], ['tall', 480, 1000, 1.6]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const [name, query] of jobs) {
      await page.goto(`http://localhost:4170/still-standing/?freeze&bare&n=22&dpr=${dpr}&${query}`);
      await page.waitForFunction('window.__ready === true', null, { timeout: 20000 });
      const data = await page.evaluate(() => { window.__stage.still(); return document.querySelector('canvas').toDataURL('image/webp', 0.8); });
      if (name === 'blank') corners[size] = [w, h, ...(await page.evaluate(() => window.__corners()))];
      const buf = Buffer.from(data.split(',')[1], 'base64'); total += buf.length;
      writeFileSync(new URL(`../public/stills/${name}-${size}.webp`, import.meta.url), buf);
    }
  }
  writeFileSync(new URL('../src/stills-corners.json', import.meta.url), JSON.stringify(corners));
  console.log(`baked ${jobs.length * 2} stills, ${(total / 1e6).toFixed(1)} MB`);
};
