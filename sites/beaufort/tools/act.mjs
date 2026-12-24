// Script for tools/shot.mjs: use the page the way a visitor would and photograph what happens.
const at = (page, n, t) => page.evaluate(([n, t]) => {
  const s = [...document.querySelectorAll('.plate')], H = document.querySelector('#sheet').offsetHeight, y0 = s[n].offsetTop, T = n === 0 ? 0 : H * (n === 13 ? 1.1 : 0.6), U = H * (n === 13 ? 1.9 : 1.55);
  scrollTo({ top: t != null ? y0 + T * t : n === 0 ? 0 : n === 13 ? y0 + T + H * 0.25 : y0 + (U + T) / 2, behavior: 'instant' });
}, [n, t]).then(() => page.waitForTimeout(90));

export default async (page, shot, { w, h, ctx }) => {
  const want = (process.env.DO || 'hero,wipes,gust,ask,print,end').split(',');
  if (want.includes('hero')) await shot('hero');
  if (want.includes('wipes')) for (const [n, t] of [[1, 0.5], [6, 0.45], [12, 0.6], [13, 0.45]]) { await at(page, n, t); await shot('wipe' + n); }
  if (want.includes('gust')) for (const n of (process.env.G || '0,3,5,9').split(',').map(Number)) {
    await at(page, n); await page.mouse.move(w * 0.5, h * 0.5); await page.mouse.down(); await page.waitForTimeout(750); await shot('gust' + n); await page.mouse.up(); await page.waitForTimeout(1500);
  }
  if (want.includes('ask')) {
    await at(page, 0); await page.click('#ask'); await page.waitForTimeout(150); await shot('ask');
    await page.click('[data-see="6"]'); await page.waitForTimeout(3600); await shot('chosen');
    console.log('  focus after choosing: ' + await page.evaluate(() => document.activeElement?.textContent));
  }
  if (want.includes('print')) {
    if (!want.includes('ask')) await at(page, Number(process.env.P || 5));
    await page.click('.plate.now [data-take]'); await page.waitForTimeout(300);
    const b = await (await page.$('#puff')).boundingBox();
    await page.mouse.move(b.x + 10, b.y + 10); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up(); await page.waitForTimeout(1300);
    await shot('press');
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.click('#save')]);
    await d.saveAs(`previews/wip/beaufort-${d.suggestedFilename()}`); console.log('  poster ' + d.suggestedFilename());
    await page.keyboard.press('Escape');
  }
  if (want.includes('end')) {
    await page.evaluate(() => { document.querySelector('#colophon').scrollIntoView({ behavior: 'instant' }); }); await page.waitForTimeout(150); await shot('colophon');
    await page.evaluate(() => scrollTo({ top: 1e9, behavior: 'instant' })); await page.waitForTimeout(150); await shot('notes');
  }
  void ctx;
};
