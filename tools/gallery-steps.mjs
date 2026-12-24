// Opens every band in turn and saves a frame of each.
export default async (page, shot, { w, h }) => {
  await shot('rest');
  if (w <= 860) { const H = await page.evaluate(() => document.documentElement.scrollHeight); for (const f of [0.5, 1]) { await page.evaluate((y) => scrollTo(0, y), f * (H - h)); await page.waitForTimeout(700); await shot('s' + f); } return; }
  const verbs = ['shelter', 'strike', 'blow', 'hold', 'feed'];
  for (const v of verbs) {
    const b = await page.locator(`[data-verb=${v}]`).boundingBox();
    await page.mouse.move(w * 0.2, b.y + b.height / 2, { steps: 6 });
    await page.mouse.move(w * 0.42, b.y + b.height / 2, { steps: 5 });
    await page.waitForTimeout(v === 'blow' ? 180 : 1500);
    await shot(v);
  }
};
