// The book as an object: a cover whose title stands up out of its own die-cut holes, six folded cards,
// each with a tab, and two blocks of plain leaves. pos runs 0 (shut) to 6 (last card) and on to 7 (put away).
import { Matrix4, type Texture } from 'three';
import letters from './letters.json';
import { SPREADS, BLANK, COVER } from './data.ts';
import { HALF_PI, PAGE_H, PAGE_W, place, rect, type Art, type P2, type Panel, type Sheet } from './fold.ts';
import { Atlas, buildMesh, type PanelMesh } from './mesh.ts';
import { DISPLAY, PLANS, Press, yearFace } from './prints.ts';
import { PICTO } from './picto.ts';
import type { Stage } from './stage.ts';
import { ALL } from './buildings/index.ts';

const W = PAGE_W, H = PAGE_H, TB = 0.0075, GAP = 0.0055, TC = TB * 2 + GAP, CV = 0.012, N = 6;
export const Y0 = CV + 0.012 + (N - 1) * TC + TB;
export const AJAR = (25 * Math.PI) / 180;
const IDENTITY = new Matrix4().elements;
const SLIDE = 5.2;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };

export const STOCKS = [...SPREADS.map((s) => s.stock), BLANK.stock];
export const TABS = [...SPREADS.map((s) => s.table), BLANK.table];
export const tabZ = (k: number) => -0.555 + (k - 1) * 0.205; // k from 1

function rounded(x0: number, z0: number, x1: number, z1: number, r: number, side: 1 | -1): P2[] {
  // Only the fore-edge corners are rounded.
  const out: P2[] = [], fore = side > 0 ? x1 : x0, g = side > 0 ? x0 : x1, n = 6;
  out.push([g, z0]);
  for (let i = 0; i <= n; i++) { const a = (i / n) * HALF_PI; out.push([fore - side * r + side * r * Math.sin(a), z0 + r - r * Math.cos(a)]); }
  for (let i = 0; i <= n; i++) { const a = (i / n) * HALF_PI; out.push([fore - side * r + side * r * Math.cos(a), z1 - r + r * Math.sin(a)]); }
  out.push([g, z1]);
  return out;
}
function leftBoard(): P2[] {
  const o = rounded(-W, -H / 2, 0, H / 2, 0.018, -1), z = 0.36, r = 0.075, cut: P2[] = [];
  for (let i = 0; i <= 14; i++) { const a = -HALF_PI + (i / 14) * Math.PI; cut.push([-W + r * Math.cos(a) * 0.9, z + r * Math.sin(a)]); }
  // after the far fore-edge corner, on the way to the near one
  return [...o.slice(0, 8), ...cut, ...o.slice(8)];
}

const board = (panel: Partial<Panel> & Pick<Panel, 'name' | 'sheet' | 'rig' | 'stock'>): Panel => ({ artSide: 1, thickness: TB, vellum: 0, lift: 0, ...panel });

interface Card { mesh: PanelMesh; m: Matrix4; building: PanelMesh | null; bm: Matrix4; seen: number }

export class Book {
  theta = AJAR; pos = 0; letters = 1; /** 1 when the title stands */
  cards: Card[] = [];
  private cover!: PanelMesh; private coverM = new Matrix4(); private coverF = 0; private fill = [0, 0]; private away = 0;
  private stage: Stage; private scale: number; private tmp = new Matrix4();
  constructor(stage: Stage, scale = 1) {
    this.stage = stage; this.scale = scale;
    this.makeCover();
    for (let k = 1; k <= N; k++) this.cards.push(this.makeCard(k));
  }

