// Six real downloads of the true bell, for listening tests on files. OUT=<dir>
import { mkdirSync } from 'node:fs';
export default async (page) => {
  const out = process.env.OUT; await page.waitForTimeout(800); await page.evaluate(() => scrollTo(0, 1e6)); await page.waitForTimeout(700);
  for (let i = 0; i < 6; i++) { const d = page.waitForEvent('download', { timeout: 20000 }); await page.locator('[data-take=wav]').click(); mkdirSync(`${out}/p${i}`, { recursive: true }); await (await d).saveAs(`${out}/p${i}/ideal.wav`); await page.waitForTimeout(300); }
};
