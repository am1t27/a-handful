// The two pixel-exact checks, on Chrome's software canvas. The accelerated canvas may smooth the same
// edge in two slightly different ways from one frame to the next, which is noise for this purpose.
import { acquire, release } from '../../../tools/lock.mjs';
import prove from './prove.mjs';
const { chromium } = await import('playwright-core');
await acquire('beaufort exact');
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-accelerated-2d-canvas'] });
try {
  for (const [part, url, reducedMotion] of [['heal', '?freeze=3', 'no-preference'], ['calmer', '', 'reduce']]) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion }), page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('  pageerror ' + e));
    await page.goto('http://localhost:4170/beaufort/' + url); await page.waitForFunction('window.__ready === true');
    process.env.PART = part; await prove(page, async () => {}, { ctx, w: 1280, h: 800 }); await ctx.close();
  }
} finally { await b.close(); release(); }
process.exit(0);
