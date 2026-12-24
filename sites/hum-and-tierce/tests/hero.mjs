// Hero stills: at rest, ringing, clapper pulled, and three other shapes.
export default async (page, shot) => {
  const set = async (q) => { await page.evaluate((q) => { __bell.setBell(q); }, q); await page.waitForTimeout(900); };
  await shot('rest');
  if (process.env.ONE) return;
  const b = await page.locator('.clapper-grip').boundingBox();
  await page.mouse.move(b.x + 44, b.y + 44); await page.mouse.down(); await page.mouse.move(b.x - 160, b.y + 30, { steps: 8 }); await page.waitForTimeout(150); await shot('pulled');
  await page.mouse.up(); await page.waitForTimeout(480); await shot('ringing');
  await set({ lip: 0.7, height: 0.36, waist: 0.88, shoulder: 0.78, thickness: 0.044, flare: 0.1 }); await shot('gong');
  await set({ lip: 0.86, height: 1.42, waist: 0.5, shoulder: 0.4, thickness: 0.08, flare: 0.9 }); await shot('steeple');
};
