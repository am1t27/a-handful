// Shared measurements. One world unit is one CSS pixel, the ground is y = 0,
// x and z are document coordinates, y points at the camera.
export const q = new URLSearchParams(location.search);
export const FREEZE = q.has('freeze') ? Number(q.get('freeze')) || 0 : null;
export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const COARSE = matchMedia('(hover: none)').matches;

let s = Number(q.get('seed') || 7) >>> 0;
export const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** frame-rate independent approach */
export const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);

export type Rect = { x: number; y: number; w: number; h: number };
export type Zone = { kind: string; y0: number; y1: number; id: string };

export const W = {
  vw: 1440, vh: 900, doc: 900, scroll: 0,
  U: 1,            // size of a person, 1 at a 1440 px window
  D: 2500,         // camera height
  kerb: 56, compact: false,
  zones: [] as Zone[],
  patches: [] as Rect[],
  heads: [] as Head[],       // painted headings, which have right of way
  busy: [] as Rect[],        // things to read or press
  z: {} as Record<string, Zone>,
};

export type Head = Rect & { cap: number; walk: boolean; n: number; rest: number };
/** The wordmark is as tall as the street above the copy allows, and no taller. */
export function fitWordmark() {
  const h = document.querySelector<HTMLElement>('#arrival h1')!, c = document.querySelector<HTMLElement>('#arrival .copy')!, size = parseFloat(getComputedStyle(h.querySelector('.line > span')!).fontSize);
  const room = c.getBoundingClientRect().top - h.getBoundingClientRect().top - Math.max(18, innerHeight * .028);
  h.style.setProperty('--k', clamp(room / (size * .7), .7, 3.5).toFixed(4));
}

export function measure() {
  const el = document.documentElement;
  fitWordmark();
  W.vw = el.clientWidth; W.vh = innerHeight; W.compact = W.vw <= 900;
  W.U = clamp(0.28 + W.vw * 0.00035, 0.42, 1.05);
  W.D = 2600 * W.U;
  W.kerb = parseFloat(getComputedStyle(el).getPropertyValue('--kerb')) || 56;
  W.doc = el.scrollHeight;
  W.scroll = scrollY;
  W.zones = [...document.querySelectorAll<HTMLElement>('main > section')].map((n) => {
    const r = n.getBoundingClientRect();
    return { kind: n.dataset.zone!, id: n.id, y0: r.top + scrollY, y1: r.bottom + scrollY };
  });
  const last = W.zones[W.zones.length - 1];
  last.y1 = W.doc;
  W.zones.forEach((z) => (W.z[z.id] = z));
  const box = (n: Element) => { const r = n.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  W.patches = [...document.querySelectorAll('[data-patch]')].filter((n) => !(W.compact && n.classList.contains('card'))).map(box);
  W.busy = [...document.querySelectorAll('.copy, .facts .card, .square, .mat')].filter((n) => !(W.compact && n.classList.contains('card'))).map(box);
  W.heads = [...document.querySelectorAll<HTMLElement>('.paint, .zebra')].map((h) => { const r = [...h.querySelectorAll('.line > span')].map(box), x = Math.min(...r.map((q) => q.x)), y = Math.min(...r.map((q) => q.y)), z = h.classList.contains('zebra');
    return { x, y, w: Math.max(...r.map((q) => q.x + q.w)) - x, h: Math.max(...r.map((q) => q.y + q.h)) - y, cap: z ? (W.compact ? 2 : 4) : 1, walk: z, n: 0, rest: 0 }; });
}

/** Weather is a pure function of where you are on the street, so walking back brings the rain back. */
export const weather = { rain: 1, wet: 1, sun: 0 };
export function readWeather(scroll: number) {
  const a = W.z.after; if (!a) return;
  const t = clamp((scroll + W.vh - a.y0) / Math.max(1, a.y1 - a.y0));
  weather.rain = 1 - smooth(0.08, 0.42, t);
  weather.sun = smooth(0.3, 0.72, t);
  weather.wet = 1 - smooth(0.36, 1.0, t);
}
/** how far down the last street umbrellas start closing, per document y */
export function closing(scroll: number) {
  const a = W.z.after; if (!a) return 0;
  return clamp((scroll + W.vh - a.y0) / Math.max(1, a.y1 - a.y0));
}
