// A fresh shared link, short and full length, on the usual bell and a narrow tall one: first paints, the held view, and after Ring it.
export default async (page, shot, { w }) => {
  const base = page.url().split('?')[0], bells = await page.evaluate(() => { const out = {}; document.querySelector('[data-take=link]').click(); out.true = new URL(location.href).searchParams.get('bell'); out.kg = Math.round(__bell.bell.weight); __bell.setBell({ lip: 1.013, height: 1.12, waist: 0.6, shoulder: 0.42 }); document.querySelector('[data-take=link]').click(); out.tall = new URL(location.href).searchParams.get('bell'); out.tallW = __bell.bell.weight; return out; });
  await page.addInitScript(() => { window.__seen = []; const f = () => { const h = document.querySelector('h1'); if (h) { const s = getComputedStyle(h); let o = 1; for (let e = h; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; if (document.documentElement.classList.contains('sent') && !document.documentElement.classList.contains('opening') && s.visibility !== 'hidden' && o > 0.01) window.__seen.push(Math.round(performance.now())); } requestAnimationFrame(f); }; f(); });
  await page.evaluate(() => sessionStorage.clear());
  for (const [n, b, t] of [['short', bells.true, 'Rung for Ada, 1843'], ['tall', bells.tall, 'Rung for Ada, 1843'], ['full', bells.true, 'For Ada, who rang them first'], ['talfull', bells.tall, 'For Ada, who rang them first']]) {
    await page.goto(base + `?bell=${b}&text=${encodeURIComponent(t)}`, { waitUntil: 'commit' }); await page.waitForFunction('window.__ready === true'); await page.waitForTimeout(500); await shot(n + '-0');
    const spin = () => page.evaluate(() => +__bell.stage.bronze.rotation.y.toFixed(3)), a = await spin(); await page.waitForTimeout(2300); const c = await spin(); let far = null; if (n === 'talfull') { await page.waitForTimeout(7000); far = await spin(); await shot(n + '-end'); }
    const s = await page.evaluate(() => ({ arc: +(__bell.stage.words.span(__bell.bell.profile) * 6.2832).toFixed(2), fit: +__bell.stage.words.fit.toFixed(2), w: __bell.bell.weight, hero: window.__seen.length }));
    console.log(`   ${w} ${n}: arc ${s.arc} at size ${s.fit}, spin ${a} then ${c}${far === null ? '' : ' then ' + far}, frames with the headline ${s.hero}`, b === bells.tall ? `weight ${bells.tallW.toFixed(2)} sent, ${s.w.toFixed(2)} received` : '');
    if (n === 'tall') { await page.locator('.gift .big').click(); await page.waitForTimeout(2500); await shot(n + '-rung'); await page.waitForTimeout(4500); await shot(n + '-after'); }
  }
};
