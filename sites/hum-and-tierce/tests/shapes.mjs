// Each starting shape at rest, then ringing with the clapper far out: where labels and highlights go wrong first.
export default async (page, shot) => {
  await page.waitForTimeout(3000);
  for (const [i, n] of [[0, 'true'], [1, 'gong'], [2, 'steeple'], [3, 'cow']]) {
    await page.locator('.shapes button').nth(i).click(); await page.waitForTimeout(900);
    const b = await page.locator('.clapper-grip').boundingBox(); await page.mouse.move(b.x + 44, b.y + 44); await page.mouse.down(); await page.mouse.move(b.x - (i ? 60 : 0), b.y + 40, { steps: 5 }); await page.waitForTimeout(200); await shot(n); await page.mouse.up(); await page.waitForTimeout(2600);
  }
};
