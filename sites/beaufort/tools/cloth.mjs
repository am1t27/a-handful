// Does the flag of force 3 ever fold back through itself? Draw it into a recorder instead of a canvas,
// over every phase, scroll position, gust and page shape, and look at how x advances along its edges.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
registerHooks({ resolve: (s, c, n) => { try { return n(s, c); } catch (e) { if (s.startsWith('.')) return n(s + '.ts', c); throw e; } } });
const root = new URL('../', import.meta.url);
globalThis.fetch = async (u) => { const b = readFileSync(new URL('public/' + u, root)); return { json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const { loadFace } = await import('../src/type.ts'); const { p03 } = await import('../src/plates/p03.ts');
await loadFace('');
const done = {}; // the outline is all we need, so stop there and skip the letters
let worst = 9, at = '', cases = 0, bad = 0, high = 0;
for (const [W, H, tall, cap] of [[1470, 690, false, { x: 40, y: 400, w: 330, h: 250 }], [1440, 900, false, { x: 40, y: 600, w: 330, h: 260 }], [1920, 1080, false, { x: 40, y: 760, w: 400, h: 280 }], [390, 844, true, { x: 18, y: 520, w: 316, h: 240 }], [768, 1024, true, { x: 28, y: 700, w: 520, h: 280 }]])
  for (let k = -0.7; k <= 0.71; k += 0.2) for (const g of [0, 0.4, 0.8, 1.22]) for (let t = 0; t < 40; t += 0.13) {
    const pts = []; const on = true;
    const c = { beginPath() {}, moveTo(x, y) { if (on) pts.push([x, y]); }, lineTo(x, y) { if (on) pts.push([x, y]); }, closePath() { throw done; }, rect() {}, fill() {}, fillStyle: '' };
    // a gust front half way across the page is the worst case, so sweep one
    try { p03({ c, W, H, tall, F: 3 + k, k, t, ink: '', field: '', cap, a0: 0, a1: tall ? cap.y - H * 0.02 : H, bar: 54, eye: 0, lite: false, gust: (x) => g * (t % 2 < 1 ? 1 : Math.max(0, Math.min(1, (t % 2) * W - W - x + 200) / 200)) }); } catch (e) { if (e !== done) throw e; }
    const full = pts[1] ? W * (tall ? 1.22 : 0.94) / 160 : 1; cases++;
    for (const [from, dir] of [[0, 1], [160 + 25, -1]]) for (let i = 1; i <= 160; i++) { const d = dir * (pts[from + i][0] - pts[from + i - 1][0]) / full; if (d < worst) { worst = d; at = `${W}x${H} k=${k.toFixed(1)} gust=${g} t=${t.toFixed(2)} at ${(i / 160).toFixed(2)}`; } if (d <= 0.08) bad++; }
    for (const p of pts) high = Math.max(high, -p[1] / H);
  }
console.log(`${cases} flags, tightest cloth ${worst.toFixed(2)} of its flat width (${at}), ${bad} places tighter than 0.08`);
process.exit(worst > 0.08 ? 0 : 1);
