// The left half: a foundry section drawing in SVG, in the same projection as the bronze.
import { bell, clamp, flags, onBell, setBell } from './store.ts';
import { inkOf, innerRadius, outerRadius, sx, sy, view, type Box } from './view.ts';
import { IDEAL, LIMITS, buildProfile, type BellParams, type ParamKey, type Profile } from './profile.ts';
import { fillOutline, makeOutline, OUTER_START, RINGS } from './gl/outline.ts';
import { displacement, ring } from './ring.ts';
import { clapper, flightAt, flightWide } from './clapper.ts';

const NS = 'http://www.w3.org/2000/svg';
export const el = <K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}, parent?: Element): SVGElementTagNameMap[K] => {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  parent?.appendChild(e); return e;
};
const f1 = (v: number) => v.toFixed(1);
export const mm = (m: number) => Math.round(m * 1000).toLocaleString('en-GB') + ' mm';

const outline = makeOutline(), svg = document.querySelector<SVGSVGElement>('#drawing')!;
const defs = el('defs', {}, svg);
const hatch = el('pattern', { id: 'hatch', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
el('path', { d: 'M0 0V7', class: 'hatch-line' }, hatch);
const loamHatch = el('pattern', { id: 'loam-dots', width: 13, height: 13, patternUnits: 'userSpaceOnUse' }, defs);
el('path', { d: 'M2 3h1.500M8 1.500l1 1M5 8l1.200-.6M11 10h1M1.500 11l.8.8M9 6.200h.8', class: 'loam-dot' }, loamHatch);
const clip = el('clipPath', { id: 'left' }, defs), clipRect = el('rect', { x: 0, y: 0, width: 1, height: 1 }, clip);

// The ghost of the true bell passes behind the words, never through them.
const free = el('path', { 'clip-rule': 'evenodd' }, el('clipPath', { id: 'free' }, defs));
const root = el('g', { 'clip-path': 'url(#left)' }, svg);
export const layers = { mould: el('g', { class: 'mould' }, root), bell: el('g', {}, root), dims: el('g', { class: 'dims' }, root) };
const copePath = el('path', { class: 'loam-fill', fill: 'url(#loam-dots)' }, layers.mould), corePath = el('path', { class: 'loam-fill', fill: 'url(#loam-dots)' }, layers.mould);
const ideal = el('path', { class: 'ideal', 'clip-path': 'url(#free)' }, layers.bell);
const wall = el('path', { class: 'wall', fill: 'url(#hatch)' }, layers.bell);
const edge = el('path', { class: 'edge' }, layers.bell);
const ghost = el('path', { class: 'ghost' }, layers.bell);
const inside = el('path', { class: 'inside' }, layers.bell);
const clap = el('path', { class: 'clap' }, layers.bell);
const axisLine = el('path', { class: 'axis' }, svg);
const dimPath = el('path', { class: 'dim' }, layers.dims), dimText: Record<string, SVGTextElement> = {};
for (const k of ['mouth', 'height', 'waist', 'shoulder', 'wall']) dimText[k] = el('text', { class: 'dim-text' }, layers.dims);

/** Left outline as a path. `amount` scales the live ringing. */
function linePath(from: number, to: number, amount: number) {
  let d = '';
  const H = bell.profile.height;
  for (let i = from; i < to; i++) {
    const v = outline.y[i] / H, k = amount ? 1 + displacement(-Math.PI / 2, v) * amount * Math.min(1, outline.r[i] / (bell.profile.radius * 0.1)) * bell.profile.radius / Math.max(outline.r[i], 1e-3) : 1;
    d += (i === from ? 'M' : 'L') + f1(sx(-outline.r[i] * k)) + ' ' + f1(sy(outline.y[i]));
  }
  return d;
}
const arrow = (x: number, y: number, dx: number, dy: number) => { const s = 7, t = 2.4; return `M${f1(x)} ${f1(y)}l${f1(dx * s + dy * t)} ${f1(dy * s + dx * t)}M${f1(x)} ${f1(y)}l${f1(dx * s - dy * t)} ${f1(dy * s - dx * t)}`; };

/** The clapper's outline, in ball radii up from the middle of the ball: the same numbers `blender/parts.py` turns the iron one from. */
const CLAPPER: [number, number][] = (() => {
  const pts: [number, number][] = [[0, -3.25], [0.28, -3.24], [0.4, -3.2], [0.5, -3.08], [0.53, -2.92], [0.5, -2.68], [0.42, -2.25], [0.34, -1.8], [0.3, -1.45], [0.3, -1.2]];
  for (let i = 0; i <= 22; i++) { const a = -1.28 + (2.5 * i) / 22; pts.push([Math.max(0.29, Math.cos(a) * (1 + 0.03 * Math.sin(3 * a))), Math.sin(a) * 1.06]); }
  pts.push([0.262, 1.22], [0.25, 1.5]); return pts;
})();
/** Ball, flight and shaft as one line, and the eye it hangs by. */
export function clapperPath() {
  const c = clapper, s = Math.sin(c.angle), k = Math.cos(c.angle), b = c.ball, L = c.length;
  const P = (off: number, up: number) => `${f1(sx(s * (L - up) + k * off))} ${f1(sy(c.pivotY - k * (L - up) + s * off))}`;
  const neck = L - b * 0.62, side = CLAPPER.map(([r, z]) => [r * b * flightWide(-z, c.flight), -flightAt(-z, c.flight) * b] as const);
  let d = 'M' + P(-b * 0.17, neck); for (let i = side.length - 1; i >= 0; i--) d += 'L' + P(-side[i][0], side[i][1]);
  for (const [r, z] of side) d += 'L' + P(r, z); d += 'L' + P(b * 0.17, neck);
  const R = b * 0.42 * view.scale, a = `A${f1(R)} ${f1(R)} 0 1 `; // the eye
  d += `${a}0 ${P(-b * 0.17, neck)}Z`;
  const h = b * 0.2 * view.scale, x = sx(0), y = sy(c.pivotY);
  return d + `M${f1(x - h)} ${f1(y)}a${f1(h)} ${f1(h)} 0 1 0 ${f1(h * 2)} 0a${f1(h)} ${f1(h)} 0 1 0 ${f1(-h * 2)} 0Z`;
}

let idealD: ReturnType<typeof makeOutline> | null = null, stale = true;
onBell((b) => {
  fillOutline(b.profile, outline);
  const q = buildProfile(IDEAL); // the true bell at its own size, so a change of size shows against it
  const off = (Object.keys(LIMITS) as ParamKey[]).some((k) => Math.abs(b.params[k] - IDEAL[k]) > 0.004);
  idealD = off ? makeOutline() : null; if (idealD) fillOutline(q, idealD, false);
  stale = true;
});
export const redraw = () => { stale = true; };

// ---- handles ---------------------------------------------------------------------------------------
export interface HandleDef { key: ParamKey; name: string; dir: 'x' | 'y'; line: 'outer' | 'inner'; say(): string }
const P = () => bell.profile;
export const heightLineX = (p: Profile = P()) => { const r = p.innerAt(p.shoulderY * 0.6); return -Math.max(r * 0.5, Math.min(44 / view.scale, r * 0.6)); };
export const HANDLES: HandleDef[] = [
  { key: 'height', name: 'Height', dir: 'y', line: 'inner', say: () => mm(P().height) },
  { key: 'shoulder', name: 'Shoulder', dir: 'x', line: 'outer', say: () => mm(P().outerAt(P().shoulderY) * 2) + ' across' },
  { key: 'waist', name: 'Waist', dir: 'x', line: 'outer', say: () => mm(P().outerAt(P().shoulderY * 0.64) * 2) + ' across' },
  { key: 'flare', name: 'Flare', dir: 'x', line: 'outer', say: () => (bell.params.flare < 0.3 ? 'nearly straight' : bell.params.flare < 0.7 ? 'gentle' : 'like a trumpet') },
  { key: 'thickness', name: 'Thickness', dir: 'x', line: 'inner', say: () => mm(P().bowThickness) },
  { key: 'lip', name: 'Lip', dir: 'x', line: 'outer', say: () => mm(P().radius * 2) + ' across' },
];
/** Where each handle rests, as a fraction of the side (or of the height). On a flat bell they are spread so that no two sit on each other. */
const rest: Record<ParamKey, number> = { lip: 0.005, thickness: 0.085, flare: 0.27, waist: 0.64, shoulder: 0.955, height: 0.6 };
function settleGrips() {
  const p = P(), side = p.shoulderY * view.scale, gap = Math.min(view.mobile ? 34 : 30, side / 5.2), reach = (view.lip - view.top - (view.mobile ? 26 : 58)) / side;
  const u = gap / side; rest.thickness = Math.max(0.085, u * 0.8); rest.flare = Math.max(0.27, rest.thickness + u);
  // On a tall bell the shoulder is out of the frame, so its handle, and if need be the waist's, waits at the highest point you can reach.
  rest.waist = Math.max(rest.flare + u, Math.min(0.64, reach - u)); rest.shoulder = Math.min(0.985, Math.max(rest.waist + u, Math.min(0.955, reach)));
  rest.height = clamp((view.lip - view.h * (view.mobile ? 0.62 : 0.3)) / (p.height * view.scale), 0.25, 0.78);
  if (Math.abs(sx(heightLineX()) - sx(-p.outerAt(rest.shoulder * p.shoulderY))) < 32) rest.height = Math.min(rest.height, (rest.shoulder * p.shoulderY) / p.height - 34 / (p.height * view.scale));
}
export const dragging = { key: null as ParamKey | null };
/** The handle's point on any profile, in metres on the left half. */
function pointOn(def: HandleDef, p: Profile, u: number): [number, number] {
  if (def.key === 'height') return [heightLineX(p), p.height * u];
  const y = p.shoulderY * u; return [-(def.line === 'outer' ? p.outerAt(y) : p.innerAt(y)), y];
}
/** The value that puts the handle under the pointer, worked from the bell as it was when it was picked up,
 *  so any path out and back ends where it began. */
function solve(def: HandleDef, from: BellParams, u: number, want: number) {
  const axis = def.dir === 'x' ? 0 : 1, at = (v: number) => pointOn(def, buildProfile({ ...from, [def.key]: v }), u)[axis];
  let [a, b] = LIMITS[def.key]; const up = at(b) > at(a);
  for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (at(m) < want === up) a = m; else b = m; }
  return (a + b) / 2;
}
interface Live { def: HandleDef; node: HTMLElement; tag: HTMLElement; box: HTMLElement; w: number; h: number }
const live: Live[] = [];
/** The clapper is a part like the others and has its name on it. */
const clapName = document.createElement('p'); clapName.className = 'clapper-name'; clapName.innerHTML = '<b>Clapper</b> <em>pull and let go</em>';
let clapSize: [number, number] = [0, 0];
export const remeasure = () => { clapSize = [0, 0]; for (const l of live) l.w = 0; };

export function buildHandles(box: HTMLElement, onSettle: () => void) {
  box.appendChild(clapName);
  for (const def of HANDLES) {
    const node = document.createElement('div');
    node.className = `handle ${def.dir}`; node.tabIndex = 0;
    node.setAttribute('role', 'slider'); node.setAttribute('aria-label', def.name);
    node.setAttribute('aria-orientation', def.dir === 'x' ? 'horizontal' : 'vertical');
    node.innerHTML = `<i></i><span><b>${def.name}</b> <em></em></span>`;
    box.appendChild(node);
    live.push({ def, node, tag: node.querySelector('em')!, box: node.querySelector('span')!, w: 0, h: 0 });
    const [lo, hi] = LIMITS[def.key];
    let start: { x: number; y: number; from: BellParams; p: [number, number]; s: number; live: boolean } | null = null;
    node.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      if (e.pointerType !== 'touch') e.preventDefault();
      node.classList.add('by-hand'); node.focus({ preventScroll: true }); node.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY, from: { ...bell.params }, p: pointOn(def, P(), rest[def.key]), s: view.scale, live: e.pointerType !== 'touch' };
      dragging.key = def.key; node.classList.add('held'); document.documentElement.classList.add('drawing');
    });
    node.addEventListener('pointermove', (e) => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = start.y - e.clientY;
      if (!start.live) { if (Math.abs(def.dir === 'x' ? dx : dy) < 5) return; start.live = true; }
      if (dx === 0 && dy === 0) { setBell(start.from); return; }
      setBell({ ...start.from, [def.key]: solve(def, start.from, rest[def.key], def.dir === 'x' ? start.p[0] + dx / start.s : start.p[1] + dy / start.s) });
    });
    const end = () => { if (!start) return; start = null; dragging.key = null; node.classList.remove('held'); document.documentElement.classList.remove('drawing'); for (const l of live) l.w = 0; stale = true; onSettle(); };
    node.addEventListener('pointerup', end); node.addEventListener('lostpointercapture', end);
    // The page took the gesture for a scroll: put the bell back as it was.
    node.addEventListener('pointercancel', () => { if (start) setBell(start.from); end(); });
    node.addEventListener('blur', () => node.classList.remove('by-hand'));
    node.addEventListener('keydown', (e) => {
      node.classList.remove('by-hand');
      // Left and right move the point left and right; up and down mean more and less.
      const out = def.key === 'lip' || def.key === 'waist' || def.key === 'shoulder' ? -1 : 1, step = (hi - lo) / (e.shiftKey ? 12 : 60), v = bell.params[def.key];
      const by = { ArrowUp: 1, ArrowDown: -1, ArrowRight: out, ArrowLeft: -out, PageUp: 5, PageDown: -5 }[e.key];
      const to = by !== undefined ? v + step * by : e.key === 'Home' ? lo : e.key === 'End' ? hi : null;
      if (to === null) return;
      e.preventDefault(); setBell({ [def.key]: to }); onSettle();
    });
  }
  onBell(() => {
    for (const l of live) {
      const { def, node, tag } = l; l.w = 0; // measured again when it is next placed
      const [lo, hi] = LIMITS[def.key], say = def.say();
      tag.textContent = say;
      node.setAttribute('aria-valuemin', '0'); node.setAttribute('aria-valuemax', '100');
      node.setAttribute('aria-valuenow', String(Math.round(((bell.params[def.key] - lo) / (hi - lo)) * 100))); node.setAttribute('aria-valuetext', say);
    }
  });
}

