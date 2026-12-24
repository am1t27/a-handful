// Eight seconds for the gallery: a handle dragged, both halves changing, then the clapper pulled and let go.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path'; import os from 'node:os';
export default async (page, shot, { ctx }) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'hum-')), cdp = await ctx.newCDPSession(page), frames = [];
  await page.addStyleTag({ content: '#pt{position:fixed;left:0;top:0;z-index:99;pointer-events:none;width:22px;height:30px}' });
  await page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<svg id="pt" viewBox="0 0 22 30"><path d="M2 1v22l5.6-5 3.8 8.6 3.6-1.6-3.8-8.4H19z" fill="#0d3a36" stroke="#eef4ef" stroke-width="1.6"/></svg>'); addEventListener('pointermove', (e) => { document.getElementById('pt').style.transform = `translate(${e.clientX - 2}px,${e.clientY - 1}px)`; }, true); });
  let cx = 520, cy = 480; await page.mouse.move(cx, cy); await page.waitForTimeout(3000);
  let on = true;
  cdp.on('Page.screencastFrame', (f) => { if (!on) return; const n = `${frames.length}`.padStart(4, '0') + '.jpg'; writeFileSync(path.join(dir, n), Buffer.from(f.data, 'base64')); frames.push([n, f.metadata.timestamp]); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, everyNthFrame: 1 });
  const t0 = Date.now(), glide = async (x, y, ms) => { const a = cx, b = cy, s = Date.now(); for (;;) { const k = Math.min(1, (Date.now() - s) / ms), e = k * k * (3 - 2 * k); cx = a + (x - a) * e; cy = b + (y - b) * e; await page.mouse.move(cx, cy); if (k >= 1) break; await page.waitForTimeout(8); } };
  const mid = async (q) => { const b = await page.locator(q).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  await page.waitForTimeout(200); let p = await mid('.handle[aria-label=Waist]'); await glide(...p, 450); await page.mouse.down(); await glide(p[0] - 70, p[1], 600); await glide(p[0], p[1], 550); await page.mouse.up();
  p = await mid('.handle[aria-label=Lip]'); await glide(...p, 420); await page.mouse.down(); await glide(p[0] + 150, p[1], 750); await page.waitForTimeout(120); await glide(p[0], p[1], 700); await page.mouse.up(); await page.waitForTimeout(80);
  p = await mid('.clapper-grip'); await glide(...p, 500); await page.mouse.down(); await glide(p[0] - 250, p[1] - 26, 600); await page.waitForTimeout(120); await page.mouse.up();
  await page.waitForTimeout(Math.max(0, 8000 - (Date.now() - t0))); on = false; await cdp.send('Page.stopScreencast');
  const list = frames.map(([n, t], i) => `file '${path.join(dir, n)}'\nduration ${(i < frames.length - 1 ? frames[i + 1][1] - t : 0.04).toFixed(4)}`).join('\n') + `\nfile '${path.join(dir, frames.at(-1)[0])}'\n`;
  writeFileSync(path.join(dir, 'list.txt'), list);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-t', '8', '-vf', 'fps=30,scale=1440:900,format=yuv420p', '-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-row-mt', '1', '-cpu-used', '3', '-an', 'previews/hum-and-tierce/clip.webm']);
  console.log(`  ${frames.length} frames captured`); rmSync(dir, { recursive: true, force: true });
};
