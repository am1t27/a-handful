import { LINES } from '../content.ts';
import type { Metro, Sheet } from '../model/metro.ts';
import type { Dish } from './dish.ts';
import { drawMap, font, measure, plates, splitName } from './mapdraw.ts';
import { cm } from './planner.ts';
import { stage } from './stage.ts';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

const tall = () => innerWidth < 620, F = 20, HEAD = 104, PAD = 34, W = () => (tall() ? 520 : 1240);
/** The space the map may take on the poster. The sheet is then cut to what the plan needs. */
export function posterSheet(names: string[]): Sheet { const p = tall() ? 26 : 40, top = HEAD + 26; return { box: [p, top, W() - p, top + (tall() ? 640 : 660)], cut: tall() ? 300 : 260, labels: names.map((n) => measure(n, F)), stroke: tall() ? 10 : 12, least: 0.85, tag: plates(F) }; }

/** The printed map. One drawing routine serves the preview and the PNG, so they cannot disagree. */
export function setupPoster(dish: Dish, holding: () => boolean) {
  const cv = $<HTMLCanvasElement>('#poster'), title = $<HTMLInputElement>('#title'), note = $('#download-note'), button = $<HTMLButtonElement>('#download');
  let metro: Metro | null = null, names: string[] = [], facts = '', wasTall = tall(), grown: HTMLCanvasElement | null = null, asked = 0;
  /** Picture of the living network beside the legend, in the plan's own proportions. */
  const inset = (): [number, number] => { const [w, h] = dish.planFrame, k = Math.min((tall() ? 196 : 470) / w, (tall() ? 260 : 250) / h); return [w * k, h * k]; };
  const height = () => (metro ? metro.box[3] + 22 + 4 + 28 + 34 + inset()[1] + 34 : tall() ? 969 : 992);

  const paint = (canvas: HTMLCanvasElement, k: number) => {
    const w = W(), h = Math.round(height()), c = canvas.getContext('2d')!; canvas.width = w * k; canvas.height = h * k; c.setTransform(k, 0, 0, k, 0, 0);
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c0d0d'; c.fillRect(0, 0, w, HEAD);
    c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; const t = title.value.trim() || 'Oatway network map';
    let px = 60; const set = () => { c.font = font(px, 700); (c as unknown as { letterSpacing: string }).letterSpacing = `${-px * 0.04}px`; }; set(); while (px > 24 && c.measureText(t).width > w - 72) { px--; set(); }
    c.fillText(t, PAD, HEAD / 2 + px * 0.34); (c as unknown as { letterSpacing: string }).letterSpacing = '0px';
    if (!metro) { c.fillStyle = '#0c0d0d'; c.font = font(30, 650); c.fillText(dish.stations.length > 1 ? 'The map is being drawn.' : 'No lines yet. Put down two oats.', PAD, HEAD + 70); return; }
    drawMap(c, metro);
    c.fillStyle = '#0c0d0d'; const f = F * metro.labelScale; c.font = font(f);
    metro.labels.forEach((l, i) => { const two = l.lines === 2 ? splitName(names[i]) : null; (two ?? [names[i]]).forEach((s, j) => c.fillText(s, l.x, l.y + f * (0.92 + j * 1.1))); });
    // Underneath: the same network as it grew, and what the lines are called.
    const [iw, ih] = inset(), y0 = metro.box[3] + 22, top = y0 + 32, x = PAD + iw + (tall() ? 22 : 44); c.fillRect(PAD, y0, w - PAD * 2, 4);
    c.font = font(20, 700); c.fillText('As grown', PAD, top + 20); c.fillText('As published', x, top + 20);
    const y = top + 34; c.fillStyle = '#dde4e3'; c.fillRect(PAD, y, iw, ih); if (grown) { c.imageSmoothingQuality = 'high'; c.drawImage(grown, PAD, y, iw, ih); }
    const rows = tall() ? metro.lineCount : 3; c.font = font(20, 600);
    for (let l = 0; l < metro.lineCount; l++) { const cx = x + Math.floor(l / rows) * 230, cy = y + 19 + (l % rows) * 31; c.fillStyle = LINES[l % LINES.length].color; c.fillRect(cx, cy - 13, 36, 12); c.fillStyle = '#0c0d0d'; c.fillText(LINES[l % LINES.length].name, cx + 48, cy); }
    const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), last = tall() ? [`${names.length} stations`, facts.split(', ')[1], `Valid from`, `${date},`, 'while damp.'] : [`${facts} Planned by a slime mould.`, `Valid from ${date}, while damp.`];
    c.font = font(tall() ? 18 : 20, 440); last.forEach((s, i) => c.fillText(s, x, y + ih - 4 - (last.length - 1 - i) * (tall() ? 24 : 29)));
  };
  // The sheet changes height with the plan. If it is above the part of the page in view, that part stays where it is,
  // and nothing moves at all while a finger is holding a lamp further down.
  let queued = 0;
  const show = () => {
    clearTimeout(queued); if (holding()) { queued = window.setTimeout(show, 200); return; }
    const fig = cv.parentElement!, tall0 = fig.offsetHeight, above = fig.getBoundingClientRect().bottom < 0; put();
    const moved = fig.offsetHeight - tall0; if (above && moved && !(CSS.supports('overflow-anchor', 'auto') && getComputedStyle(document.documentElement).overflowAnchor !== 'none')) window.scrollBy({ top: moved, behavior: 'instant' });
  };
  const put = () => { cv.style.setProperty('aspect-ratio', `${W()} / ${Math.round(height())}`); paint(cv, Math.min(2, Math.max(tall() ? 2 : 1.5, devicePixelRatio))); cv.setAttribute('aria-label', metro ? `${title.value}. ${names.length} stations on ${metro.lineCount} lines: ${names.join(', ')}. ${facts}` : 'Empty network map'); button.disabled = !metro; };

  const refresh = () => {
    const p = dish.plan; wasTall = tall();
    if (!p || p.net.edges.length === 0) { if (!dish.busy || dish.stations.length < 2) metro = null; show(); return; }
    if (!dish.poster) return;
    metro = dish.poster; names = dish.stations.map((s) => s.name); facts = `${names.length} stations, ${cm(p.figures.length, dish).toFixed(1)} cm of track.`; show();
    const n = ++asked; void stage.start().then(() => dish.portrait(inset()[0] * 2.5, (c) => { if (n === asked) { grown = c; show(); } }));
  };
  title.oninput = show;
  button.onclick = () => {
    const big = document.createElement('canvas'); paint(big, tall() ? 4 : 2.5);
    big.toBlob((b) => { if (!b) { note.textContent = 'The map could not be drawn. Please try again.'; return; } const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = `${(title.value.trim() || 'oatway-network-map').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'oatway-map'}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); note.textContent = `Saved as ${a.download}, ${big.width} by ${big.height} pixels.`; }, 'image/png');
  };
  addEventListener('resize', () => { if (tall() !== wasTall) { wasTall = tall(); dish.remap(); } });
  return refresh;
}