// ---- per frame ---------------------------------------------------------------------------------------
export interface DrawState { /** 0 to 1: the section line being drawn for the first time. */ drawn: number; sheet: number; dims: number; wall: number; section: number; core: number; cope: number; down: number; up: number }
let last = '';
export function drawFrame(s: DrawState) {
  const key = `${f1(view.axis)}|${f1(view.lip)}|${view.scale.toFixed(2)}|${view.w}|${view.h}|${f1(view.cut)}|${s.sheet.toFixed(3)}|${s.dims.toFixed(3)}|${s.wall.toFixed(3)}|${s.section.toFixed(3)}|${s.core.toFixed(3)}|${s.cope.toFixed(3)}|${s.down.toFixed(3)}|${s.up.toFixed(3)}|${s.drawn.toFixed(3)}`;
  const moving = ring.energy > 0.002 || clapper.held || clapper.vel !== 0;
  if (key === last && !stale && !moving) return;
  const posed = key !== last || stale; last = key; stale = false;
  svg.style.opacity = f1(s.sheet) === '0.0' ? '0' : s.sheet.toFixed(3);
  svg.style.visibility = s.sheet < 0.004 ? 'hidden' : 'visible';
  if (s.sheet < 0.004) return;
  const p = bell.profile;
  if (posed) {
    svg.setAttribute('viewBox', `0 0 ${view.w} ${view.h}`);
    clipRect.setAttribute('width', f1(Math.max(0, view.axis))); clipRect.setAttribute('y', f1(view.top)); clipRect.setAttribute('height', f1(view.foot - view.top));
    const split = view.cut > view.axis * 0.5;
    axisLine.setAttribute('d', split ? `M${f1(view.axis)} ${f1(view.top)}V${f1(view.foot)}` : `M${f1(view.axis)} ${f1(sy(p.height) - 8)}V${f1(sy(0) + 40)}`);
    ideal.setAttribute('d', idealD && s.dims > 0.02 ? (() => { let d = ''; for (let i = OUTER_START; i < RINGS; i += 3) d += (d ? 'L' : 'M') + f1(sx(-idealD!.r[i])) + ' ' + f1(sy(idealD!.y[i])); return d; })() : '');
    wall.style.opacity = String(s.wall * clamp((s.drawn - 0.72) / 0.28));
    for (const e of [edge, inside]) { e.setAttribute('pathLength', '1'); e.style.strokeDasharray = s.drawn < 1 ? `${s.drawn} 1.01` : 'none'; }
    layers.dims.style.opacity = s.dims.toFixed(3); ideal.style.opacity = (s.dims * 0.75).toFixed(3); clap.style.opacity = s.dims.toFixed(3);
    if (!dragging.key) settleGrips();
    dims(p);
    layers.mould.style.opacity = s.section.toFixed(3);
    if (s.section > 0.01) {
      const R = p.radius, H = p.height, rise = -(1 - s.up) * H * 2.4, o = rise - s.down * H * 2.1;
      // The model goes round by angle. A section has no angle, so here the loam thickens in place as the board passes.
      const inn = p.inner, out = p.outer, top = H * 1.13, w = R * 1.36, c = clamp(s.cope), pts = (l: typeof inn, off: number, min = 0) => l.map(([r, y]) => `${f1(sx(-Math.max(min, r)))} ${f1(sy(y + off))}`);
      corePath.setAttribute('d', `M${f1(sx(0))} ${f1(sy(o - R * 0.16))}H${f1(sx(-R * 1.2))}V${f1(sy(o))}L${pts(inn, o).join('L')}H${f1(sx(0))}Z`);
      corePath.style.opacity = s.core >= 1 ? '1' : (0.12 + 0.88 * s.core).toFixed(3);
      const d = c < 0.002 ? '' : `M${f1(sx(-w))} ${f1(sy(rise))}L${f1(sx(-w * 0.9))} ${f1(sy(rise + top))}H${f1(sx(-R * 0.13))}L${pts(out, rise, R * 0.13).reverse().join('L')}Z`;
      copePath.style.opacity = (0.12 + 0.88 * c).toFixed(3);
      copePath.setAttribute('d', d);
    }
  }
  const amt = ring.energy > 0.002 ? 1 : 0;
  if (s.wall > 0.01 && (posed || moving)) wall.setAttribute('d', linePath(0, RINGS, amt) + 'Z');
  edge.setAttribute('d', linePath(OUTER_START - 9, RINGS, amt)); inside.setAttribute('d', linePath(0, OUTER_START - 8, amt));
  // The far swing of the same motion, as a founder would sketch it.
  ghost.setAttribute('d', amt && !flags.reduced ? linePath(OUTER_START, RINGS, -1) : '');
  ghost.style.opacity = String(Math.min(0.5, ring.energy * 0.5));
  if (s.dims > 0.02) clap.setAttribute('d', clapperPath());
}

