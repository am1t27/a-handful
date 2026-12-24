// The things round 1 found: the opening, wide shapes against the words, handovers, the tower's paper. PART=open|hero|flow|tower
const go = (page, id, p) => page.evaluate(([id, p]) => { const e = document.getElementById(id); scrollTo({ top: e.offsetTop + p * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, [id, p]);
const GONG = { lip: 0.7, height: 0.36, waist: 0.88, shoulder: 0.78, thickness: 0.044, flare: 0.1 }, COW = { lip: 0.42, height: 1.05, waist: 0.86, shoulder: 0.72, thickness: 0.05, flare: 0 };
export default async (page, shot) => {
  const P = process.env.PART || 'open', set = (q) => page.evaluate((q) => __bell.setBell(q), q);
  if (P === 'open') { await page.reload(); await page.waitForFunction('window.__ready === true'); const t0 = Date.now(); for (const t of [250, 700, 1300, 2000, 2600, 3300]) { await page.waitForTimeout(Math.max(0, t - (Date.now() - t0))); await shot('o' + t); } }
  if (P === 'hero') {
    await page.waitForTimeout(2600);
    const w = await page.locator('.handle[aria-label=Waist]').boundingBox(); await page.mouse.move(w.x + 22, w.y + 22); await page.mouse.down(); await page.mouse.move(w.x - 120, w.y + 22, { steps: 8 }); await page.waitForTimeout(400); await shot('waist-held'); await page.mouse.up(); await page.waitForTimeout(1300); await shot('waist-let-go');
    await set(GONG); await page.waitForTimeout(1200); await shot('gong');
  }
  if (P === 'flow') for (const [n, q] of [['true', null], ['gong', GONG], ['cow', COW]]) { if (q) await set(q); for (const [id, p] of [['pour', 1], ['weather', 0.5], ['commission', 1]]) { await go(page, id, p); await page.waitForTimeout(650); await shot(`${n}-${id}`); } }
  if (P === 'hand') for (const [id, p] of [['loam', 1.25], ['pour', 1.12], ['pour', 1.2], ['tuning', 1.35], ['tuning', 1.48], ['tower', 1.5]]) { await go(page, id, p); await page.waitForTimeout(650); await shot(`${id}-${String(p).replace('.', '_')}`); }
  if (P === 'tower') { await go(page, 'tower', 0.5); await page.waitForTimeout(900); await shot('blank'); await page.getByText('Go Plain Bob', { exact: true }).click(); await page.waitForTimeout(6000); await shot('ring6'); await page.waitForTimeout(12000); await shot('ring18'); }
};
