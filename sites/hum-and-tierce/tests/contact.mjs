// Every preset, pulled by hand: does the blow land, how long is it held, and what is under the pointer.
export default async (page) => {
  await page.waitForTimeout(2500);
  for (const [i, n] of ['true', 'gong', 'steeple', 'cow'].entries()) {
    await page.locator('.shapes button').nth(i).click(); await page.waitForTimeout(900); const g = await page.locator('.clapper-grip').boundingBox(), x = g.x + g.width / 2, y = g.y + g.height / 2;
    const under = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.className?.baseVal ?? e.className : 'nothing'; }, [x, y]);
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 420, y - 60, { steps: 6 });
    const pulled = await page.evaluate(() => __bell.clapper.angle / __bell.clapper.max);
    const watch = page.evaluate(() => new Promise((done) => { const c = __bell.clapper; let n = 0, held = 0, at = 0; const f = () => { n++; if (c.rest > 0) { held++; at ||= n; } if (n > 100) return done({ hitAtFrame: at, held, max: +c.max.toFixed(3) }); requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    await page.mouse.up(); console.log('  ', n, 'under pointer:', under, 'pulled', pulled.toFixed(2), JSON.stringify(await watch));
  }
};
