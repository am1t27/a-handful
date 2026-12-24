// Real drawing speed, with the browser's frame cap lifted. node sites/beaufort/tools/pace.mjs [1440x900] [dpr] [touch]
import { acquire, release } from '../../../tools/lock.mjs';
const { chromium } = await import('playwright-core');
const [w, h] = (process.argv[2] || '1440x900').split('x').map(Number), dpr = Number(process.argv[3] || 2), touch = process.argv[4] === 'touch';
await acquire('beaufort pace');
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync'] });
try {
  const page = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch })).newPage();
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window); window.__js = [];
    window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); window.__js.push(performance.now() - a); });
  });
  await page.goto('http://localhost:4170/beaufort/'); await page.waitForFunction('window.__ready === true');
  const out = [], only = process.env.ONLY?.split(",").map(Number);
  for (const [n, t] of [[0], [1], [2], [3], [4], [5], [6], [7], [8], [9], [10], [11], [12], [6, 0.5], [12, 0.5], [13, 0.5]].filter(([n]) => !only || only.includes(n))) {
    const r = await page.evaluate(async ([n, t, rest]) => {
      const s = [...document.querySelectorAll('.plate')], H = document.querySelector('#sheet').offsetHeight, T = n === 0 ? 0 : H * (n === 13 ? 1.1 : 0.6);
      scrollTo({ top: t ? s[n].offsetTop + T * t : n === 0 ? 0 : s[n].offsetTop + (H * 1.55 + T) / 2, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, rest));
      window.__js.length = 0; const a = performance.now(); let f = 0;
      await new Promise((r) => { const k = () => { f++; performance.now() - a < 700 ? requestAnimationFrame(k) : r(); }; requestAnimationFrame(k); });
      const el = performance.now() - a, js = window.__js.filter((v) => v > 0.02).sort((x, y) => x - y);
      return [f / el * 1000, js[Math.floor(js.length / 2)] ?? 0, js.at(-1) ?? 0, document.querySelector('#sheet').width];
    }, [n, t, Number(process.env.REST || 1200)]);
    out.push(`${t ? 'wipe into ' : 'force '}${n}: ${r[0].toFixed(0)} fps, script ${r[1].toFixed(1)} ms (worst ${r[2].toFixed(1)}), canvas ${r[3]}px`);
  }
  console.log(`${w}x${h} at ${dpr}x\n  ` + out.join('\n  '));
} finally { await b.close(); release(); }
process.exit(0);