  private makeCard(k: number): Card {
    const s = SPREADS[k - 1], stock = STOCKS[k - 1], plan = s && PLANS[s.id];
    const page = (side: 1 | -1): Art => ({ key: 'page' + side, ppu: 1300, box: side > 0 ? [0, -H / 2, W, H / 2] : [-W, -H / 2, 0, H / 2], draw: (c) => { if (plan) plan(new Press(c, s.ink, s.tint, k * 7), side); } });
    const face: Art = { key: 'face', ppu: 900, box: [-W, -H / 2, 0, H / 2], draw: (c) => { if (s) yearFace(c, s.opened, s.name, s.where.replace(/, \d+$/, ''), s.ink, s.tint, true, s.small, PICTO[k - 1], false); } };
    const end: Art = { key: 'end', ppu: 900, box: [0, -H / 2, W, H / 2], draw: (c) => { c.translate(W, 0); if (s) yearFace(c, s.gone, s.name, s.goneNote, s.ink, s.tint, true, s.small, PICTO[k - 1], true); } };
    const self = this;
    const panels: Panel[] = [
      board({ name: 'right board', stock, sheet: { outer: rounded(0, -H / 2, W, H / 2, 0.018, 1), holes: [] }, artSide: -1, art: page(1), artBack: s ? end : undefined, lift: TB / 2, rig: (_p, m, o) => place(m, o, 0, 0, 0, 1, 0, 0, 0, 0, 1) }),
      board({ name: 'left board', stock, sheet: { outer: leftBoard(), holes: [] }, artSide: -1, art: page(-1), artBack: s ? face : undefined, lift: TB / 2, rig: (_p, m, o) => { const t = self.angle(k); place(m, o, 0, GAP * (1 - t / Math.PI), 0, -Math.cos(t), -Math.sin(t), 0, 0, 0, 1); } }),
    ];
    const atlas = new Atlas(2600, this.scale), first = this.stage.allocBones(panels.length);
    const mesh = buildMesh(panels, first, this.stage.materials(null), atlas);
    this.stage.scene.add(mesh.mesh);
    return { mesh, m: mesh.mesh.matrixWorld, building: null, bm: new Matrix4(), seen: 0 };
  }

