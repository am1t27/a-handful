// Frame pacing while scrolling steadily through the page, and while ringing, dragging and pealing.
export default async (page) => {
  const run = (name, fn, ms) => page.evaluate(([name, fn, ms]) => new Promise((done) => {
    const step = eval(fn), t = []; let s = performance.now(), last = s;
    const f = (n) => { t.push(n - last); last = n; step((n - s) / ms); if (n - s < ms) requestAnimationFrame(f); else { t.shift(); t.sort((a, b) => a - b); done(`${name.padEnd(10)} ${(1000 / (t.reduce((a, b) => a + b) / t.length)).toFixed(0)} fps, p95 ${t[Math.floor(t.length * 0.95)].toFixed(1)} ms, worst ${t.at(-1).toFixed(0)} ms`); } };
    requestAnimationFrame(f);
  }), [name, fn, ms]);
  const top = (id, a, b) => `(k)=>{const e=document.getElementById('${id}');scrollTo({top:e.offsetTop+(${a}+(${b}-${a})*Math.min(1,k))*(e.offsetHeight-innerHeight),behavior:'instant'})}`;
  console.log(await run('hero', top('drawing-room', 0, 0), 2000));
  console.log(await run('dragging', `(k)=>{__bell.setBell({waist:.62+.12*Math.sin(k*20)})}`, 2500));
  console.log(await run('ringing', `(k)=>{if(!window.__s){window.__s=1;__bell.strike(1)}}`, 2500));
  for (const id of ['loam', 'pour', 'tuning', 'weather', 'commission']) console.log(await run(id, top(id, 0, 1), 3000));
  await page.evaluate(() => { const e = document.getElementById('tower'); scrollTo({ top: e.offsetTop + 300, behavior: 'instant' }); }); await page.waitForTimeout(400);
  await page.getByText('Go Plain Bob', { exact: true }).click(); console.log(await run('peal', '(k)=>{}', 5000));
  console.log(await run('reverse', '(k)=>{scrollTo({top:(1-Math.min(1,k))*(document.documentElement.scrollHeight-innerHeight),behavior:"instant"})}', 5000));
};
