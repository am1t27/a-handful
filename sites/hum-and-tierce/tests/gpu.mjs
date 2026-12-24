// Real cost of a frame: draw, then force the GPU to finish. Not capped by the display.
const go = (page, id, p) => page.evaluate(([id, p]) => { const e = document.getElementById(id); scrollTo({ top: e.offsetTop + p * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, [id, p]);
export default async (page) => {
  console.log('blank page rAF', await page.evaluate(() => new Promise((r) => { let n = 0, s = performance.now(); const f = (t) => { n++; t - s < 1500 ? requestAnimationFrame(f) : r((n / 1.5).toFixed(0) + ' fps'); }; const st = __bell.stage; st.render = () => {}; requestAnimationFrame(f); })), '(rendering switched off)');
  await page.reload(); await page.waitForFunction('window.__ready === true'); await page.waitForTimeout(500);
  for (const [id, p] of [['drawing-room', 0], ['loam', 0.6], ['pour', 0.3], ['pour', 0.7], ['tuning', 0.5], ['tower', 0.5], ['weather', 0.6], ['commission', 1]]) {
    await go(page, id, p); await page.waitForTimeout(500);
    console.log(id.padEnd(13), await page.evaluate(() => { const st = __bell.stage, gl = st.renderer.getContext(), px = new Uint8Array(4), t = []; const o = (a, b) => { st.last = ''; Object.getPrototypeOf(st).render.call(st, a, b); }; return new Promise((r) => { st.render = (a, b) => { const s = performance.now(); o(a, b); const c = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push([c - s, performance.now() - s]); if (t.length === 24) { delete st.render; const m = (i) => t.map((x) => x[i]).sort((a, b) => a - b)[12].toFixed(1); r(`cpu ${m(0)} ms, whole frame ${m(1)} ms, dpr ${st.dpr}, ${st.renderer.info.render.triangles} triangles`); } }; }); }));
  }
};
