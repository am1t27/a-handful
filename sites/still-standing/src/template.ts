// The printable: one sheet, no glue. A 90 degree pop-up where every part stays parallel to the floor or
// to the back wall. A point at depth d and height h comes from the sheet at v = h - d, measured from the
// middle fold, so the whole model is a set of cuts and creases on one flat page. The SVG, the preview on
// screen and the check in scripts/check-template.ts all read the same list.
import { place, type P2, type Panel } from './fold.ts';
import title from './template-title.json' with { type: 'json' };
import type from './template-type.json' with { type: 'json' };

export interface Corner { x0: number; x1: number; d: number; h: number }
export interface Step { kind: 'wall' | 'roof' | 'floor' | 'back'; d0: number; d1: number; y0: number; y1: number; v0: number; v1: number }
export interface Column { x0: number; x1: number; steps: Step[] }
export interface Line { x0: number; v0: number; x1: number; v1: number }
export interface Template { columns: Column[]; cuts: Line[]; mountain: Line[]; valley: Line[]; windows: { x: number; v: number; open: boolean }[]; panels: { x0: number; x1: number; v0: number; v1: number }[] }

export type Paper = 'a4' | 'letter';
export const PAPERS: Record<Paper, { w: number; h: number; name: string }> = { a4: { w: 210, h: 297, name: 'A4' }, letter: { w: 215.9, h: 279.4, name: 'US Letter' } };

const U = 16;
/**
 * Boxes standing in the corner between floor and back, millimetres, x from the centre of the sheet.
 * Each shaft keeps one bare strip, 14 mm wide (its concrete core). That strip runs podium, wall, roof, back, which is a
 * closed parallelogram, so it holds the shaft square and every capsule beside it has something firm to hang on.
 */
export const BOXES: Corner[] = [
  { x0: -80, x1: 80, d: 48, h: 16 }, // two storeys of shops
  { x0: -70, x1: -8, d: 24, h: 104 }, // the tall shaft
  { x0: 8, x1: 70, d: 24, h: 72 }, // the short one
  { x0: -70, x1: -54, d: 40, h: 48 }, { x0: -70, x1: -54, d: 32, h: 72 }, { x0: -54, x1: -38, d: 32, h: 88 }, { x0: -24, x1: -8, d: 40, h: 64 }, { x0: -24, x1: -8, d: 8, h: 112 },
  { x0: 8, x1: 24, d: 40, h: 56 }, { x0: 8, x1: 24, d: 8, h: 80 }, { x0: 38, x1: 54, d: 40, h: 40 }, { x0: 38, x1: 54, d: 32, h: 56 }, { x0: 54, x1: 70, d: 32, h: 64 },
];
export const SHAFTS = [[-70, -8], [8, 70]];

/** The same words on the sheet and on the page. */
export const STEPS = ['Score every fold first. Crease the middle fold only beyond the ends of the model.', 'Cut the solid lines. The round windows can stay printed; to open one, cut its inner ring.', 'Push each box forward from behind as you close the sheet to a right angle.', 'Close it flat, press hard, and open it again.'];
/** Printed on the back, windows would be on the side nobody sees, so there the advice is different. */
export const steps = (back: boolean) => STEPS.map((s, i) => (back && i === 1 ? 'Cut the solid lines. For windows, cut the inner rings: printed ones end up on the hidden side.' : s));

const eq = (a: number, b: number) => Math.abs(a - b) < 1e-6;

