// The very first strike on a fresh page, at several moments after it is ready: longest frame, and how long until a sound starts.
export default async (page) => {
  await page.addInitScript(() => { const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer?.duration > 0.5) window.__heard ??= performance.now(); return s.apply(this, a); }; });
  const out = [];
  for (const wait of [0, 300, 1000, 3000]) {
    await page.goto(page.url().split('?')[0] + '?n=' + wait); await page.waitForFunction('window.__ready === true'); await page.waitForTimeout(wait);
    const w = page.evaluate(() => new Promise((d) => { let last = 0, m = 0, n = 0, at = 0; addEventListener('keydown', () => { at = performance.now(); window.__heard = undefined; }, { once: true, capture: true }); const f = (t) => { if (last) m = Math.max(m, t - last); last = t; ++n < 80 ? requestAnimationFrame(f) : d({ frame: Math.round(m), sound: window.__heard ? Math.round(window.__heard - at) : 'none' }); }; requestAnimationFrame(f); }));
    await page.waitForTimeout(60); await page.keyboard.press('Space'); const r = await w; out.push(`${wait} ms: longest frame ${r.frame}, sound after ${r.sound}`);
  }
  console.log('   ' + out.join('\n   '));
};
