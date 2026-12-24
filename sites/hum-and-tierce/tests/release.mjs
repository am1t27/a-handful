// Pull a handle, let go, and strike within 60 ms: the longest frame and whether the blow is heard. Then the sent bell.
export default async (page, shot) => {
  await page.waitForTimeout(3000); const worst = [];
  for (const dx of [30, -40, 55, -25, 40]) {
    const b = await page.locator('.handle[aria-label=Waist]').boundingBox(); await page.mouse.move(b.x + 22, b.y + 22); await page.mouse.down(); await page.mouse.move(b.x + 22 + dx, b.y + 22, { steps: 8 });
    const w = page.evaluate(() => new Promise((d) => { let last = performance.now(), m = 0, n = 0; const f = (t) => { m = Math.max(m, t - last); last = t; ++n < 70 ? requestAnimationFrame(f) : d(Math.round(m)); }; requestAnimationFrame((t) => { last = t; requestAnimationFrame(f); }); }));
    await page.mouse.up(); await page.waitForTimeout(40); await page.keyboard.press('Space'); worst.push(await w); await page.waitForTimeout(900);
  }
  console.log('   longest frame after release and strike, ms:', worst.join(' '));
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto(page.url().split('?')[0] + '?bell=czeaf0eehsjs&text=Rung+for+Ada'); await page.waitForFunction('window.__ready === true'); await page.waitForTimeout(500); await shot('r0'); await page.locator('.gift .see').click(); await page.waitForTimeout(500); await shot('r1');
  console.log('   reduced motion, sent bell opens the drawing at once:', await page.evaluate(() => !document.documentElement.classList.contains('sent') && getComputedStyle(document.querySelector('h1')).visibility));
};
