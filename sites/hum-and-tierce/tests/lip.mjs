// Pull the lip in and out: the bell must change size on screen, stay changed after release, and keep under the pointer.
export default async (page, shot) => {
  await page.waitForTimeout(500);
  const px = () => page.evaluate(() => ({ r: __bell.bell.profile.radius * __bell.view.scale, d: Math.round(__bell.bell.params.lip * 1000) })), bad = [];
  await shot('rest'); const a = await px(); let last = a;
  for (const [dx, n] of [[90, 'in'], [150, 'small'], [-300, 'big']]) {
    const h = page.locator('.handle[aria-label=Lip]'), b = await h.boundingBox(); await page.mouse.move(b.x + 22, b.y + 22); await page.mouse.down(); await page.mouse.move(b.x + 22 + dx, b.y + 22, { steps: 12 });
    const m = await h.boundingBox(), held = await px(); if (Math.abs(m.x - b.x - dx) > 4 && held.d > 400 && held.d < 2200) bad.push(`${n}: pointer moved ${dx}, handle ${(m.x - b.x).toFixed(0)}`);
    await page.mouse.up(); await page.waitForTimeout(1300); const c = await px(); console.log(`  ${n}: ${last.d} mm ${last.r.toFixed(0)} px, held ${held.r.toFixed(0)} px, settled ${c.d} mm ${c.r.toFixed(0)} px, label "${(await h.innerText()).trim()}"`);
    if (Math.sign(c.r - last.r) !== -Math.sign(dx)) bad.push(n + ' did not stay changed'); last = c; await shot(n);
  }
  // Out and back in one gesture must be the same bell, for every handle and any path.
  await page.locator('.shapes button').first().click(); await page.waitForTimeout(1200);
  for (const n of ['Height', 'Waist', 'Shoulder', 'Flare', 'Thickness', 'Lip']) {
    const was = await page.evaluate(() => JSON.stringify(__bell.bell.params)), b = await page.locator(`.handle[aria-label=${n}]`).boundingBox(), x = b.x + 22, y = b.y + 22;
    await page.mouse.move(x, y); await page.mouse.down(); for (const [i, j] of [[-90, 160], [120, 260], [60, -60], [0, 0]]) await page.mouse.move(x + i, y + j, { steps: 5 }); const now = await page.evaluate(() => JSON.stringify(__bell.bell.params)); await page.mouse.up(); if (now !== was) bad.push(`${n} did not come back`); await page.waitForTimeout(700);
  }
  // A longer pull always lands harder.
  const hits = []; for (const px of [2, 8, 20, 45, 80, 120, 160, 200]) { const g = await page.locator('.clapper-grip').boundingBox(), x = g.x + g.width / 2, y = g.y + 30; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - px, y, { steps: 3 }); await page.mouse.up(); await page.waitForTimeout(1500); hits.push(await page.evaluate(() => +__bell.lastHit.toFixed(3))); await page.waitForTimeout(1500); }
  console.log('  strength for pulls of 2 to 200 px:', hits.join(' ')); if (hits.some((h, i) => i && h < hits[i - 1] - 0.0015)) bad.push('pull is not monotonic');
  console.log(bad.length ? '  FAILED ' + bad.join('; ') : '  the bronze follows');
};
