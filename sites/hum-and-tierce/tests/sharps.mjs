// A low, wide bell whose note has an accidental: the longest thing the note block ever has to say.
export default async (page, shot) => {
  await page.waitForTimeout(2600); let n = 0;
  const got = await page.evaluate(() => { const o = []; for (const h of [0.36, 0.45, 0.6]) for (let l = 0.6; l < 2.2 && o.length < 40; l += 0.03) { __bell.setBell({ lip: l, height: h, waist: 0.8, shoulder: 0.7, thickness: 0.07, flare: 0.3 }); const t = __bell.bell.note.name + ' ' + (__bell.bell.note.sharp ?? '') + JSON.stringify(__bell.bell.note); if (/sharp|flat|♯|♭|#/i.test(t)) o.push([l, h]); } return o; });
  for (const [l, h] of got.filter((_, i) => i % Math.ceil(got.length / 2) === 0).slice(0, 2)) { await page.evaluate(([l, h]) => __bell.setBell({ lip: l, height: h, waist: 0.8, shoulder: 0.7, thickness: 0.07, flare: 0.3 }), [l, h]); await page.waitForTimeout(1200); await shot('sharp' + n++); console.log('  ', (await page.locator('.reading').innerText()).replace(/\s+/g, ' ').slice(0, 90)); }
};
