// Without WebGL: pictures of the same book taken with the same lamp. scripts/bake-stills.mjs makes them.
import { SPREADS } from './data.ts';
import CORNERS from './stills-corners.json';
export function stills(box: HTMLElement, S: { at: number; p: number; want: boolean; keep: boolean; fold: number; over: number }) {
  const names = ['cover', ...SPREADS.flatMap((s) => [`${s.id}-shut`, `${s.id}-open`]), 'blank', 'print-flat', 'print-low', 'print-high', 'print-up'], imgs = new Map<string, HTMLImageElement>();
  const tall = matchMedia('(max-aspect-ratio: 1/1), (max-width: 760px)');
  const get = (n: string) => { let i = imgs.get(n); if (!i) { i = new Image(); i.alt = ''; i.decoding = 'async'; i.src = `./stills/${n}-${tall.matches ? 'tall' : 'wide'}.webp`; box.append(i); imgs.set(n, i); } return i; };
  tall.addEventListener('change', () => { imgs.forEach((i) => i.remove()); imgs.clear(); now = ''; });
  let now = ''; void names;
  // Lay the word on the page: map a 1000 x 700 box to the page's four corners in the picture (measured by bake-stills).
  const word = box.querySelector<HTMLElement>('#pressed')!;
  const lay = () => {
    const [iw, ih, ...c] = CORNERS[tall.matches ? 'tall' : 'wide'], W = innerWidth, H = box.clientHeight, k = Math.max(W / iw, H / ih), ox = W - iw * k, oy = H - ih * k;
    const p = [0, 2, 4, 6].map((i) => [ox + c[i] * k, oy + c[i + 1] * k]);
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, q = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / q, h = (dx1 * sy - sx * dy1) / q;
    const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
    word.style.transform = `matrix3d(${[a / 1000, d / 1000, 0, g / 1000, b / 700, e / 700, 0, h / 700, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
    const n = word.textContent!.length; word.style.fontSize = `${Math.min(170, 1500 / Math.max(6, n) + 40)}px`;
  };
  addEventListener('resize', lay);
  return () => {
    if (S.at === 6) lay();
    box.style.transform = S.over ? `translateY(${(-S.over * 100).toFixed(2)}%)` : '';
    const s = SPREADS[S.at - 1], n = S.at === 0 ? 'cover' : s ? `${s.id}-${S.p > 0.3 ? 'open' : 'shut'}` : S.at === 6 ? 'blank' : S.fold > 0.86 ? 'print-up' : S.fold > 0.55 ? 'print-high' : S.fold > 0.14 ? 'print-low' : 'print-flat';
    if (n !== now) { now = n; const on = get(n), show = () => { if (now === n) imgs.forEach((i) => i.classList.toggle('on', i === on)); }; on.decode().then(show, show); if (s) get(`${s.id}-open`); }
    return S.p > 0 && S.p < 1;
  };
}
