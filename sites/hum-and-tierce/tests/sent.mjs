// A bell somebody sent: every way out of the opening, the sender's own reload, and the version without WebGL.
const Q = '?bell=czeaf0eehsjs&text=Rung+for+Ada%2C+1843';
export default async (page, shot) => {
  const base = page.url().split('?')[0], open = async (q = Q) => { await page.goto('about:blank'); await page.goto(base + q); await page.waitForFunction('window.__ready === true'); await page.waitForTimeout(400); };
  const state = () => page.evaluate(() => ({ sent: document.documentElement.classList.contains('sent'), nav: getComputedStyle(document.querySelector('.measure')).visibility, y: Math.round(scrollY) })), bad = [];
  for (const k of ['End', 'PageDown', 'ArrowDown', 'Space', 'Tab']) {
    await open(); if (!(await state()).sent) bad.push('did not open as a gift'); for (let i = 0; i < (k === 'Tab' ? 14 : k === 'ArrowDown' ? 3 : 1); i++) await page.keyboard.press(k); await page.waitForTimeout(k === 'Space' ? 6500 : 2400);
    const s = await state(); if (s.y > 30 || k === 'Space') { if (s.sent || s.nav !== 'visible') bad.push(k + ' left the panel up ' + JSON.stringify(s)); } console.log('  ', k, JSON.stringify(s));
  }
  await open(''); await page.evaluate(() => document.querySelector('[data-take=link]').click()); await page.waitForTimeout(300); await page.reload(); await page.waitForFunction('window.__ready === true'); await page.waitForTimeout(300); if ((await state()).sent) bad.push('the sender gets their own gift'); console.log('   sender reloads:', new URL(page.url()).search, JSON.stringify(await state()));
  await page.evaluate(() => sessionStorage.clear()); await open(Q + '&nogl'); await shot('nogl'); await page.locator('.gift .big').click(); await page.waitForTimeout(5000); await shot('nogl-after');
  console.log(bad.length ? '  FAILED ' + bad.join('; ') : '  every way out works');
};