/** One hole for the headline and what hangs under it, one for the reading. */
function holes() {
  const rect = (q: string) => document.querySelector(q)!.getBoundingClientRect(), a = rect('h1');
  let foot = a.bottom; for (const q of ['.lede', '.hero-copy .meaning', '.hero-copy .shapes']) { const r = document.querySelector(q)?.getBoundingClientRect(); if (r && r.width) foot = Math.max(foot, r.bottom); }
  const b = rect('.reading'), box = (l: number, t: number, r: number, e: number) => `M${f1(l - 8)} ${f1(t - 2)}H${f1(r + 8)}V${f1(e + 4)}H${f1(l - 8)}Z`;
  return `M0 0H${view.w}V${view.h}H0Z` + box(a.left, a.top, a.right, foot) + box(b.left, b.top, b.right, b.bottom);
}
function dims(p: typeof bell.profile) {
  if (idealD) free.setAttribute('d', holes());
  let d = '';
  const mouthY = sy(0) + (view.mobile ? 26 : 40), xl = sx(-p.radius), ax = view.axis;
  d += `M${f1(xl)} ${f1(sy(0) + 8)}V${f1(mouthY + 7)}M${f1(xl)} ${f1(mouthY)}H${f1(ax)}` + arrow(xl, mouthY, 1, 0) + arrow(ax, mouthY, -1, 0);
  const hx = sx(heightLineX()), top = sy(p.height), bot = sy(0);
  d += `M${f1(hx)} ${f1(top)}V${f1(bot)}M${f1(xl)} ${f1(bot)}H${f1(ax)}` + arrow(hx, bot, 0, -1) + arrow(hx, top, 0, 1);
  dimPath.setAttribute('d', d);
  const put = (k: string, x: number, y: number, t: string, anchor: string) => { const e = dimText[k]; e.setAttribute('x', f1(x)); e.setAttribute('y', f1(y)); e.setAttribute('text-anchor', anchor); if (e.textContent !== t) e.textContent = t; };
  put('mouth', (xl + ax) / 2, mouthY - 6, view.mobile ? `Half of ${mm(p.radius * 2)}` : '', 'middle'); // on a desktop the Lip label says it
  place(p, hx);
}
/** Everything a label must not sit on, and the best free place near its point. Words first, then the line itself, then other labels. */
function place(p: Profile, hx: number) {
  for (const l of live) if (!l.w) { l.w = l.box.offsetWidth; l.h = l.box.offsetHeight; }
  if (!clapSize[0]) clapSize = [clapName.offsetWidth, clapName.offsetHeight];
  const hold = document.querySelector('#drawing-room .hold')!.getBoundingClientRect(), words: Box[] = [];
  for (const q of ['h1', '.lede', '.hero-copy .shapes', '.reading', '.brandbox', '.hero-copy .meaning', '#drawing-room .strike', '.sound']) { const top = q === '.brandbox' || q === '.sound' ? 0 : hold.top; for (const r of inkOf(q)) words.push({ l: r.left - hold.left, t: r.top - top, r: r.right - hold.left, b: r.bottom - top }); }
  { const r = document.querySelector('.scale-in')!.getBoundingClientRect(); words.push({ l: r.left - hold.left, t: r.top - hold.top + (view.mobile ? 0 : 12), r: r.right - hold.left, b: r.bottom - hold.top + 4 }); }
  if (view.mobile) { const c = (sx(-p.radius) + view.axis) / 2, y = sy(0) + 26; words.push({ l: c - 48, t: y - 19, r: c + 48, b: y - 3 }); }
  const mouth = sy(0), rule = mouth + (view.mobile ? 26 : 40), xl = sx(-p.radius), top = sy(p.height);
  const hit = (a: Box, b: Box, pad = 3) => Math.max(0, Math.min(a.r, b.r) + pad - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) + pad - Math.max(a.t, b.t));
  const wallCost = (a: Box, pad = 5) => { let c = 0; for (let k = 0; k <= 5; k++) { const y = a.t + ((a.b - a.t) * k) / 5, m = (view.lip - y) / view.scale, ro = outerRadius(m); if (ro > 0) c += Math.max(0, Math.min(a.r, sx(-innerRadius(m))) + pad - Math.max(a.l, sx(-ro) - pad)); } return c; };
  const spots = live.map((l) => { const [mx, my] = pointOn(l.def, p, rest[l.def.key]); return { l, my, x: sx(mx), y: sy(my) }; }), taken: Box[] = [];
  const dots = spots.map((q) => ({ l: q.x - 12, t: q.y - 12, r: q.x + 12, b: q.y + 12, own: q.l as Live | null }));
  const best = (own: Live | null, w: number, h: number, options: [number, number, number][]) => {
    let min = Infinity, at: Box = { l: 0, t: 0, r: w, b: h }, onWall = 0;
    for (const [x, y, dislike] of options) {
      const a = { l: x, t: y, r: x + w, b: y + h }; let c = dislike;
      for (const b of words) c += hit(a, b, 6) * 0.6; for (const b of taken) c += hit(a, b) * 0.4; for (const b of dots) c += hit(a, b, b.own === own ? 0 : 3) * 0.5;
      const w0 = wallCost(a); c += w0 * 1.6; c += Math.max(0, 6 - a.l) * 40 + Math.max(0, a.r - view.axis + (view.mobile ? 2 : 8)) * (view.mobile ? 3 : 12) + Math.max(0, 6 - a.t) * 80 + Math.max(0, a.b - view.h + 6) * 80;
      if (own?.def.key !== 'height' && a.l < hx + 4 && a.r > hx - 4 && a.b > top && a.t < mouth) c += 26;
      if (a.r > xl && a.l < view.axis) { if (a.t < mouth && a.b > mouth) c += 26; if (a.t < rule && a.b > rule) c += 30; }
      if (c < min) { min = c; at = a; onWall = wallCost(a, 0); }
    }
    const crowd = taken.reduce((c, b) => c + hit(at, b, -2), 0) > 0; if (!crowd) taken.push(at); return { at, onWall, crowd };
  };
  /** A label a little way off still belongs to its point; one far away belongs to nothing. */
  const far = (d: number) => Math.abs(d) * 0.35 + Math.max(0, Math.abs(d) - 26) * 1.6;
  const steps = [0, -16, 16, -30, 30, -46, 46, -64, 64];
  for (const { l, my, x, y } of [...spots].sort((a, b) => (a.l.def.key === 'lip' ? -1 : b.l.def.key === 'lip' ? 1 : a.y - b.y))) {
    const { def, w, h } = l, o: [number, number, number][] = [], level = Math.min(my, p.shoulderY), inner = sx(-p.innerAt(level)), outer = sx(-p.outerAt(level));
    if (def.key === 'lip') { if (!view.mobile) o.push([x + 15, y + 9, 0]); for (const d of steps) o.push([x - 20 - w, y - h / 2 + d, 4 + Math.abs(d) * 0.25], [x + 15, y + 9 + Math.abs(d), 8 + Math.abs(d) * 0.3]); }
    else if (def.key === 'height') for (const d of steps) o.push([x + 18, y - h / 2 + d, Math.abs(d) * 0.3], [x - 18 - w, y - h / 2 + d, 6 + Math.abs(d) * 0.3], [x - w / 2, y + 17 + Math.abs(d), 9 + Math.abs(d) * 0.3]);
    else for (const d of steps) o.push([Math.max(inner + 12, x + 20), y - h / 2 + d, far(d)], [Math.max(inner + 12, x + 20) + 16, y - h / 2 + d, 4 + far(d)], [outer - 38 - w, y - h / 2 + d, 9 + far(d)], [outer - 22 - w, y - h / 2 + d, 5 + far(d)]);
    const { at, onWall, crowd } = best(l, w, h, o);
    l.box.classList.toggle('crowd', crowd); // no room beside its neighbours: the name waits until the point is touched
    if (def.key === 'lip') document.documentElement.style.setProperty('--lipx', f1(xl - 20) + 'px');
    l.box.classList.toggle('clear', onWall > 0);
    l.node.style.transform = `translate(${f1(x)}px, ${f1(y)}px)`; l.box.style.transform = `translate(${f1(at.l - x + 22)}px, ${f1(at.t - y + 22)}px)`;
  }
  const [cw, ch] = clapSize, edge = view.axis - clapper.ball * 0.62 * view.scale - 14, foot = view.lip - (clapper.pivotY - clapper.length - clapper.ball * 2.6) * view.scale, o: [number, number, number][] = [];
  o.push([edge - cw, rule + 7, 0], [edge - cw - 14, rule + 7, 2]);
  for (const d of steps) o.push([edge - cw, foot - ch / 2 + d, 6 + Math.abs(d) * 0.3]);
  const { at, crowd } = best(null, cw, ch, o); clapName.classList.toggle('crowd', view.mobile && (crowd || at.t > rule + 24)); clapName.style.transform = `translate(${f1(at.l)}px, ${f1(at.t)}px)`;
}
const keys = document.querySelector('.keys')!;
/** The name is for the clapper at rest; it steps aside while the clapper is away. */
export function frameClapName() { const away = Math.abs(clapper.angle) > clapper.max * 0.5 || clapper.held; clapName.classList.toggle('away', away); keys.classList.toggle('away', away); }