export function build(paper: Paper, boxes = BOXES): Template {
  const { w, h } = PAPERS[paper], F = h / 2;
  const xs = [...new Set([-w / 2, w / 2, ...boxes.flatMap((b) => [b.x0, b.x1])])].sort((a, b) => a - b);
  const columns: Column[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i], x1 = xs[i + 1], here = boxes.filter((b) => b.x0 <= x0 + 1e-6 && b.x1 >= x1 - 1e-6);
    // Outline of the union, from the floor at the front up to the back wall: a staircase.
    const outer = here.filter((b) => !here.some((c) => c !== b && c.d >= b.d && c.h >= b.h && (c.d > b.d || c.h > b.h || here.indexOf(c) < here.indexOf(b)))).sort((a, b) => b.d - a.d);
    const steps: Step[] = [], D = outer[0]?.d ?? 0;
    steps.push({ kind: 'floor', d0: F, d1: D, y0: 0, y1: 0, v0: -F, v1: -D });
    let y = 0;
    outer.forEach((b, j) => {
      const next = outer[j + 1]?.d ?? 0;
      steps.push({ kind: 'wall', d0: b.d, d1: b.d, y0: y, y1: b.h, v0: y - b.d, v1: b.h - b.d });
      steps.push({ kind: 'roof', d0: b.d, d1: next, y0: b.h, y1: b.h, v0: b.h - b.d, v1: b.h - next });
      y = b.h;
    });
    steps.push({ kind: 'back', d0: 0, d1: 0, y0: y, y1: F, v0: y, v1: F });
    columns.push({ x0, x1, steps });
  }
  // Where is sheet position v of a column, in the folded model?
  const at = (c: Column, v: number): [number, number] => { const s = c.steps.find((q) => v >= q.v0 - 1e-6 && v <= q.v1 + 1e-6)!; const t = s.v1 === s.v0 ? 0 : (v - s.v0) / (s.v1 - s.v0); return [s.d0 + (s.d1 - s.d0) * t, s.y0 + (s.y1 - s.y0) * t]; };
  const cuts: Line[] = [], mountain: Line[] = [], valley: Line[] = [];
  for (let i = 0; i < columns.length - 1; i++) {
    const a = columns[i], b = columns[i + 1], vs = [...new Set([...a.steps, ...b.steps].flatMap((s) => [s.v0, s.v1]))].sort((p, q) => p - q);
    let open: Line | null = null;
    for (let j = 0; j < vs.length - 1; j++) {
      const m = (vs[j] + vs[j + 1]) / 2, p = at(a, m), q = at(b, m);
      if (vs[j + 1] - vs[j] < 1e-6) continue;
      if (!eq(p[0], q[0]) || !eq(p[1], q[1])) { if (open && eq(open.v1, vs[j])) open.v1 = vs[j + 1]; else cuts.push((open = { x0: a.x1, v0: vs[j], x1: a.x1, v1: vs[j + 1] })); } else open = null;
    }
  }
  const crease = (list: Line[], x0: number, x1: number, v: number) => { const l = list.find((q) => eq(q.v0, v) && eq(q.x1, x0)); if (l) l.x1 = x1; else list.push({ x0, v0: v, x1, v1: v }); };
  for (const c of columns) for (let j = 0; j < c.steps.length - 1; j++) crease(c.steps[j].kind === 'wall' ? mountain : valley, c.x0, c.x1, c.steps[j].v1);

  const windows: Template['windows'] = [];
  for (const c of columns) if (eq(c.x1 - c.x0, U) && SHAFTS.some(([a, b]) => c.x0 >= a && c.x1 <= b)) for (const s of c.steps) if (s.kind === 'wall') {
    // One capsule per unit of height, counted down from the top of the wall.
    for (let y = s.y1; y - U >= Math.max(s.y0, U) - 1e-6; y -= U) windows.push({ x: (c.x0 + c.x1) / 2, v: y - U / 2 - s.d0, open: (Math.round(c.x0 / U) * 5 + Math.round(y / 8) * 3) % 7 !== 0 });
  }
  return { columns, cuts, mountain, valley, windows, panels: columns.flatMap((c) => c.steps.map((s) => ({ x0: c.x0, x1: c.x1, v0: s.v0, v1: s.v1 }))) };
}