  private makeCover() {
    const o = 0.022, self = this;
    const outline = rounded(-0.012, -H / 2 - o, W + o, H / 2 + o, 0.02, 1);
    // Lay the title out: two lines, each set to the full width of the board.
    const rows: [string, number, number][] = [['STILL', 0.86, -0.13], ['STANDING', 0.86, 0.2]];
    const holes: P2[][] = [], stand: Panel[] = [];
    const L = letters as unknown as Record<string, { w: number; rings: P2[][] }>;
    for (const [word, width, base] of rows) {
      const track = 0.012, w = [...word].reduce((a, ch) => a + L[ch].w + track, 0) - track, k = width / w;
      let x = 0.07;
      for (const ch of word) {
        const g = L[ch], x0 = x, z0 = base;
        // Letter outline in board coordinates: up the letter is away from the reader (-z). Cut flat at the hinge.
        const flat = (ring: P2[]) => ring.map(([a, b]) => [a * k, Math.max(0, b) * k] as P2).filter((p, n, all) => { const a = all[(n + all.length - 1) % all.length], b = all[(n + 1) % all.length]; return Math.hypot(p[0] - b[0], p[1] - b[1]) > 1e-5 && !(p[1] === 0 && a[1] === 0 && b[1] === 0); });
        holes.push(flat(g.rings[0]).map(([a, b]) => [x0 + a, z0 - b] as P2));
        const shape: Sheet = { outer: flat(g.rings[0]), holes: g.rings.slice(1).map(flat) };
        const i = stand.length;
        stand.push(board({ name: 'letter ' + ch, stock: COVER.letter, thickness: CV * 0.72, sheet: shape, artSide: 1, lift: -CV * 0.36, rig: (_p, m, oo) => {
          const a = HALF_PI * 0.93 * self.rise(i); // 0 lies in its hole, up to a little short of upright
          place(m, oo, x0, CV, z0, 1, 0, 0, 0, Math.sin(a), -Math.cos(a));
        } }));
        x += (g.w + track) * k;
      }
    }
    const lay = (y: number) => (_p: number, m: Float32Array, oo: number) => place(m, oo, 0, y, 0, 1, 0, 0, 0, 0, 1);
    const panels: Panel[] = [
      board({ name: 'cover', stock: COVER.board, thickness: CV, sheet: { outer: outline, holes }, artSide: -1, art: { key: 'cover', ppu: 1000, draw: coverPrint }, lift: -CV / 2, rig: lay(0) }),
      board({ name: 'liner', stock: COVER.liner, thickness: 0.002, sheet: outline.map(([x, z]) => [x, z] as P2) as unknown as Sheet, artSide: 0, lift: 0.001, rig: lay(0) }),
      board({ name: 'hole paper', stock: COVER.hole, thickness: 0.001, sheet: { outer: rect(0.04, -0.42, 0.97, 0.24), holes: [] }, artSide: 0, lift: -0.0022, rig: lay(0) }),
      ...stand,
      board({ name: 'back cover', stock: COVER.board, thickness: CV, sheet: { outer: outline, holes: [] }, lift: -CV / 2, rig: (_p, m, oo) => { place(m, oo, -self.away * SLIDE, 0, 0, 1, 0, 0, 0, 0, 1); self.world(m, oo); } }),
      ...this.leaves(),
      ...STOCKS.map((_, i) => board({ name: 'tab', stock: TABS[i], thickness: 0.0035, sheet: { outer: tabShape(tabZ(i + 1)), holes: [] }, artSide: -1, art: { key: 'tab' + i, ppu: 1100, draw: (c) => tabPrint(c, i + 1) }, artBack: { key: 'tabback' + i, ppu: 1100, draw: (c) => tabPrint(c, i + 1, true) }, /* glued inside the board, so only what sticks out is ever seen */ lift: TB / 2, rig: (_p, m, oo) => { const c = self.cards[i]; m.set(c ? c.m.elements : IDENTITY, oo); const out = self.tabOut(i + 1); for (let q = 0; q < 3; q++) m[oo + 12 + q] += m[oo + q] * out; self.turnUp(m, oo); self.world(m, oo); } })),
    ];
    panels[1].sheet = { outer: outline, holes: [] };
    const first = this.stage.allocBones(panels.length);
    this.cover = buildMesh(panels, first, this.stage.materials(null), new Atlas(1400, this.scale));
    this.stage.scene.add(this.cover.mesh);
    this.coverM = this.cover.mesh.matrixWorld;
  }
  /** From the usual frame to the page's: sheets on a page are written (x, z) with their top at -n. */
  private turnUp(m: Float32Array, o: number) { const x = m[o + 4], y = m[o + 5], z = m[o + 6]; m[o + 4] = m[o + 8]; m[o + 5] = m[o + 9]; m[o + 6] = m[o + 10]; m[o + 8] = -x; m[o + 9] = -y; m[o + 10] = -z; }
  /** The back cover and the loose blocks live in the cover's mesh but not in the cover's frame. */
  private world(m: Float32Array, o: number) {
    this.tmp.copy(this.coverM).invert();
    const a = this.tmp.elements, r = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) { let s = 0; for (let j = 0; j < 4; j++) s += a[j * 4 + i] * m[o + c * 4 + j]; r[c * 4 + i] = s; }
    for (let i = 0; i < 16; i++) m[o + i] = r[i];
  }
  /** Plain leaves before the first card and after the last, so both sides of the open book stay level. */
  private leaves(): Panel[] {
    const out: Panel[] = [], n = 9, self = this;
    for (const side of [1, -1] as const) for (let i = 0; i < n; i++) {
      const jig = ((i * 7) % 5) * 0.0012;
      out.push(board({ name: 'leaf', stock: side < 0 && i === n - 1 ? COVER.board : i % 3 === 1 ? '#efe6d8' : '#f7f1e6', thickness: 0.006, art: side < 0 && i === n - 1 ? { key: 'endpaper', ppu: 800, box: [-W, -H / 2, 0, H / 2], draw: endpaper } : undefined, artSide: 0, sheet: { outer: rounded(side > 0 ? 0 : -W + 0.004 + jig, -H / 2 + 0.004 + jig, side > 0 ? W - 0.004 - jig : 0, H / 2 - 0.004 - jig, 0.018, side), holes: [] }, rig: (_p, m, o) => {
        const h = self.fill[side > 0 ? 0 : 1], y = CV + (h * (i + 0.5)) / n;
        if (side > 0) { place(m, o, -self.away * SLIDE, y, 0, 1, 0, 0, 0, 0, 1); self.squash(m, o, Math.max(0.02, h / n / 0.0062)); self.world(m, o); }
        else { // turns with the cover
          const a = self.coverF * Math.PI; place(m, o, 0, 0, 0, Math.cos(a - Math.PI), Math.sin(a - Math.PI), 0, 0, 0, 1);
          const yy = -(h * (i + 0.5)) / n; // on the inner side of the cover board
          place(m, o, 0, yy, 0, -1, 0, 0, 0, 0, 1); self.squash(m, o, Math.max(0.02, h / n / 0.0062));
        }
      } }));
    }
    return out;
  }
  private squash(m: Float32Array, o: number, k: number) { m[o + 8] *= k; m[o + 9] *= k; m[o + 10] *= k; }

  private rise(i: number) { return typeof this.letters === 'number' ? ease(clamp(this.letters * 1.7 - i * 0.055)) : 1; }

  /** A turned page's tab is drawn out from the stack by as much as the pages above it hide, so it shows like the ones on the right. */
  tabOut(k: number) { const s = clamp(this.pos, 0, N), t = ease((s - k - 0.2) / 0.6); return t * (0.012 + 0.024 * clamp(s - 1 - k, 0, 5) + 0.026 * (this.theta / Math.PI) * (this.current > k ? 1 : 0)); }

  /** Opening angle of card k at the current state. */
  angle(k: number) { return k === this.current ? this.theta : 0; }
  get current() { return Math.round(clamp(this.pos, 0, N)); }

  /** Make sure card k has its building and its textures; let go of the ones far away. */
  prepare(k: number) {
    if (k < 1 || k > N) return;
    const c = this.cards[k - 1];
    if (!c.building && ALL[k - 1]) {
      const b = ALL[k - 1]!(), atlas = new Atlas(2048, this.scale), first = this.stage.allocBones(b.panels.length);
      c.building = buildMesh(b.panels, first, this.stage.materials(null), atlas);
      c.building.mesh.visible = false;
      this.stage.scene.add(c.building.mesh);
    }
    const cold = !c.building?.atlas.texture;
    this.ink(c.mesh); if (c.building) this.ink(c.building);
    if (cold) { this.stage.warm(c.mesh.mesh, c.mesh.atlas.texture); if (c.building) this.stage.warm(c.building.mesh, c.building.atlas.texture); }
  }
  private ink(p: PanelMesh) { const t = p.atlas.draw(); for (const m of p.mesh.material as unknown as { uniforms: Record<string, { value: Texture | null }> }[]) { m.uniforms.ink.value = t; (m.uniforms.inked.value as unknown) = 1; } }
  private blot(p: PanelMesh) { p.atlas.drop(); for (const m of p.mesh.material as unknown as { uniforms: Record<string, { value: unknown }> }[]) { m.uniforms.ink.value = null; m.uniforms.inked.value = 0; } }
  tidy(k: number) {
    this.ink(this.cover);
    for (let i = 1; i <= N; i++) { const c = this.cards[i - 1]; if (Math.abs(i - k) > 2) { this.blot(c.mesh); if (c.building) this.blot(c.building); } else if (Math.abs(i - k) <= 1) this.ink(c.mesh); }
  }
  get triangles() { return this.cards.reduce((a, c) => a + c.mesh.triangles + (c.building?.triangles ?? 0), this.cover.triangles); }

  private write(p: PanelMesh, phi: number) { const d = this.stage.boneData; for (let i = 0; i < p.panels.length; i++) p.panels[i].rig(phi, d, (p.first + i) * 16); }

  /** Pose everything. away slides the whole book off the table. */
  update(away = 0) {
    this.away = away;
    const s = clamp(this.pos, 0, N), dx = -away * SLIDE, cur = this.current;
    const s1 = Math.max(1, s);
    // Turning: the first and last fifth of a turn belong to the card opening and closing.
    const f = (i: number) => ease((s - i - 0.2) / 0.6); // how far card i (0 is the cover) has turned
    this.coverF = f(0);
    this.fill[0] = Y0 - (N - s1) * TC - TB - CV + 0; // what is left under the last card
    this.fill[1] = 0.018 + (Y0 - TB - CV - 0.018 - Math.max(0, s1 - 1) * TC) * ease(this.coverF);
    this.fill[1] = Math.max(0.004, this.fill[1]);
    const shutY = Y0 + GAP + TB + 0.018, cy = shutY + (CV - shutY) * this.coverF + Math.sin(this.coverF * Math.PI) * 0.02;
    this.coverM.makeRotationZ(this.coverF * Math.PI).setPosition(dx, cy, 0);
    for (let k = 1; k <= N; k++) {
      const c = this.cards[k - 1], t = f(k), yR = Y0 - Math.max(0, k - s1) * TC, yL = Y0 - TB * 2 - Math.max(0, s - 1 - k) * TC;
      const y = yR + (yL - yR) * t;
      c.m.makeRotationZ(t * Math.PI).setPosition(dx, y, 0);
      this.write(c.mesh, 0);
      if (c.building) {
        const th = this.angle(k), show = k === cur && th > 0.03 && t < 0.01;
        c.building.mesh.visible = show;
        if (show) {
          const phi = Math.min(HALF_PI, th / 2);
          this.write(c.building, phi);
          c.building.mesh.matrixWorld.multiplyMatrices(c.m, this.tmp.makeRotationZ(phi - HALF_PI));
        }
      }
    }
    this.write(this.cover, 0);
    this.stage.touch();
  }
}


