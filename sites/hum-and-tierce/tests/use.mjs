// Uses every control and checks what comes out. Run at any size; exits with a list of failures.
import { readFileSync } from 'node:fs';
export default async (page, shot, { w, ctx }) => {
  const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const state = () => page.evaluate(() => ({ p: __bell.bell.params, e: __bell.ring.energy, note: document.querySelector('.reading').innerText.replace(/\s+/g, ' ') }));
  const go = async (id, p) => { await page.evaluate(([id, p]) => { const e = document.getElementById(id); scrollTo({ top: e.offsetTop + p * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, [id, p]); await page.waitForTimeout(450); };
  // Handles by pointer and by key.
  const before = (await state()).p;
  for (const n of ['Lip', 'Waist', 'Shoulder', 'Height', 'Thickness', 'Flare']) {
    const h = page.locator(`.handle[aria-label="${n}"]`), b = await h.boundingBox(), key = n.toLowerCase();
    ok(b && b.y > -20 && b.x > -20 && b.x < w, `${n} handle off screen ${JSON.stringify(b)}`);
    const a = (await state()).p[key];
    if (b && b.y > -10) { await page.mouse.move(b.x + 22, b.y + 22); await page.mouse.down(); await page.mouse.move(b.x + (n === 'Height' ? 22 : 46), b.y + (n === 'Height' ? 50 : 22), { steps: 5 }); const m = await h.boundingBox(); if (n === 'Lip') ok(Math.abs(m.x - b.x - 24) < 6, `Lip does not follow the pointer: moved ${m.x - b.x}`); await page.mouse.up(); ok((await state()).p[key] !== a, `${n} did not drag`); }
    const k = (await state()).p[key]; await h.focus(); await page.keyboard.press('ArrowDown'); const d = (await state()).p[key]; await page.keyboard.press('ArrowUp'); ok(d < k && (await state()).p[key] > d, `${n} key`); // down first: a drag can end at the limit
  }
  await page.waitForTimeout(500); await shot('dragged');
  // Space, the button, the clapper.
  await page.keyboard.press('Space'); await page.waitForTimeout(700); ok((await state()).e > 0.1, 'Space did not ring');
  await page.locator('.shapes button').first().click(); ok(Math.abs((await state()).p.waist - 0.62) < 1e-6, 'True bell does not reset');
  await page.waitForTimeout(600);
  const g = await page.locator('.clapper-grip').boundingBox(); await page.mouse.move(g.x + 44, g.y + 44); await page.mouse.down(); await page.mouse.move(g.x - 60, g.y + 40, { steps: 6 }); await page.waitForTimeout(100); await shot('pull'); await page.mouse.up(); await page.waitForTimeout(500); ok((await state()).e > 0.3, 'clapper did not ring');
  await shot('ring');
  for (let i = 0; i < 12; i++) { await page.locator('#drawing-room .strike').click(); await page.waitForTimeout(60); }
  // Mute.
  await page.locator('.sound').click(); ok(await page.locator('.sound').innerText() === 'Sound off', 'mute label'); await page.locator('.sound').click();
  // Bow with the keyboard.
  await go('tuning', 0.5); await page.locator('.string').nth(1).focus(); await page.keyboard.down('Enter'); await page.waitForTimeout(500); ok(await page.evaluate(() => __bell.ring.solo === 1), 'keyboard bow'); await page.keyboard.up('Enter');
  // Inscription, downloads, link.
  await go('commission', 1); await page.fill('#inscription', 'Ring, I am Mary & <b>'); ok(await page.inputValue('#inscription') === 'Ring, I am Mary & b', 'cleaning: ' + await page.inputValue('#inscription'));
  await page.keyboard.press('Space'); ok((await page.inputValue('#inscription')).length > 18, 'space typed');
  for (const t of ['wav', 'svg']) { const d = page.waitForEvent('download', { timeout: 15000 }); await page.locator(`[data-take=${t}]`).click(); const f = await d, path = `previews/wip/hum-take.${t}`; await f.saveAs(path); const b = readFileSync(path); console.log(' ', f.suggestedFilename(), b.length, 'bytes'); ok(t === 'wav' ? b.toString('latin1', 0, 4) === 'RIFF' : b.toString().includes('</svg>'), t); }
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await page.locator('[data-take=link]').click(); await page.waitForTimeout(200);
  const url = page.url(); const p0 = (await state()).p; const two = await ctx.newPage(); await two.goto(url); await two.waitForFunction('window.__ready === true'); const q = await two.evaluate(() => ({ p: __bell.bell.params, t: __bell.bell.text })); ok(Math.abs(q.p.lip - p0.lip) < 0.003 && q.t.startsWith('Ring, I am Mary'), 'link ' + url); await two.close(); console.log('  link', url.replace(/#.*/, ''));
  // Violent scrolling both ways, then no leftovers.
  for (const y of [0.9, 0.1, 0.6, 0.3, 1, 0]) { await page.evaluate((y) => scrollTo(0, y * document.documentElement.scrollHeight), y); await page.waitForTimeout(70); }
  await page.waitForTimeout(500); await shot('back'); ok(await page.evaluate(() => scrollY === 0), 'top');
  console.log(bad.length ? '  FAILED\n   ' + bad.join('\n   ') : '  every control works', '|', (await state()).note, '|', JSON.stringify(before.lip));
};