/** The sheet as panels for the 3D preview, all printed with the template itself. fold() runs 0 flat to 1 square. */
export function sheetPanels(t: Template, fold: () => number, mm: number, base: Pick<Panel, 'stock' | 'art' | 'thickness'>): Panel[] {
  const out: Panel[] = [];
  t.columns.forEach((c, i) => c.steps.forEach((s) => {
    const same = (n: Column | undefined) => !!n && n.steps.some((q) => q.kind === s.kind && eq(q.d0, s.d0) && eq(q.y0, s.y0) && eq(q.v0, s.v0) && eq(q.v1, s.v1));
    const creases: [number, number, number][] = []; // edges that are folds or plain paper, not cuts
    if (s.kind !== 'floor') creases.push([0, 1, -s.v0 * mm]); if (s.kind !== 'back') creases.push([0, 1, -s.v1 * mm]);
    if (same(t.columns[i - 1])) creases.push([1, 0, -c.x0 * mm]); if (same(t.columns[i + 1])) creases.push([1, 0, -c.x1 * mm]);
    const outer: P2[] = [[c.x0 * mm, s.v0 * mm], [c.x1 * mm, s.v0 * mm], [c.x1 * mm, s.v1 * mm], [c.x0 * mm, s.v1 * mm]];
    out.push({
      ...base, name: s.kind, sheet: { outer, holes: [], creases }, artSide: 1, vellum: 0, lift: 0,
      rig: (_p, m, o) => {
        const w = fold() * (Math.PI / 2), by = Math.sin(w), bz = -Math.cos(w); // the back wall's direction; the floor runs towards +z
        if (s.kind === 'wall' || s.kind === 'back') { const d = s.d0 * mm; place(m, o, 0, d * by, d * (1 + bz), 1, 0, 0, 0, by, bz); }
        else { const y = s.y0 * mm; place(m, o, 0, y * by, y * (1 + bz), 1, 0, 0, 0, 0, -1); }
      },
    });
  }));
  return out;
}

/** Is every face forced to stay parallel to the floor or the back? Returns the faces that would flop. */
export function floppy(t: Template): string[] {
  const id = (i: number, j: number) => `${i}:${j}`, known = new Set<string>();
  t.columns.forEach((c, i) => { known.add(id(i, 0)); known.add(id(i, c.steps.length - 1)); });
  for (let again = true; again; ) {
    again = false;
    t.columns.forEach((c, i) => {
      // Two loose faces between two fixed ones close a parallelogram, and that fixes them.
      let from = 0;
      for (let j = 1; j < c.steps.length; j++) if (known.has(id(i, j))) { if (j - from - 1 <= 2) for (let q = from + 1; q < j; q++) if (!known.has(id(i, q))) { known.add(id(i, q)); again = true; } from = j; }
      // A face carries straight on into the next column wherever there is no cut between them.
      for (const n of [i - 1, i + 1]) t.columns[n]?.steps.forEach((s, q) => { if (!known.has(id(n, q))) return; c.steps.forEach((r, j) => { if (!known.has(id(i, j)) && r.kind === s.kind && eq(r.d0 + r.d1 * (r.kind === 'wall' ? 1 : 0), s.d0 + s.d1 * (s.kind === 'wall' ? 1 : 0)) && (r.kind === 'wall' ? eq(r.d0, s.d0) : eq(r.y0, s.y0)) && Math.min(r.v1, s.v1) - Math.max(r.v0, s.v0) > 1e-6) { known.add(id(i, j)); again = true; } }); });
    });
  }
  return t.columns.flatMap((c, i) => c.steps.map((s, j) => (known.has(id(i, j)) ? '' : `${s.kind} at x ${c.x0}, d ${s.d0}, h ${s.y1}`))).filter(Boolean);
}

const f = (n: number) => String(Math.round(n * 100) / 100);

const GLYPHS = type as unknown as Record<string, [number, string]>;
/** Text as outlines. x is the left edge, or the right edge with end. */
function words(x: number, y: number, s: string, size = 3.6, end = false) {
  const k = size / 1000, w = [...s].reduce((a, c) => a + (GLYPHS[c]?.[0] ?? 0), 0);
  let at = 0;
  return `<g transform="translate(${f(end ? x - w * k : x)} ${f(y)}) scale(${k})">` + [...s].map((c) => { const g = GLYPHS[c]; if (!g) return ''; const o = g[1] ? `<path transform="translate(${at})" d="${g[1]}"/>` : ''; at += g[0]; return o; }).join('') + '</g>';
}

