import { MAX_STATIONS, NAMES, PANEL_CM, PRESETS } from '../content.ts';
import type { Plan } from '../model/plan.ts';
import { clamp, polyLength, type Pt } from '../model/util.ts';
import { posterSheet } from './poster.ts';
import { Dish, type Station } from './dish.ts';
import { stage } from './stage.ts';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const GAP = 62; // least distance between two oats, in dish units
export const cap = () => (innerWidth < 620 ? 12 : MAX_STATIONS);
let ids = 100;

export const cm = (units: number, d: Dish) => (units * PANEL_CM) / Math.max(...d.planFrame);
export const links = (n: number) => `${n} ${n === 1 ? 'link' : 'links'}`;
const strong = (t: string) => `<b>${t}</b>`;
/** The result, as one sentence or three, with the figures set heavier so they can be found. */
export function spareText(f: Plan['figures']) {
  if (f.spare === 0) return f.links === 1 ? 'There is one link, and it matters.' : 'Every link matters: cut any one and somewhere loses its train.';
  return f.spare === f.links ? `${strong(`Any one of the ${f.links} links`)} can be cut and every station keeps its service.` : `${strong(`${f.spare} of ${links(f.links)}`)} can be cut, one at a time, without losing a station.`;
}
export function sentence(p: Plan, d: Dish) {
  const f = p.figures;
  if (p.net.stations === 0) return 'No stations, no railway.';
  if (p.net.stations === 1) return 'One station. Technically on time.';
  const cost = f.cost < 1.015 ? 'as short as links between stations can be' : `${strong(`${f.cost.toFixed(2)} times`)} the shortest tree between stations`;
  return `${strong(`${cm(f.length, d).toFixed(1)} cm`)} of track, ${cost}. Journeys average ${strong(`${Math.max(1, f.detour).toFixed(2)} times`)} the straight line. ${spareText(f)}`;
}
/** Only our own words and numbers go in here, never a name somebody typed. */
export function say(el: HTMLElement, html: string) { if (el.dataset.said !== html) { el.dataset.said = html; el.innerHTML = html; } }
/** A sign's heading and line of text follow the state of the dish below it. */
export function onLines(d: Dish) { const m = d.metro, n = d.stations.length; return `${n} stations${m ? ` on ${words(m.lineCount)} ${m.lineCount === 1 ? 'line' : 'lines'}` : ''}.`; }