function tabShape(z: number): P2[] {
  const a = 0.085, x = W - 0.17, e = W + 0.07;
  return [[x, z - a], [W, z - a], [e - 0.02, z - a + 0.012], [e - 0.006, z - a + 0.022], [e, z - a + 0.036], [e, z + a - 0.036], [e - 0.006, z + a - 0.022], [e - 0.02, z + a - 0.012], [W, z + a], [x, z + a]];
}

function tabPrint(c: Ctx2, k: number, under = false) {
  const z = tabZ(k), light = k <= 2;
  c.save();
  // The underside is what shows once the page is turned: upright for the reader, and not mirrored.
  if (under) { c.translate(W + 0.036, z + 0.012); c.scale(-0.027, -0.027); }
  else { c.translate(W + 0.03, z); c.scale(0.03, 0.03); c.rotate(-HALF_PI); c.translate(0, 0.55); c.scale(1, -1); }
  c.fillStyle = light ? STOCKS[k - 1] : k === 6 ? BLANK.ink : SPREADS[k - 1].ink;
  for (const p of PICTO[k - 1]) { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); }
  c.restore();
}
type Ctx2 = CanvasRenderingContext2D;

/** Endpaper: the five of them in a half-drop repeat, like a bad wallpaper. */
function endpaper(c: Ctx2) {
  let n = 0;
  for (let i = 0; i < 7; i++) for (let j = 0; j < 12; j++) {
    const x = -W + 0.075 + i * 0.145, y = -H / 2 + 0.09 + j * 0.13 + (i % 2) * 0.065, p = PICTO[(i * 2 + j) % 5]; n++;
    c.save(); c.translate(x, y); c.scale(0.045, -0.045); c.fillStyle = n % 3 ? '#d9686a' : COVER.liner;
    for (const q of p) { c.beginPath(); q.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill(); } c.restore();
  }
}
function coverPrint(c: Ctx2) {
  const p = new Press(c, COVER.liner, '#e08a86', 3);
  p.text('Five buildings that are not.', 0.075, 0.325, 0.046, { weight: 500 });
  p.text('Gutterfold', 0.075, 0.655, 0.05, { font: DISPLAY, weight: 400 });
  p.text('paper engineers', 0.945, 0.655, 0.036, { align: 'right' });
  p.line([[0.075, 0.595], [0.945, 0.595]], 0.0022);
  const xs = [0.2, 0.42, 0.575, 0.73, 0.89], sc = [0.115, 0.1, 0.105, 0.085, 0.085];
  xs.forEach((x, i) => { c.save(); c.translate(x, 0.595); c.scale(sc[i], -sc[i]); c.fillStyle = COVER.liner; for (const q of PICTO[i]) { c.beginPath(); q.forEach(([a, b], j) => (j ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill(); } c.restore(); });
}
