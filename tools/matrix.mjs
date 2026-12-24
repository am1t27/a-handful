// Loads one built page at every required viewport, scrolls through it, and reports overflow, console problems and load time.
// node tools/matrix.mjs <path, e.g. averse/> [--reduced]     writes docs/results/<slug>.json
import path from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { acquire, release } from './lock.mjs';
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve(import.meta.dirname, '..', '.pw');
const { chromium } = await import('playwright-core');
const slug = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '';
const reduced = process.argv.includes('--reduced');
const sizes = [[1920, 1080, 1], [1440, 900, 2], [1280, 800, 1], [768, 1024, 2], [390, 844, 2], [360, 800, 2]];
await acquire('matrix ' + slug);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const rows = [];
try {
  for (const [width, height, deviceScaleFactor] of sizes) {
    const touch = width < 800;
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: touch, isMobile: touch, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage(), problems = new Set();
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.add(m.text().slice(0, 160)));
    page.on('pageerror', (e) => problems.add('pageerror ' + String(e).slice(0, 160)));
    page.on('response', (r) => r.status() >= 400 && problems.add(`http ${r.status()} ${r.url()}`));
    page.on('request', (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && u.hostname !== 'localhost') problems.add('outside request ' + u.host); });
    const t0 = Date.now();
    await page.goto('http://localhost:4170/' + slug, { waitUntil: 'load' });
    const ready = await page.waitForFunction('window.__ready === true', null, { timeout: 15000 }).then(() => Date.now() - t0, () => null);
    let overflow = 0;
    for (const f of [0.25, 0.5, 0.75, 1, 0]) {
      overflow = Math.max(overflow, await page.evaluate(async (k) => { const d = document.documentElement; scrollTo({ top: (d.scrollHeight - innerHeight) * k, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 220)); return d.scrollWidth - d.clientWidth; }, f));
    }
    rows.push({ size: `${width}x${height}`, ratio: deviceScaleFactor, readyMs: ready, overflowPx: overflow, problems: [...problems] });
    await ctx.close();
  }
} finally { await browser.close(); release(); }
mkdirSync('docs/results', { recursive: true });
writeFileSync(`docs/results/${slug.replace('/', '') || 'gallery'}${reduced ? '-reduced' : ''}.json`, JSON.stringify(rows, null, 1));
console.log(slug || 'gallery', rows.map((r) => `${r.size}: ready ${r.readyMs} ms, overflow ${r.overflowPx}, ${r.problems.length ? r.problems.join('; ') : 'clean'}`).join('\n  '));
