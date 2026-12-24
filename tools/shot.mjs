// Screenshots and scripted interaction through the installed Chrome with a real GPU.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { acquire, release } from './lock.mjs';

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve(import.meta.dirname, '..', '.pw'); // project-local ffmpeg for --video
const { chromium } = await import('playwright-core');

const argv = process.argv.slice(2);
if (!argv.length || argv.includes('--help')) {
  console.log(`node tools/shot.mjs <url> [options]
  --size 1440x900        viewport, comma separated for several
  --scroll 0,0.5,1       page scroll fractions (or 1200px)
  --wait 1500            ms to wait after load and after each scroll
  --out previews/wip/x   file prefix
  --scale 0.5            downscale factor of the saved image
  --full                 full page screenshot
  --touch                emulate a touch phone
  --reduced              prefers-reduced-motion
  --script steps.mjs     default export async (page, shot) => {}, shot(name) saves a frame
  --video                record a webm next to the screenshots
  --fps                  measure frame pacing for 3 s at each scroll stop`);
  process.exit(0);
}
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const has = (n) => argv.includes('--' + n);
const url = argv[0];
const sizes = opt('size', '1440x900').split(',').map((s) => s.split('x').map(Number));
const scrolls = opt('scroll', '0').split(',');
const wait = Number(opt('wait', 1500));
const out = opt('out', 'previews/wip/shot');
const scale = Number(opt('scale', 1));
mkdirSync(path.dirname(out), { recursive: true });

await acquire('shot ' + url);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let failed = 0;
try {
  for (const [w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: has('touch') ? 2 : 1, hasTouch: has('touch'), isMobile: has('touch'), reducedMotion: has('reduced') ? 'reduce' : 'no-preference', acceptDownloads: true, ...(has('video') ? { recordVideo: { dir: path.dirname(out), size: { width: w, height: h } } } : {}) });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text().slice(0, 400)}`); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.stack || e).slice(0, 700)));
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(`http ${r.status()} ${r.url()}`); });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction('window.__ready === true', null, { timeout: 25000 }).catch(() => errors.push('window.__ready never became true'));
    await page.waitForTimeout(wait);
    const info = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('webgl2');
      const d = c && c.getExtension('WEBGL_debug_renderer_info');
      return { gl: c ? (d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'webgl2') : 'none', overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, height: document.documentElement.scrollHeight };
    });
    console.log(`${w}x${h} page height ${info.height}px, horizontal overflow ${info.overflowX}px, ${info.gl}`);
    const save = async (name, extra = {}) => {
      const file = `${out}-${w}${name ? '-' + name : ''}.jpg`;
      const buf = await page.screenshot({ type: 'jpeg', quality: 88, ...extra });
      if (scale !== 1) {
        const { execFileSync } = await import('node:child_process');
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', 'pipe:0', '-vf', `scale=iw*${scale}:-2`, '-q:v', '3', file], { input: buf });
      } else (await import('node:fs')).writeFileSync(file, buf);
      console.log('  saved ' + file);
      return file;
    };
    if (opt('script')) {
      const mod = await import(pathToFileURL(path.resolve(opt('script'))).href);
      await mod.default(page, save, { w, h, ctx });
    } else if (has('full')) await save('full', { fullPage: true });
    else for (const s of scrolls) {
      await page.evaluate((v) => { const max = document.documentElement.scrollHeight - innerHeight; const y = v.endsWith('px') ? parseFloat(v) : parseFloat(v) * max; window.scrollTo({ top: y, behavior: 'instant' }); }, s);
      await page.waitForTimeout(wait);
      if (has('fps')) {
        const f = await page.evaluate(() => new Promise((r) => { const t = []; let last = performance.now(); const s = last; const step = (n) => { t.push(n - last); last = n; n - s < 3000 ? requestAnimationFrame(step) : r({ avg: 1000 / (t.reduce((a, b) => a + b) / t.length), p95: t.sort((a, b) => a - b)[Math.floor(t.length * 0.95)] }); }; requestAnimationFrame(step); }));
        console.log(`  scroll ${s}: ${f.avg.toFixed(0)} fps average, p95 frame ${f.p95.toFixed(1)} ms`);
      }
      await save(scrolls.length > 1 || s !== '0' ? 's' + s.replace('.', '_') : '');
    }
    if (errors.length) { failed++; console.log('  console problems:\n   ' + [...new Set(errors)].slice(0, 12).join('\n   ')); } else console.log('  console clean');
    const video = page.video();
    await ctx.close();
    if (video) console.log('  video ' + await video.path());
  }
} finally { await browser.close(); release(); }
process.exit(failed ? 2 : 0);
