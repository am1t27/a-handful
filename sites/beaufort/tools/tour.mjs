// Script for tools/shot.mjs: visit plates and tile the frames into one sheet.
// STOPS="0,1,2.5t" (n = resting plate, n+t suffix = that far through the wipe into n), COLS, NAME, ONE=1 keeps single files
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
export default async (page, shot, { w, h }) => {
  const stops = (process.env.STOPS || '0,1,2,3,4,5,6,7,8,9,10,11,12,13').split(','), cols = Number(process.env.COLS || 4);
  const dir = mkdtempSync(path.join(os.tmpdir(), 'bft-'));
  const go = async (s) => {
    const [n, t] = s.split('t').map(Number);
    await page.evaluate(([n, t]) => {
      const secs = [...document.querySelectorAll('.plate')], H = document.querySelector('#sheet').offsetHeight, y0 = secs[n].offsetTop, T = n === 0 ? 0 : H * (n === 13 ? 1.1 : 0.6), U = H * (n === 13 ? 1.9 : 1.55);
      const y = t !== undefined && !Number.isNaN(t) ? y0 + T * t : n === 0 ? 0 : n === 13 ? y0 + T + H * 0.25 : y0 + (U + T) / 2;
      scrollTo({ top: y, behavior: 'instant' });
    }, [n, t]);
    await page.waitForTimeout(90);
  };
  let i = 0;
  for (const s of stops) {
    await go(s);
    writeFileSync(path.join(dir, String(i++).padStart(3, '0') + '.jpg'), await page.screenshot({ type: 'jpeg', quality: 90 }));
    if (process.env.ONE) await shot(s);
  }
  const tw = Number(process.env.TW || 480), rows = Math.ceil(stops.length / cols);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, '%03d.jpg'), '-vf', `scale=${tw}:-2,tile=${cols}x${rows}:padding=6:color=white`, '-frames:v', '1', '-q:v', '3', `previews/wip/beaufort-${process.env.NAME || 'tour'}-${w}x${h}.jpg`]);
};
