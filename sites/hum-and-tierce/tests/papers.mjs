// The exported drawing, whole, for three shapes.
import { readFileSync } from 'node:fs';
export default async (page, shot, { ctx }) => {
  for (const [i, n] of [[0, 'true'], [1, 'gong'], [2, 'steeple']]) {
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(400); await page.locator('.shapes button').nth(i).click();
    await page.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' })); await page.waitForTimeout(500); await page.fill('#inscription', 'Mended after the great storm');
    const d = page.waitForEvent('download'); await page.locator('[data-take=svg]').click(); const path = await (await d).path();
    const p = await ctx.newPage(); await p.setViewportSize({ width: 700, height: 990 }); await p.setContent('<body style="margin:0">' + readFileSync(path, 'utf8').replace(/width="210mm" height="297mm"/, 'width="700" height="990"')); await p.waitForTimeout(300); await p.screenshot({ path: `previews/wip/ht-paper-${n}.jpg`, type: 'jpeg' }); await p.close();
  }
};
