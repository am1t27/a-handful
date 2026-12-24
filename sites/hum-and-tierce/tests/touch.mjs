// Real touch events through the protocol: a swipe over a string scrolls and stays silent, a sideways stroke bows, a tap answers.
export default async (page, shot, { ctx }) => {
  const cdp = await ctx.newCDPSession(page), bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const y = () => page.evaluate(() => scrollY), bowed = () => page.evaluate(() => !!document.querySelector('.string.bowed'));
  await page.evaluate(() => { const e = document.getElementById('tuning'); scrollTo({ top: e.offsetTop + 300, behavior: 'instant' }); }); await page.waitForTimeout(600);
  const b = await page.locator('.string').nth(1).boundingBox(), x = b.x + b.width * 0.6, cy = b.y + b.height / 2, y0 = await y();
  await t('touchStart', x, cy); let rang = false; for (let i = 1; i <= 12; i++) { await t('touchMove', x, cy - i * 14); await page.waitForTimeout(16); rang ||= await bowed(); } await t('touchEnd'); await page.waitForTimeout(300);
  ok(!rang, 'a swipe bowed the string'); ok((await y()) - y0 > 60, `a swipe did not scroll: ${(await y()) - y0}`);
  await page.waitForTimeout(500); const c = await page.locator('.string').nth(1).boundingBox(), cy2 = c.y + c.height / 2;
  await t('touchStart', x - 80, cy2); for (let i = 1; i <= 10; i++) { await t('touchMove', x - 80 + i * 14, cy2); await page.waitForTimeout(16); } ok(await bowed(), 'a sideways stroke did not bow'); await t('touchEnd'); await page.waitForTimeout(900); ok(!(await bowed()), 'the bow did not lift');
  await t('touchStart', x, cy2); await page.waitForTimeout(40); await t('touchEnd'); await page.waitForTimeout(120); ok(await bowed(), 'a tap gave no stroke'); await page.waitForTimeout(900); ok(!(await bowed()), 'the tap never ended');
  // The hero: a swipe that starts on empty drawing scrolls, a drag on a handle does not.
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(600);
  const h = await page.locator('.handle[aria-label=Waist]').boundingBox(), w0 = await page.evaluate(() => __bell.bell.params.waist);
  const waist = () => page.evaluate(() => __bell.bell.params.waist);
  await t('touchStart', h.x + 22, h.y + 22); for (let i = 1; i <= 10; i++) { await t('touchMove', h.x + 22 - i * 5, h.y + 22 + (i % 2)); await page.waitForTimeout(16); } await t('touchEnd');
  ok((await waist()) !== w0, 'a sideways drag did not move the waist'); ok((await y()) === 0, 'a sideways drag scrolled the page');
  // A swipe up the page that happens to start on a handle, or on the clapper, belongs to the page.
  await page.waitForTimeout(700); const w1 = await waist(), k = await page.locator('.handle[aria-label=Waist]').boundingBox();
  await t('touchStart', k.x + 22, k.y + 22); for (let i = 1; i <= 12; i++) { await t('touchMove', k.x + 22, k.y + 22 - i * 16); await page.waitForTimeout(16); } await t('touchEnd'); await page.waitForTimeout(300);
  ok((await waist()) === w1, 'a swipe changed the bell'); ok((await y()) > 60, 'a swipe from a handle did not scroll');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(500); const c0 = await page.locator('.clapper-grip').boundingBox();
  await t('touchStart', c0.x + 44, c0.y + 44); for (let i = 1; i <= 12; i++) { await t('touchMove', c0.x + 44, c0.y + 44 - i * 16); await page.waitForTimeout(16); } await t('touchEnd'); await page.waitForTimeout(300); ok((await y()) > 60, 'a swipe from the clapper did not scroll');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(500);
  await t('touchStart', 60, 560); for (let i = 1; i <= 10; i++) { await t('touchMove', 60, 560 - i * 20); await page.waitForTimeout(16); } await t('touchEnd'); await page.waitForTimeout(300); ok((await y()) > 80, 'the drawing traps scrolling');
  console.log(bad.length ? '  FAILED ' + bad.join('; ') : '  touch works');
};
