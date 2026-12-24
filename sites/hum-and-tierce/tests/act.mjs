// Things in motion: a bowed partial, the method mid-ring, a long inscription, the mute button.
const go = (page, id, p) => page.evaluate(([id, p]) => { const e = document.getElementById(id); scrollTo({ top: e.offsetTop + p * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, [id, p]);
export default async (page, shot) => {
  await go(page, 'tuning', 0.5); await page.waitForTimeout(700);
  const rows = page.locator('.string');
  for (const k of [0, 1, 2, 3, 4]) { const b = await rows.nth(k).boundingBox(); await page.mouse.move(b.x + b.width * 0.5, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width * 0.7, b.y + b.height / 2, { steps: 30 }); await page.waitForTimeout(300); await shot('bow' + k); await page.mouse.up(); await page.waitForTimeout(100); }
  await go(page, 'tower', 0.6); await page.waitForTimeout(500);
  await page.getByText('Go Plain Bob', { exact: true }).click(); await page.waitForTimeout(1500); await shot('raise'); await page.waitForTimeout(8000); await shot('bob1'); await page.waitForTimeout(700); await shot('bob2');
  await page.getByText('Stand', { exact: true }).click();
  await go(page, 'commission', 1); await page.waitForTimeout(500); await page.fill('#inscription', 'Mended after the great storm'); await page.waitForTimeout(1500); await shot('words');
};