/** Hold anywhere to shine a lamp; letting go records the objection. Works for touch without trapping the scroll. */
export function lampHold(d: Dish, active: () => boolean, done: () => void) {
  let timer = 0, sent: Pt | null = null, on = false, pid = -1, start: Pt = [0, 0];
  const fire = (p: Pt) => { if (!on || d.busy) return; if (!sent || Math.hypot(p[0] - sent[0], p[1] - sent[1]) > d.lampR * 0.8) { sent = p; done(); d.object(p[0], p[1]); } };
  const begin = (p: Pt) => { on = true; sent = null; d.shine(p[0], p[1], true); window.setTimeout(() => fire(d.live ? [d.live.x, d.live.y] : p), stage.still ? 0 : 420); };
  const end = () => { clearTimeout(timer); if (!on) return; on = false; d.shine(0, 0, false); };
  d.el.addEventListener('pointerdown', (e) => {
    if (!active() || e.button !== 0 || (e.target as Element).closest('form, button:not(.stn)') || d.pub > 0 || d.target > 0 || d.stations.length < 2) return;
    pid = e.pointerId; start = d.point(e); const wait = e.pointerType === 'touch' ? 190 : 0;
    if (wait) timer = window.setTimeout(() => begin(start), wait); else { begin(start); d.el.setPointerCapture(pid); }
  });
  d.el.addEventListener('pointermove', (e) => { if (!on || e.pointerId !== pid) return; const p = d.point(e); d.shine(p[0], p[1], true); clearTimeout(timer); timer = window.setTimeout(() => fire(p), 380); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) d.el.addEventListener(t, end);
  d.el.addEventListener('touchmove', (e) => { if (on) e.preventDefault(); }, { passive: false });
  d.el.addEventListener('contextmenu', (e) => { if (active()) e.preventDefault(); });
  /** The same thing without holding anything: a lamp for two and a half seconds on the middle of one link. */
  return (edge: number) => { const p = d.plan?.net.edges[edge]?.path; if (!p || on) return; const m = p[p.length >> 1]; begin(m); window.setTimeout(end, stage.still ? 900 : 2600); };
}

/** The list of links and its button: the lamp for people who would rather not hold anything. */
export function lampDesk(d: Dish, pick: HTMLSelectElement, button: HTMLButtonElement, shine: (edge: number) => void) {
  button.onclick = () => { if (pick.options.length) shine(Number(pick.value)); };
  return () => {
    const seen = new Set<string>(), was = pick.selectedOptions[0]?.textContent, list = d.plan ? d.plan.net.edges.map((_, i) => ({ i, t: linkName(d, i, seen) })).filter((x) => x.t) : [];
    pick.replaceChildren(...list.map(({ i, t }) => { const o = document.createElement('option'); o.value = String(i); o.textContent = t; o.selected = t === was; return o; })); button.disabled = !list.length;
  };
}

const HELP = {
  place: 'Press the dish to put down an oat: each one is a station. Drag an oat to move it, press it to name it. The mould does the rest.',
  remove: 'Press an oat to take the station away.',
  lamp: 'Press and hold on a line to shine the lamp. Slime mould avoids light.',
};

export class Planner {
  dish = new Dish($('#plan-dish'), { id: 'plan', labels: true, interactive: true, fixed: true, oat: 26, bold: 1, fanCount: 3, poster: posterSheet });
  tool: 'place' | 'remove' | 'lamp' = 'place';
  /** Called whenever stations or lamps change, so the Objections dish can keep up. */
  onsame: (() => void) | null = null;
  onchange: (() => void) | null = null; onnames: (() => void) | null = null;
  /** Whether anybody has planned anything here yet. */
  touched = false;
  private chosen: number | null = null; private helpText: string = HELP.place; private links: () => void;

  constructor() {
    const d = this.dish, el = d.el;
    el.dataset.using = this.tool;
    for (const p of PRESETS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = p.label; b.dataset.preset = p.id; b.setAttribute('aria-pressed', 'false'); b.onclick = () => this.load(p.id); $('#presets').append(b); }
    document.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((b) => (b.onclick = () => this.use(b.dataset.tool as Planner['tool'])));
    $('#add').onclick = () => this.addAnywhere();
    $('#clear').onclick = () => { this.choose(null); d.objections = []; d.setTerrain([]); this.markPreset(''); d.set([], 'still'); this.help(HELP.place); this.note('No stations, no railway.'); this.sync(); this.onchange?.(); this.onsame?.(); };
    $('#publish').onclick = () => { this.choose(null); d.publish(d.target === 0); };
    // Back from the poster, ready to edit.
    $('#edit').onclick = () => { if (d.target > 0) d.publish(false); this.use('place'); };
    $('#unlamp').onclick = () => { d.withdraw(); (document.querySelector('[data-tool=lamp]') as HTMLElement).focus({ preventScroll: true }); };
    const shine = lampHold(d, () => this.tool === 'lamp', () => this.note('Objection noted. The planner is thinking again.'));
    this.links = lampDesk(d, $('#plan-line'), $('#plan-shine'), shine);
    d.onpublish = () => this.sync();
    d.onobject = () => { this.touched = true; this.note(d.objections.length ? 'Objection noted. The planner is thinking again.' : 'The lamps are off. The planner is thinking again.'); this.sync(); };
    d.onplan = (p) => { this.links(); if (d.settled) this.note(sentence(p, d)); this.sync(); this.onchange?.(); this.onsame?.(); };
    d.onsettle = () => { if (d.plan) this.note(sentence(d.plan, d)); };
    d.onmap = () => { this.sync(); this.onnames?.(); };
    this.pointer(); this.keys(); this.renameForm();
    const wanted = new URLSearchParams(location.search).get('preset');
    if (PRESETS.some((p) => p.id === wanted)) this.load(wanted!); else this.load('bay', false);
  }

  private note(t: string) { say($('#figures'), t); }
  private markPreset(id: string) { document.querySelectorAll<HTMLElement>('[data-preset]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === id))); }
  private help(t: string) { this.helpText = t; if (this.dish.target === 0) $('#plan-help').textContent = t; }
  private sync() {
    const d = this.dish, n = d.stations.length, wait = d.target > 0 && !d.printed, pub = d.printed;
    $('#plan-empty').hidden = n > 0; $<HTMLButtonElement>('#publish').disabled = n < 2; $<HTMLButtonElement>('#add').disabled = n >= cap(); $<HTMLButtonElement>('#clear').disabled = n === 0;
    $('#publish').textContent = pub ? 'Back to the dish' : wait ? 'Do not publish yet' : 'Publish the map';
    d.el.classList.toggle('published', pub); $('#plan').classList.toggle('is-published', pub);
    $('#plan').classList.toggle('is-lamp', this.tool === 'lamp'); $('#unlamp').classList.toggle('none', d.objections.length === 0);
    $('#plan-title').textContent = pub ? 'Published' : 'Plan a line';
    $('#plan-help').textContent = pub ? `${onLines(d)} The same map goes on the poster. If you would run it differently, go back to the dish.` : wait ? 'The map will be published as soon as the mould has settled.' : this.helpText;
    d.stations.forEach((s, i) => { const e = d.element(s.id); if (!e) return; (e as HTMLButtonElement).disabled = pub; e.setAttribute('aria-label', `${s.name}, station ${i + 1} of ${n}. ${this.tool === 'remove' ? 'Press to remove.' : 'Arrow keys move it, Enter renames it, Delete removes it.'}`); });
  }

  /** Presets bring their own light. The network the page opens with has none. */
  load(id: string, light = true) {
    if (light) this.touched = true;
    const p = PRESETS.find((q) => q.id === id)!, d = this.dish, tall = d.W / d.H < 0.95; this.choose(null); d.objections = [];
    this.markPreset(light ? id : ''); d.terrainF = !light ? [] : (tall && p.lightTall) || p.light; if (!light) d.setTerrain([]);
    const st = p.stations.slice(0, cap()).map((s, i): Station => ({ id: i + 1, name: s.name, x: tall ? 0.06 + s.p[0] * 0.88 : 0.04 + s.p[0] * 0.92, y: 0.05 + s.p[1] * 0.9 }));
    this.note('The planner is looking for the oats.');
    d.set(st, 'grow'); this.help(light ? `${p.note.replace('{n}', String(st.length))} ${st.length < cap() ? 'Press the dish to add an oat of your own.' : 'The dish is full: drag an oat, or remove one.'}` : HELP.place); this.sync();
  }

  /** Lamps were changed in the other dish. */
  refresh() { this.sync(); }

  use(t: Planner['tool']) { this.tool = t; this.choose(null); this.dish.el.dataset.using = t; document.querySelectorAll<HTMLElement>('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === t))); this.help(HELP[t]); this.sync(); }

  /** Nearest allowed spot: inside the dish, clear of every other oat. */
  private fit(p: Pt, self = -1): Pt {
    const d = this.dish, m = Math.max(34, 20 / d.s), q: Pt = [clamp(p[0], m, d.w - m), clamp(p[1], m, d.h - m)];
    for (let k = 0; k < 40; k++) {
      let hit = false;
      for (const s of d.stations) { if (s.id === self) continue; const [x, y] = d.at(s), dx = q[0] - x, dy = q[1] - y, l = Math.hypot(dx, dy); if (l < GAP) { hit = true; const a = l < 0.01 ? k : Math.atan2(dy, dx) + k * 0.13; q[0] = clamp(x + Math.cos(a) * (GAP + 0.5), m, d.w - m); q[1] = clamp(y + Math.sin(a) * (GAP + 0.5), m, d.h - m); } }
      if (!hit) break;
    }
    return q;
  }
  add(p: Pt) {
    const d = this.dish; if (d.stations.length >= cap()) { this.note(`The dish holds ${cap()} stations. Remove one to make room.`); return null; }
    const q = this.fit(p), used = new Set(d.stations.map((s) => s.name)), s: Station = { id: ++ids, name: NAMES.find((n) => !used.has(n)) ?? `Halt ${ids}`, x: q[0] / d.w, y: q[1] / d.h };
    this.markPreset(''); this.edit([...d.stations, s], q); return s;
  }
  private edit(list: Station[], from: Pt | null) {
    const d = this.dish, first = d.stations.length === 0 && list.length === 1; d.dragging = false; this.touched = true;
    d.stations = list;
    if (first) d.set(list, 'grow'); else d.set(list, 'edit', from);
    if (list.length) this.note(first ? 'The planner is looking for company.' : 'The planner is thinking again.'); else this.note('No stations, no railway.');
    this.sync(); if (!list.length) { this.onchange?.(); this.onsame?.(); }
  }
  addAnywhere() {
    const d = this.dish; let best: Pt = [d.w / 2, d.h / 2], bd = -1;
    for (let y = 0.12; y < 0.92; y += 0.05) for (let x = 0.08; x < 0.95; x += 0.05) {
      const p: Pt = [x * d.w, y * d.h]; let m = Math.min(p[0], p[1], d.w - p[0], d.h - p[1]) * 1.6; for (const s of d.stations) { const a = d.at(s); m = Math.min(m, Math.hypot(a[0] - p[0], a[1] - p[1])); }
      for (const l of d.terrain) if (Math.hypot(l.x - p[0], l.y - p[1]) < l.r * 1.1) m *= 0.2;
      if (m > bd) { bd = m; best = p; }
    }
    const s = this.add(best); if (s) d.element(s.id)?.focus({ preventScroll: true });
  }
  remove(id: number) {
    const d = this.dish, i = d.stations.findIndex((s) => s.id === id); if (i < 0) return; const gone = d.stations[i];
    this.choose(null); this.markPreset(''); const rest = d.stations.filter((s) => s.id !== id);
    this.edit(rest, d.at(gone)); if (rest.length) this.note(`${gone.name.replace(/[&<>]/g, '')} is closed. The planner is thinking again.`);
    if (document.activeElement === document.body || !document.activeElement) (rest.length ? d.element(rest[Math.min(i, rest.length - 1)].id) : $('#add'))?.focus({ preventScroll: true });
  }

  private pointer() {
    const d = this.dish, el = d.el; let down: { p: Pt; x: number; y: number; id: number | null; moved: boolean; up: boolean; touch: boolean; pid: number } | null = null, timer = 0;
    // By touch an oat has to be held for a moment before it lifts, so a swipe that begins on one still scrolls the page.
    const lift = () => { if (!down || down.id === null) return; down.up = true; d.element(down.id)?.classList.add('lifted'); };
    const let_go = () => { clearTimeout(timer); if (down?.id != null) d.element(down.id)?.classList.remove('lifted'); };
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.tool === 'lamp' || d.target > 0 || (e.target as Element).closest('form, .lamp-mark')) { down = null; return; }
      const b = (e.target as Element).closest<HTMLElement>('.stn'), touch = e.pointerType === 'touch';
      down = { p: d.point(e), x: e.clientX, y: e.clientY, id: b ? Number(b.dataset.id) : null, moved: false, up: !touch, touch, pid: e.pointerId };
      if (b && !touch) b.setPointerCapture(e.pointerId); if (b && touch && this.tool === 'place') timer = window.setTimeout(lift, 180);
    });
    el.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== down.pid) return;
      if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) { if (down.touch && !down.up) { let_go(); down = null; return; } down.moved = true; if (down.id !== null) this.choose(null); }
      if (down.moved && down.id !== null && this.tool === 'place') { const s = d.stations.find((q) => q.id === down!.id); if (!s) return; const q = this.fit(d.point(e), s.id); s.x = q[0] / d.w; s.y = q[1] / d.h; d.move(); }
    });
    el.addEventListener('touchmove', (e) => { if (down?.up && down.id !== null) e.preventDefault(); }, { passive: false });
    el.addEventListener('contextmenu', (e) => { if (down?.touch) e.preventDefault(); });
    el.addEventListener('pointerup', (e) => {
      const k = down; let_go(); down = null; if (!k) return;
      if (k.id !== null) {
        if (k.moved) { if (this.tool === 'place') { this.markPreset(''); this.edit(d.stations.slice(), d.point(e)); } }
        else if (this.tool === 'remove') this.remove(k.id); else this.choose(this.chosen === k.id ? null : k.id);
      } else if (!k.moved && this.tool === 'place') { this.choose(null); this.add(k.p); }
    });
    el.addEventListener('pointercancel', () => { let_go(); if (down?.moved && down.id !== null) this.edit(d.stations.slice(), null); down = null; });
  }

  private keys() {
    const d = this.dish; let timer = 0;
    d.el.addEventListener('keydown', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('.stn'); if (!b || d.target > 0) return; const s = d.stations.find((q) => q.id === Number(b.dataset.id)); if (!s) return;
      const step = e.shiftKey ? 60 : 18, v = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Pt>)[e.key];
      if (v) { e.preventDefault(); const a = d.at(s), q = this.fit([a[0] + v[0] * step, a[1] + v[1] * step], s.id); s.x = q[0] / d.w; s.y = q[1] / d.h; d.move(); clearTimeout(timer); timer = window.setTimeout(() => { this.markPreset(''); this.edit(d.stations.slice(), q); }, 420); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.remove(s.id); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (this.tool === 'remove') this.remove(s.id); else this.choose(s.id, true); }
    });
    d.el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.chosen !== null) { const id = this.chosen; this.choose(null); d.element(id)?.focus({ preventScroll: true }); } });
  }

  private renameForm() {
    const d = this.dish, form = $<HTMLFormElement>('#rename'), field = $<HTMLInputElement>('#rename-field');
    form.onsubmit = (e) => { e.preventDefault(); const s = d.stations.find((q) => q.id === this.chosen), v = field.value.trim(); if (s && v && v !== s.name) { s.name = v; this.touched = true; d.set(d.stations.slice(), 'still'); } const id = this.chosen; this.choose(null); if (id !== null) d.element(id)?.focus({ preventScroll: true }); };
    $('#rename-remove').onclick = () => { if (this.chosen !== null) this.remove(this.chosen); };
  }
  private choose(id: number | null, focus = false) {
    const d = this.dish, form = $('#rename'); if (this.chosen !== null) d.element(this.chosen)?.classList.remove('chosen');
    this.chosen = id; form.hidden = id === null; if (id === null) return;
    const s = d.stations.find((q) => q.id === id)!, field = $<HTMLInputElement>('#rename-field'); d.element(id)?.classList.add('chosen'); field.value = s.name;
    const w = form.offsetWidth, h = form.offsetHeight, x = s.x * d.W, y = s.y * d.H;
    // On a phone it goes to the far end of the dish, where it covers neither the station nor its neighbours.
    if (d.W < 620) { form.style.left = '0px'; form.style.top = (y > d.H / 2 ? 0 : d.H - h) + 'px'; }
    else { form.style.left = clamp(x - w / 2, 12, d.W - w - 12) + 'px'; form.style.top = (y + 44 + h > d.H - 8 ? Math.max(8, y - h - 40) : y + 40) + 'px'; }
    if (focus || matchMedia('(pointer: fine)').matches) { field.focus({ preventScroll: true }); field.select(); }
  }
}

const words = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][n] ?? String(n);
/** A link by the two stations it lies between, looking past junctions without a name. Empty if another link already goes by that name. */
export function linkName(d: Dish, i: number, seen = new Set<string>()) {
  const net = d.plan!.net, e = net.edges[i];
  const near = (from: number) => {
    const out: number[] = [], done = new Set<number>(), q: [number, number][] = [[from, 0]];
    while (q.length) { q.sort((a, b) => a[1] - b[1]); const [n, l] = q.shift()!; if (done.has(n)) continue; done.add(n); if (n < net.stations) { out.push(n); continue; } net.edges.forEach((o, j) => { if (j === i) return; const t = o.a === n ? o.b : o.b === n ? o.a : -1; if (t >= 0) q.push([t, l + (o.len ?? polyLength(o.path))]); }); }
    return out;
  };
  for (const a of near(e.a)) for (const b of near(e.b)) { if (a === b) continue; const [x, y] = a < b ? [a, b] : [b, a], t = `${d.stations[x].name} to ${d.stations[y].name}`; if (!seen.has(t)) { seen.add(t); return t; } }
  return '';
}
