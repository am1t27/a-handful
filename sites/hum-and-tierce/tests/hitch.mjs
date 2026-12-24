// Where does a slow frame come from? Times our own work and the GPU flush on the first pass through the page.
export default async (page) => {
  const r = await page.evaluate(() => new Promise((done) => {
    const st = __bell.stage, gl = st.renderer.getContext(), P = Object.getPrototypeOf(st), log = []; let y = 0, last = performance.now();
    st.render = function (a, b) { const s = performance.now(), n0 = st.renderer.info.programs.length; P.render.call(st, a, b); const c = performance.now(); const e = gl.getError(); const g = performance.now(); if (g - s > 25) log.push(`y ${y.toFixed(0)}: cpu ${(c - s).toFixed(0)} gpu ${(g - c).toFixed(0)} programs ${n0}>${st.renderer.info.programs.length} dpr ${st.dpr}`); };
    const f = (n) => { if (n - last > 60) log.push(`y ${y.toFixed(0)}: gap ${(n - last).toFixed(0)}`); last = n; y += 60; scrollTo({ top: y, behavior: 'instant' }); y < document.documentElement.scrollHeight - innerHeight ? requestAnimationFrame(f) : done(log); };
    requestAnimationFrame(f);
  }));
  console.log(r.join('\n') || 'no slow frames');
};
