// The ending: two short words in the light, then a long line typed, left alone with the cursor still in the field.
export default async (page, shot) => {
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(1500); await shot('e0');
  const f = page.locator('.field input'); await f.click(); await f.fill(''); await page.keyboard.type('For Ada, who rang it first', { delay: 45 }); await page.waitForTimeout(300); await shot('e1');
  const spin = () => page.evaluate(() => __bell.stage.bronze.rotation.y.toFixed(3)); const seen = []; for (let i = 0; i < 6; i++) { await page.waitForTimeout(1300); seen.push(await spin()); if (i === 1) await shot('e2'); if (i === 5) await shot('e3'); }
  console.log('   turning while the field has focus:', seen.join(' '), await page.evaluate(() => document.activeElement.tagName));
  await f.fill('Ada ☃ 雪'); await page.waitForTimeout(200); console.log('   help:', await page.evaluate(() => [...document.querySelectorAll('#commission [role=status], #commission .help, #commission [aria-live]')].map((e) => e.textContent.trim()).join(' | ')));
};