/** A small drawing of what you are making, from the same faces, seen from the front and a little above. */
function drawing(t: Template, x: number, y: number, high: number) {
  const A = -0.62, B = 0.5, ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(B), sb = Math.sin(B);
  // Depth runs towards the reader. Returns page x, page y and distance from the eye.
  const see = (px: number, h: number, d: number): [number, number, number] => { const u = px * ca + d * sa, v = -px * sa + d * ca; return [u, -(h * cb - v * sb), v * cb + h * sb]; };
  type P = [number, number, number];
  const base = 62, cut = 118, out: { p: P[]; fill?: string; line?: boolean }[] = [];
  const put = (q: P[], fill = '#fff', line = true) => out.push({ p: q.map((r) => see(...r)), fill, line }), edge = (a: P, b: P) => out.push({ p: [see(...a), see(...b)], line: true });
  put([[-92, 0, 0], [92, 0, 0], [92, 0, base], [-92, 0, base]]); put([[-92, 0, 0], [92, 0, 0], [92, cut, 0], [-92, cut, 0]]);
  // Column by column from the far side: whatever stands further along is always nearer the eye from here.
  const cols = t.columns.filter((c) => c.x0 > -90 && c.x1 < 90), deep = (c: Column | undefined, h: number) => c?.steps.find((s) => s.kind === 'wall' && h > s.y0 && h < s.y1)?.d0 ?? 0;
  const has = (c: Column | undefined, s: Step) => !!c?.steps.some((q) => q.kind === s.kind && eq(q.d0, s.d0) && eq(q.d1, s.d1) && eq(q.y0, s.y0) && eq(q.y1, s.y1));
  cols.forEach((c, i) => {
    for (const s of c.steps) if (s.kind === 'wall' || s.kind === 'roof') {
      const a: P = [c.x0, s.y0, s.d0], b: P = [c.x1, s.y0, s.d0], e: P = [c.x1, s.y1, s.d1], g: P = [c.x0, s.y1, s.d1];
      put([a, b, e, g], '#fff', false); edge(a, b); edge(g, e); if (!has(cols[i - 1], s)) edge(a, g); if (!has(cols[i + 1], s)) edge(b, e);
    }
    for (const q of t.windows) if (q.open && q.x > c.x0 && q.x < c.x1) { const w = c.steps.find((e) => e.kind === 'wall' && q.v > e.v0 && q.v < e.v1)!, h = q.v + w.d0; put(Array.from({ length: 14 }, (_, n) => [q.x + 4.4 * Math.cos(n * 0.449), h + 4.4 * Math.sin(n * 0.449), w.d0] as P)); }
    const ys = [...new Set([c, cols[i + 1]].flatMap((e) => e?.steps.flatMap((s) => [s.y0, s.y1]) ?? []))].filter((y) => y <= 112).sort((p, q) => p - q);
    for (let j = 0; j < ys.length - 1; j++) { const m = (ys[j] + ys[j + 1]) / 2, d0 = deep(cols[i + 1], m), d1 = deep(c, m); if (d1 > d0 + 1e-6) { put([[c.x1, ys[j], d0], [c.x1, ys[j], d1], [c.x1, ys[j + 1], d1], [c.x1, ys[j + 1], d0]], '#bcd0c6', false); edge([c.x1, ys[j], d1], [c.x1, ys[j + 1], d1]); edge([c.x1, ys[j], d0], [c.x1, ys[j + 1], d0]); } }
  });
  const all = out.flatMap((q) => q.p), x0 = Math.min(...all.map((p) => p[0])), y0 = Math.min(...all.map((p) => p[1])), y1 = Math.max(...all.map((p) => p[1])), k = high / (y1 - y0);
  const d = (p: P[]) => 'M' + p.map((r) => `${f(x + (r[0] - x0) * k)} ${f(y + (r[1] - y0) * k)}`).join('L') + (p.length > 2 ? 'Z' : '');
  return `<g class="print" stroke-linejoin="round" stroke-linecap="round" style="stroke-width:.2">` + out.map((q) => `<path${q.fill ? ` fill="${q.fill}"` : ''}${q.line ? '' : ' stroke="none"'} d="${d(q.p)}"/>`).join('') + '</g>';
}

/**
 * The print. Real millimetres, everything told apart by dash as well as by colour. Lines go on the front, or, with
 * back, mirrored on the side nobody sees, where a fold away from you becomes a fold towards you.
 */
