// All 64 corners of the handle ranges: no label on the profile, on the words or on another label; no two handles on each other.
export default async (page, shot, { w }) => {
  await page.waitForTimeout(2600); const L = { lip: [0.4, 2.2], height: [0.34, 1.5], waist: [0.42, 0.9], shoulder: [0.3, 0.8], thickness: [0.035, 0.12], flare: [0, 1] }, K = Object.keys(L), out = {}, bad = [];
  for (let n = 0; n < 64; n++) {
    const q = Object.fromEntries(K.map((k, i) => [k, L[k][(n >> i) & 1]])); await page.evaluate((q) => __bell.setBell(q), q); await page.waitForTimeout(620);
    const r = await page.evaluate(() => {
      const f = []; const crowded = document.querySelectorAll('.handle .crowd').length; if (crowded) f.push(`${crowded} name${crowded > 1 ? 's' : ''} waiting`); const box = (e) => e.getBoundingClientRect(), on = (a, b, p = 0) => a.left < b.right - p && a.right > b.left + p && a.top < b.bottom - p && a.bottom > b.top + p;
      const ink = (q) => { const g = document.createRange(); g.selectNodeContents(document.querySelector(q)); return [...g.getClientRects()]; };
      const L = [...document.querySelectorAll('.handle')].map((h) => ({ n: h.getAttribute('aria-label'), s: box(h.querySelector('span')), d: box(h.querySelector('i')), c: h.querySelector('span').classList.contains('clear'), hide: h.querySelector('span').classList.contains('crowd') })).filter((l) => !l.hide).concat([{ n: 'Clapper', s: box(document.querySelector('.clapper-name')), d: null }]);
      for (const a of L) { if (a.c) f.push('on line'); for (const t of [...ink('h1'), ...ink('.lede')]) if (on(a.s, t, 2)) f.push('on words'); if (a.s.left < -2 || a.s.top < -2) f.push('off window'); }
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { if (on(L[i].s, L[j].s, 2)) f.push('label on label'); if (L[i].d && L[j].d && Math.hypot(L[i].d.x - L[j].d.x, L[i].d.y - L[j].d.y) < 17) f.push(`handles touch`); }
      const v = __bell.view, p = __bell.bell.profile; for (const t of ink('h1')) for (let y = t.top; y <= t.bottom; y += 6) { const m = (v.lip - y) / v.scale; if (m > 0 && m < p.height) { let k = 1; while (k < p.outer.length - 1 && p.outer[k][1] < m) k++; const rr = p.outer[k - 1][0]; if (v.axis - rr * v.scale < t.right + 4 && innerWidth > 900) { f.push('metal on headline'); break; } } }
      return [...new Set(f)];
    });
    for (const k of r) out[k] = (out[k] ?? 0) + 1; if (r.length) bad.push(n + ':' + r.join('+')); if (r.length > 1 && bad.length < 4) await shot('x' + n);
  }
  console.log('  ' + w, JSON.stringify(out), bad.slice(0, 12).join('  '));
};
