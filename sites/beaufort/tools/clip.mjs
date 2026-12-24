// Record 8 seconds: the first plate and its one soft breath, then up to force 8 with a gust at force 5, frame by frame on a clock of our own,
// so the clip is smooth however slow the capture is. node sites/beaufort/tools/clip.mjs [out.webm]
import { mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os'; import path from 'node:path';
import { acquire, release } from '../../../tools/lock.mjs';
const { chromium } = await import('playwright-core');
const out = process.argv[2] || 'previews/beaufort/clip.webm', FPS = 30, SECS = 8, dir = mkdtempSync(path.join(os.tmpdir(), 'bft-clip-'));
await acquire('beaufort clip');
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await page.addInitScript(() => {
    let q = [], now = 0, id = 0; const real = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => { q.push(f); return ++id; };
    window.__tick = (ms) => { now += ms; const r = q; q = []; for (const f of r) f(now); };
    const boot = () => { if (!window.__ready) { window.__tick(16.67); real(boot); } }; real(boot);
  });
  await page.goto('http://localhost:4170/beaufort/'); await page.waitForFunction('window.__ready === true');
  const stops = await page.evaluate(() => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => { const H = document.querySelector('#sheet').offsetHeight; return n ? document.querySelector('#force-' + n).offsetTop + (H * 1.55 + H * 0.6) / 2 : 0; }));
  const LEAD = 2, GUST = LEAD + (6 * 5) / 8;
  for (let i = 0; i < FPS * SECS; i++) {
    const t = i / FPS, f = Math.max(0, Math.min(8, ((t - LEAD) / (SECS - LEAD - 1 / FPS)) * 8)), n = Math.min(7, Math.floor(f));
    const v = f - n, e = v - Math.sin(v * Math.PI * 2) * 0.11, y = stops[n] + (stops[n + 1] - stops[n]) * e; // lingers a little on each plate
    const down = i === Math.round((GUST - 0.42) * FPS), up = i === Math.round((GUST + 0.12) * FPS);
    await page.evaluate(([y, down, up, breath]) => {
      if (breath) window.__breath?.();
      if (down) dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
      if (up) dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
      scrollTo({ top: y, behavior: 'instant' }); window.__tick(16.67); window.__tick(16.67);
    }, [y, down, up, i === 6]);
    writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.jpg'), await page.screenshot({ type: 'jpeg', quality: 93 }));
  }
} finally { await b.close(); release(); }
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-row-mt', '1', '-cpu-used', '4', '-pix_fmt', 'yuv420p', '-an', out]);
console.log('saved ' + out);
process.exit(0);