export function svg(paper: Paper, back = false): string {
  const { w, h, name } = PAPERS[paper], t = build(paper), m = back ? -1 : 1, X = (x: number) => f(m * x + w / 2), Y = (v: number) => f(h / 2 - v);
  const path = (l: Line[]) => l.map((q) => `M${X(q.x0)} ${Y(q.v0)}L${X(q.x1)} ${Y(q.v1)}`).join('');
  const L = 16, base = h - 16, away = back ? t.valley : t.mountain, towards = back ? t.mountain : t.valley, side = back ? L : w - L;
  const key = (x: number, y: number, cls: string, label: string) => `<path class="${cls}" d="M${f(x)} ${f(y)}h16"/>` + words(x + 19, y + 1.2, label);
  const ends = t.valley.filter((q) => eq(q.v0, 0)), room = h / 2 - 53 - 52 - 7;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(w)}mm" height="${f(h)}mm" viewBox="0 0 ${f(w)} ${f(h)}" role="img" aria-label="Pop-up template for the Nakagin Capsule Tower, ${name}${back ? ', lines for the back' : ''}">
<title>Nakagin Capsule Tower, one-sheet pop-up template, ${name}${back ? ', lines for the back' : ''}</title>
<style>.cut{stroke:#111;stroke-width:.45;fill:none;stroke-linecap:round}.mountain{stroke:#c2381f;stroke-width:.35;fill:none;stroke-dasharray:5 1.4 .6 1.4}.valley{stroke:#1f5fa8;stroke-width:.35;fill:none;stroke-dasharray:2.2 1.5}.print{stroke:#173f37;stroke-width:.25;fill:none}</style>
<rect width="${f(w)}" height="${f(h)}" fill="#fff"/>
<path fill="#173f37" transform="translate(${f(back ? L + title.width : side)} 23)" d="${title.d}"/>
<g fill="#173f37">${words(side, 40, 'Tokyo, 1972 to 2022', 3.8, !back)}${words(side, 45.4, back ? 'Lines for the back' : 'One sheet, no glue', 3.8, !back)}</g>
<g class="print">${t.windows.map((q) => `<rect x="${f(m * q.x - 6.9 + w / 2)}" y="${f(h / 2 - q.v - 6.9)}" width="13.8" height="13.8" rx=".8"/>` + (q.open ? `<circle cx="${X(q.x)}" cy="${Y(q.v)}" r="4.2"/><circle cx="${X(q.x)}" cy="${Y(q.v)}" r="5.1"/>` : `<path d="M${f(m * q.x - 4 + w / 2)} ${f(h / 2 - q.v + 4)}h3.4m-3.4-1.5h3.4"/>`)).join('')}</g>
<path class="valley" d="${path(towards)}"/>
<path class="mountain" d="${path(away)}"/>
<path class="cut" d="${path(t.cuts)}"/>
${ends.map((q) => `<path class="print" d="M${X(q.x0 < 0 ? q.x0 : q.x1)} ${Y(3)}v6"/>`).join('')}
${drawing(t, L, h / 2 + 53, room)}
<g fill="#173f37">${words(L + room * 1.1 + 6, h / 2 + 53 + room - 6.6, 'What you are making.', 3.4)}${words(L + room * 1.1 + 6, h / 2 + 53 + room - 1.8, 'It stands about 11 cm high.', 3.4)}
${key(L, base - 36, 'cut', 'Cut')}${key(L + 42, base - 36, 'mountain', 'Mountain: fold away')}${key(L + 108, base - 36, 'valley', 'Valley: fold towards you')}
${steps(back).map((s, i) => words(L, base - 24 + i * 5.6, `${i + 1}. ${s}`)).join('')}
${words(w - L, base - 4, 'This line is 30 mm when printed at full size', 2.7, true)}${words(L, base, 'Best on card of 160 to 200 gsm. Gutterfold, paper engineers.', 2.9)}</g>
<path class="print" d="M${f(w - L - 30)} ${f(base)}v-2.4v1.2h30v-1.2v2.4"/>
</svg>`;
}
