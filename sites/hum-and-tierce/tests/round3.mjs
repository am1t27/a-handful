// Round 2's list. PART=gift|phone|impact|tower|size
const go = (page, id, p) => page.evaluate(([id, p]) => { const e = document.getElementById(id); scrollTo({ top: e.offsetTop + p * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, [id, p]);
export default async (page, shot, { w, h }) => {
  const P = process.env.PART;
  if (P === 'gift') { await page.goto(page.url() + '?bell=czeaf0eehsjs&text=Rung+for+Ada%2C+1843'); await page.waitForFunction('window.__ready === true'); await page.waitForTimeout(900); await shot('g0'); await page.locator('.gift .big').click(); for (const t of [500, 1400, 1300, 900, 2600]) { await page.waitForTimeout(t); await shot('g' + (t === 1400 ? 1 : t === 1300 ? 2 : t === 900 ? 3 : t === 2600 ? 4 : 'ring')); } }
  if (P === 'hero') { await page.waitForTimeout(2600); await shot('hero'); }
  if (P === 'impact') { // step the clapper by hand to the frame of the blow, for every shape
    await page.waitForTimeout(2500);
    for (const [i, n] of [[0, 'true'], [1, 'gong'], [2, 'steeple'], [3, 'cow']]) {
      await page.locator('.shapes button').nth(i).click(); await page.waitForTimeout(1100); const g = await page.locator('.clapper-grip').boundingBox();
      await page.mouse.move(g.x + 44, g.y + 44); await page.mouse.down(); await page.mouse.move(g.x - 420, g.y - 60, { steps: 6 });
      const r = await page.evaluate(() => new Promise((done) => { const c = __bell.clapper, was = __bell.lastHit; let n = 0, held = 0; document.querySelector('.clapper-grip').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); const f = () => { n++; if (c.rest > 0) { held++; if (held === 1) { window.__frozen = true; } } if (n > 90 || (held && c.rest <= 0)) return done({ frames: n, held, max: +c.max.toFixed(3) }); requestAnimationFrame(f); }; requestAnimationFrame(f); }));
      await page.mouse.up(); await page.evaluate(() => { __bell.clapper.held = true; __bell.clapper.angle = -__bell.clapper.max; }); await page.waitForTimeout(200); await shot('i-' + n); await page.evaluate(() => { __bell.clapper.held = false; }); console.log('  ', n, JSON.stringify(r)); await page.waitForTimeout(1500);
    }
  }
  if (P === 'tower') { await go(page, 'tower', 0.5); await page.waitForTimeout(900); await shot('t0'); await page.getByText('Go Plain Bob', { exact: true }).click(); await page.waitForTimeout(9000); await shot('t9'); }
  if (P === 'course') { await go(page, 'tower', 0.5); await page.waitForTimeout(700); await page.getByText('Go Plain Bob', { exact: true }).click(); await page.waitForFunction(() => document.querySelector('.home-say').textContent, null, { timeout: 150000 }); await page.waitForTimeout(500); const d = page.waitForEvent('download'); await page.locator('.take-line').click(); console.log('  ', await page.locator('.home-say').textContent(), (await d).suggestedFilename()); await (await d).saveAs('previews/wip/ht-line.svg'); await shot('course'); }
  if (P === 'walk') for (const [id, p] of [['tuning', 1.3], ['tuning', 1.5], ['tuning', 1.7], ['tower', 1.3], ['tower', 1.6]]) { await page.evaluate(([id, p]) => { const e = document.getElementById(id); scrollTo({ top: e.offsetTop + e.offsetHeight - innerHeight + (p - 1) * innerHeight, behavior: 'instant' }); }, [id, p]); await page.waitForTimeout(800); await shot('w-' + id + p); }
  if (P === 'size') { const out = []; for (const id of ['loam', 'tuning', 'weather']) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300); await go(page, id, 0.5); await page.waitForTimeout(500); for (const [a, b] of [[1024, 768], [820, 1180], [1440, 900]]) { await page.setViewportSize({ width: a, height: b }); await page.waitForTimeout(500); out.push(`${id}@${a}: ${await page.evaluate((id) => { const e = document.getElementById(id); return ((scrollY - e.offsetTop) / (e.offsetHeight - innerHeight)).toFixed(2); }, id)}`); } } console.log('  place kept at 0.50:', out.join('  ')); }
};
