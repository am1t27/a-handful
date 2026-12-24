import { loadFace, type Scene, type Plate } from './scene';
import { INKS } from './inks';
const mods = import.meta.glob('./plates/p*.ts', { eager: true }) as Record<string, Record<string, Plate>>;
const plates: Plate[] = [];
for (const m of Object.values(mods)) for (const [k, f] of Object.entries(m)) { const i = /^p(\d\d)$/.exec(k); if (i) plates[Number(i[1])] = f; }
const p = new URLSearchParams(location.search);
const list = (p.get('p') ?? '3').split(',').map(Number), t = Number(p.get('t') ?? 2), k = Number(p.get('k') ?? 0), g = Number(p.get('g') ?? 0), cols = Number(p.get('cols') ?? 1);
const cv = document.getElementById('c') as HTMLCanvasElement;
await loadFace(import.meta.env.BASE_URL);
const w = innerWidth / cols, h = Number(p.get('h') ?? innerHeight / Math.ceil(list.length / cols));
cv.width = innerWidth; cv.height = innerHeight;
const c = cv.getContext('2d')!;
const vw = Number(p.get('vw') ?? w), z = w / vw;
list.forEach((n, i) => {
  c.save(); c.translate((i % cols) * w, Math.floor(i / cols) * h); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.scale(z, z);
  const [field, ink] = INKS[n]; c.fillStyle = field; c.fillRect(0, 0, vw, h / z); c.fillStyle = c.strokeStyle = ink;
  const s: Scene = { c, W: vw, H: h / z, tall: h > w, F: n + k, k, t, ink, field, cap: (h > w) ? { x: vw * 0.06, y: h / z * 0.42, w: vw * 0.76, h: h / z * 0.26 } : { x: 48, y: h / z * (n === 12 ? 0.42 : 0.5), w: 340, h: 250 }, a0: 0, a1: h / z, bar: 0, solo: false, edge: h > w ? 7 : 13, rail: 0, eye: Number(p.get('eye') ?? 0), gust: (x) => g * Math.exp(-(((x / vw - 0.5) / 0.35) ** 2)), lite: false };
  const a = performance.now(); plates[n]?.(s); (window as any).__ms = performance.now() - a; c.restore();
});
(window as any).__ready = true;
