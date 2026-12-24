import '@fontsource-variable/atkinson-hyperlegible-next';
import './style.css';
import { HERO } from './content.ts';
import heroNets from './hero-net.json';
import { fan, HALO, TRACE, TUBE } from './model/explore.ts';
import { distances } from './model/network.ts';
import { clamp, noise2, type Pt } from './model/util.ts';
import { Dish, type Station } from './ui/dish.ts';
import { cm, lampDesk, lampHold, links, onLines, Planner, say, spareText } from './ui/planner.ts';
import { posterSheet, setupPoster } from './ui/poster.ts';
import { stage } from './ui/stage.ts';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const station = (list: [string, number, number][]): Station[] => list.map(([name, x, y], i) => ({ id: i + 1, name, x, y }));

await Promise.race([document.fonts.load("700 40px 'Atkinson Hyperlegible Next Variable'"), new Promise((r) => setTimeout(r, 2500))]);

// 1. The dish -------------------------------------------------------------------------------------------------
const heroSign = $('.hero-sign'), heroFoot = $('.hero-foot');
const hero = new Dish($('#dish'), {
  id: 'hero', labels: true, bold: innerWidth < 860 ? 1.15 : 1.35, oat: innerWidth < 860 ? 27 : 31, shoots: 1, sign: () => heroSign.offsetHeight, known: knownHero,
  avoid: () => [[0, heroFoot.offsetTop - 22, heroFoot.offsetWidth + 26, hero.H]],
  fans: (w, h) => heroFans().map(([k, a, reach, spread]) => { const s = hero.stations[k]; return { x: s.x * w, y: s.y * h, ang: a, reach, spread, step: 8 }; }),
});
// Laid out by hand for a wide and a tall frame. y runs from the lower edge of the sign to the foot of the screen.
function heroFans(): [number, number, number, number][] { return hero.W / hero.H > 0.95 ? [[6, -1.66, 292, 0.72], [1, -2.9, 210, 0.95], [3, 1.5, 210, 0.9], [7, 2.3, 170, 0.8]] : [[2, -0.95, 185, 0.75], [1, 2.9, 170, 0.9], [6, -0.5, 190, 0.9], [3, 2.6, 190, 0.8]]; }
function heroSpan(d: Dish) { const land = d.W / d.H > 0.95; return { land, top: heroSign.offsetHeight / d.H, bottom: land ? 1 : 1 - heroFoot.offsetHeight / d.H }; }
/** The hero's network was planned beforehand (scripts/hero-net.ts) and is stretched to this frame. */
function knownHero(d: Dish) {
  const { land, top, bottom } = heroSpan(d), n = land ? heroNets.wide : heroNets.tall, at = (x: number, y: number): Pt => [(x / 1e4) * d.w, (top + ((bottom - top) * y) / 1e4) * d.h];
  return { nodes: n.nodes.map((p) => at(p[0], p[1])), stations: d.stations.length, I0: 2, tries: 1, edges: n.edges.map((e) => ({ a: e.a, b: e.b, flow: e.flow, path: Array.from({ length: e.path.length / 2 }, (_, i) => at(e.path[2 * i], e.path[2 * i + 1])) })) };
}
/** Oats that visitors put on the opening dish, as places between the sign and the foot. */
const pressed: Pt[] = [];
function layHero() {
  const small = hero.W < 860; hero.o.bold = small ? 1.15 : 1.35; hero.o.oat = small ? 27 : 31;
  const { land, top, bottom } = heroSpan(hero);
  hero.set(station((land ? HERO.wide : HERO.tall).stations.map(([n, x, y]) => [n, x, top + (bottom - top) * y])), 'still');
  for (const [x, y] of pressed) hero.graft([x * hero.w, (top + (bottom - top) * y) * hero.h], true);
}
hero.onresize = () => { if (hero.stations.length) layHero(); };
layHero();
hero.visible = true; hero.draw(); hero.keepUnder();
// Let that reach the screen, then bring up WebGL and the rest of the page.
await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
const lit = stage.start();

// 2. Service --------------------------------------------------------------------------------------------------
const service = new Dish($('#service'), { id: 'service', maxDpr: 1.5 });
function layService() {
  const rows = [...document.querySelectorAll<HTMLElement>('.status li')], box = service.el.getBoundingClientRect(), out: number[] = [], nx = noise2(9), d = service;
  const phone = d.W < 860;
  const strand = (y0: number, width: number, k: number, amp: number, bow: (u: number) => number) => {
    const N = Math.round(d.w / 9), P = (i: number): Pt => { const x = -30 + ((d.w + 60) * i) / N; return [x, y0 + (nx(x / 170, k * 9.1) - 0.5) * amp + bow(i / N)]; };
    for (let i = 0; i < N; i++) { const a = P(i), b = P(i + 1), r = (j: number) => width * (0.8 + 0.4 * nx(j / 9, k * 3.3)); out.push(...a, ...b, ...a, ...b, r(i), r(i + 1), a[0], b[0], -99, -99, 1e6, 1e6, TUBE, 0, 0, 0); }
    return (u: number) => P(Math.round(N * u));
  };
  const shoot = (p: Pt, ang: number, reach: number, spread: number, seed: number, step = 6) => fan({ x: p[0], y: p[1], ang, reach: reach * (phone ? 0.42 : 1), spread }, seed, [], out, HALO, step, -99);
  rows.forEach((r, i) => {
    const b = r.getBoundingClientRect(), k = phone ? 0.6 : 1, words = Math.max(...[...r.children].map((e) => e.getBoundingClientRect().bottom)), room = [18, 31, 31, 16][i] * k * d.s + 12;
    // The tube runs below the words, however the window makes them wrap.
    const y = Math.max(b.bottom - box.top - Math.min(b.height * 0.27, 50), words - box.top + room) / d.s;
    // Each line behaves the way its notice says.
    if (i === 0) { const p = strand(y, 10.5 * k, 1, 14 * k, () => 0); shoot(p(0.72), -1.1, 60, 0.5, 11); shoot(p(0.93), 1.2, 54, 0.3, 12, 8); }
    else if (i === 1) {
      // Moved overnight: it steps down half way along, and the old course is still printed on the gel.
      const at = phone ? 0.5 : 0.62, drop = 30 * k, step = (u: number) => { const t = clamp((u - at) / 0.035, 0, 1); return -drop / 2 + drop * t * t * (3 - 2 * t); }, first = out.length;
      strand(y, 8 * k, 2, 14 * k, () => -drop / 2); const print = out.splice(first); const p = strand(y, 8 * k, 2, 14 * k, step);
      for (let q = 0; q < print.length; q += 20) if (print[q] > d.w * (at + 0.03)) { print[q + 16] = TRACE; print[q + 8] = print[q + 9] = 7 * k; out.push(...print.slice(q, q + 20)); }
      shoot(p(at + 0.05), 1.0, 46, 0.7, 21); shoot(p(0.88), -1.3, 78, 0.16, 22, 8.5);
    } else if (i === 2) {
      const g = (q: number) => (u: number) => q * 17 * k * Math.max(0, Math.sin(clamp((u - (phone ? 0.12 : 0.42)) / (phone ? 0.7 : 0.45), 0, 1) * Math.PI)) ** 0.8;
      const p = strand(y, 4.8 * k, 3, 12 * k, g(-1)), q = strand(y, 4.8 * k, 3, 12 * k, g(1)); shoot(p(0.6), -0.7, 50, 0.6, 31); shoot(q(0.7), 0.9, 44, 0.5, 32); shoot(p(0.76), -2.0, 40, 0.25, 33, 8);
    } else { strand(y, 6.5 * k, 4, 12 * k, () => 0); d.dryBand[0] = y - (b.height * 0.2) / d.s; d.dryBand[1] = y + b.height / d.s; }
  });
  service.setBody(Float32Array.from(out));
}
service.onresize = layService; layService();

// 3. Plan -----------------------------------------------------------------------------------------------------
const planner = new Planner();
planner.dish.armed = false;
new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { planner.dish.armed = true; stage.wake(); o.disconnect(); } }, { threshold: 0.35 }).observe(planner.dish.el);

// 4. Method: three dishes showing the model itself ---------------------------------------------------------------
void lit.then(() => {
  const spots = station([['a', 0.5, 0.52], ['b', 0.2, 0.36], ['c', 0.76, 0.26], ['d', 0.84, 0.62], ['e', 0.52, 0.85], ['f', 0.2, 0.7], ['g', 0.46, 0.17]]), flat = stage.still || stage.flat;
  const make = (sel: string, id: string) => new Dish($(sel), { id, disc: true, bold: 1.7, oat: 40, fans: () => [], shoots: 0, secs: 4.6, seed: 5 });
  const smooth = (x: number) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  // One: a sheet, out looking. It grows once and stays out, its edge feeling a little further and back.
  const a = make('#petri-search', 'search'); a.onlyFlood = true; a.manual = true; let ta = 0;
  a.set(spots, 'grow'); a.tick = (dt) => { ta += dt; a.t = ta < 2.6 ? 0.4 + ta * 0.9 : 2.74 + 0.05 * Math.sin((ta - 2.6) * 0.9); };
  // Two and three share one answer from the planner: the mesh with its winners, and what is left with the prints of the rest.
  const b = make('#petri-thicken', 'thicken'), c = make('#petri-prune', 'prune'); let tb = 0;
  b.manual = true; b.show(spots); c.show(spots);
  stage.ask({ dish: 'thicken', kind: 'teach', ask: { stations: spots.map((s) => b.at(s)), w: b.w, h: b.h, seed: 5, lamps: [], secs: 0, bold: 1.7, fans: [], shoots: 0 } }, (r) => {
    if (r.kind !== 'teach') return; b.setSwap(r.mesh, r.meshFlat); b.swap = flat ? 0.9999 : 0; c.setBody(r.thin);
  });
  // It begins when somebody is looking, takes its time, and begins again for whoever comes back.
  new IntersectionObserver((e) => { if (e[e.length - 1].isIntersecting) tb = 0; }, { threshold: 0.6 }).observe(b.el);
  b.tick = (dt) => { if (flat) return; tb += dt; b.swap = 0.9999 * smooth((tb - 0.7) / 6.5); };
});

// 5. Timetable ------------------------------------------------------------------------------------------------
const speed = $<HTMLInputElement>('#speed');
function timetable() {
  const d = planner.dish, p = d.plan, body = $('#tt tbody'), v = Number(speed.value);
  $('#speed-out').textContent = `${v.toFixed(1)} cm an hour`;
  // Until the plan is in, the rows are already there, so nothing further down moves when the times arrive.
  if (!p && d.stations.length > 1) { body.replaceChildren(...d.stations.slice(1).map((s) => { const tr = document.createElement('tr'); tr.innerHTML = '<th scope="row"></th><td>0.0 cm</td><td>to follow</td><td></td>'; tr.firstElementChild!.textContent = s.name; tr.cells[1].textContent = ''; return tr; })); return; }
  if (!p || d.stations.length < 2) { body.innerHTML = '<tr><th scope="row">No services</th><td colspan="3">Put down at least two oats.</td></tr>'; $('#tt-intro').textContent = 'There is nowhere to go yet.'; return; }
  $('#tt-intro').textContent = `Trains travel at the speed the line grows. All services leave ${d.stations[0].name} at 06:00.`;
  const dist = distances(p.net, 0);
  body.replaceChildren(...d.stations.map((s, i) => ({ s, c: Math.max(0.1, Math.round(cm(dist[i], d) * 10) / 10) })).slice(1).sort((a, b) => a.c - b.c).map(({ s, c }) => {
    // Times follow from the distance as printed, so that anyone can check them.
    const min = Math.round((c / v) * 60), h = Math.floor(min / 60), at = 360 + min, day = Math.floor(at / 1440), tr = document.createElement('tr');
    const cell = (tag: string, t: string) => { const e = document.createElement(tag); e.textContent = t; if (tag === 'th') e.setAttribute('scope', 'row'); tr.append(e); };
    cell('th', s.name); cell('td', `${c.toFixed(1)} cm`); cell('td', h ? `${h} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`);
    cell('td', `${String(Math.floor((at % 1440) / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}${day === 0 ? '' : day === 1 ? ' next day' : ` in ${day} days`}`);
    return tr;
  }));
}
speed.oninput = timetable;

// 6. Objections: the same railway as in Plan, with a lamp ---------------------------------------------------------
const court = new Dish($('#lamp-dish'), { id: 'lamp', labels: true, fixed: true, maps: true, poster: posterSheet, bold: 1, oat: 26, fanCount: 3 });
/** Dishes further down show the railway from Plan. */
const state = (q: Dish) => JSON.stringify([q.stations.map((s) => [s.id, s.name, s.x, s.y]), q.objections.map((o) => o.id), q.terrainF, q.planFrame]);
{
  const d = court, p = planner.dish, verdict = $('#verdict'), all = $<HTMLButtonElement>('#object-clear'), out = $<HTMLButtonElement>('#object-publish');
  const before = new Map<string, number>(), key = () => JSON.stringify([d.stations.map((s) => [s.x, s.y]), d.terrainF, d.planFrame]), tenth = (v: number) => Math.round(v * 10) / 10;
  let mine = false, text = '';
  const sign = () => {
    const pub = d.printed, own = planner.touched; $('#objections').classList.toggle('is-published', pub); d.el.classList.toggle('published', pub);
    $('#objections-title').textContent = pub ? 'Published again' : 'Objections';
    $('#objections-text').textContent = pub ? `${onLines(d)} The poster and the timetable already follow it.` : `${own ? 'This is the network you planned.' : 'You have planned nothing yet, so this one is ours.'} If you do not want a line, hold a lamp over it. Slime mould avoids light, and will think again.`;
    out.textContent = pub ? 'Back to the dish' : d.target > 0 ? 'Do not publish yet' : 'Publish the new map'; out.disabled = !d.objections.length || d.stations.length < 2; all.disabled = !d.objections.length;
  };
  const shine = lampHold(d, () => true, () => say(verdict, 'Objection received. The planner is withdrawing.')), list = lampDesk(d, $('#object-line'), $('#object-shine'), shine);
  d.onplan = (q) => {
    // Differences are taken between the lengths as printed.
    const L = tenth(cm(q.figures.length, d)), n = d.objections.length, f = q.figures; list(); if (!n) before.set(key(), L);
    const first = before.get(key()), g = first === undefined ? 0 : tenth(L - first);
    if (d.stations.length < 2) text = 'There is no line to object to yet.';
    else if (!n) text = `The plan as it stands: <b>${L.toFixed(1)} cm</b> of track, ${links(f.links)}. No objections received.`;
    else text = `${['', 'One objection', 'Two objections', 'Three objections', 'Four objections', 'Five objections'][n]} upheld. The plan is now <b>${L.toFixed(1)} cm</b>${first === undefined ? '' : `, ${g === 0 ? 'the same length as before' : `<b>${Math.abs(g).toFixed(1)} cm ${g > 0 ? 'longer' : 'shorter'}</b> than the original`}`}. ${spareText(f)}`;
    if (d.settled) say(verdict, text); sign();
  };
  d.onsettle = () => say(verdict, text); d.onpublish = sign; d.onmap = sign;
  all.onclick = () => d.withdraw(); out.onclick = () => d.publish(d.target === 0);
  // Whatever is decided in one dish holds in the other.
  d.onobject = () => { planner.touched = true; mine = true; p.objections = d.objections.slice(); p.mirrorLamps(); planner.refresh(); mine = false; sign(); };
  const follow = () => { sign(); if (mine || state(d) === state(p)) return; if (d.stations.length < 2 && p.stations.length < 2 && d.stations.length === p.stations.length) return; d.mirror(p); sign(); if (p.stations.length < 2) { list(); say(verdict, 'There is no line to object to yet. Put down two oats first.'); } };
  planner.onsame = follow; d.el.dataset.using = 'lamp'; follow();
}

// 7. Map ------------------------------------------------------------------------------------------------------
const poster = setupPoster(planner.dish, () => !!court.live?.held);
planner.onchange = () => { timetable(); poster(); };
planner.onnames = poster;

// 8. Dormancy -------------------------------------------------------------------------------------------------
{
  // The visitor's own railway, laid out below the sign, with its names. If the dish in Plan has been cleared, the last one stays.
  const sec = $('#dormancy'), signEl = $('.dorm-sign'), p = planner.dish, small = innerWidth < 860;
  const d = new Dish($('#dry-dish'), { id: 'dry', labels: true, fixed: true, dark: true, bold: small ? 1.1 : 1.45, oat: small ? 27 : 31, fanCount: 5, maxDpr: 1.5,
    // Below the sign or beside it, whichever leaves the railway more room.
    region: () => {
      const W = $('#dry-dish').clientWidth, H = $('#dry-dish').clientHeight, right = signEl.offsetWidth, low = signEl.offsetTop + signEl.offsetHeight, m = W * 0.035, foot = Math.min(44, H * 0.04), f = planner.dish.planFrame, room = (w: number, h: number) => Math.min(w, (h * f[0]) / f[1]);
      const below: [number, number, number, number] = [m, low + 14, W - m * 2, H - low - 14 - foot], beside: [number, number, number, number] = [right + 10, signEl.offsetTop + 20, W - right - 10 - m, H - signEl.offsetTop - 20 - foot];
      return beside[2] > 0 && room(beside[2], beside[3]) > room(below[2], below[3]) ? beside : below;
    },
    avoid: () => [[0, 0, signEl.offsetWidth + 16, signEl.offsetTop + signEl.offsetHeight + 10]] });
  const follow = () => {
    if (p.stations.length > 1 && state(d) !== state(p)) d.mirror(p);
    $('#dorm-text').textContent = `${planner.touched && p.stations.length > 1 ? 'Without water your railway turns' : 'Without water the mould turns'} into a hard crust. It can stay like that for months, or years, and carry on where it left off.`;
  };
  const court1 = planner.onsame; planner.onsame = () => { court1?.(); follow(); }; const court2 = court.onobject; court.onobject = () => { court2?.(); follow(); }; follow();
  let r = 0, idle = 9, x = 500, y = 500;
  const drop = (p: Pt) => { if (r < 5) { x = p[0]; y = p[1]; } idle = 0; if (stage.still) { r = 3000; update(0); } d.dirty = true; stage.wake(); };
  d.el.addEventListener('pointerdown', (e) => { if (!(e.target as Element).closest('.dorm-sign')) drop(d.point(e)); });
  d.el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !(e.target as Element).closest('.dorm-sign')) drop(d.point(e)); });
  let told = 0; const wetButton = $<HTMLButtonElement>('#wet');
  wetButton.onclick = () => {
    if (d.dry < 0.12 || r > 300) { wetButton.textContent = 'It is damp enough'; clearTimeout(told); told = window.setTimeout(() => { wetButton.textContent = 'Add a drop of water'; }, 2200); if (d.dry < 0.12) return; }
    drop(d.stations.length ? d.at(d.stations[0]) : [d.w * 0.56, d.h * 0.52]);
  };
  const update = (dt: number) => {
    const b = sec.getBoundingClientRect(), span = b.height - innerHeight, k = clamp(-b.top / (span * 0.72), 0, 1);
    d.dry = k * k * (3 - 2 * k); idle += dt;
    if (!stage.still) r = idle < 4.5 ? r + dt * (140 + r * 1.1) : Math.max(0, r - dt * (60 + r * 0.55));
    r = Math.min(r, 2400); d.wet[0] = x; d.wet[1] = y; d.wet[2] = r;
  };
  d.tick = update;
  if (stage.still) addEventListener('scroll', () => { if (d.visible) { r = 0; d.dirty = true; stage.wake(); } }, { passive: true });
}

// The line at the top -----------------------------------------------------------------------------------------
{
  const secs = [...document.querySelectorAll<HTMLElement>('[data-stop]')], line = $('#line'); line.style.setProperty('--n', String(secs.length));
  const lis = secs.map((s) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + s.id; a.textContent = a.dataset.name = s.dataset.stop!; li.append(a); line.append(li); return li; });
  let tops: number[] = []; const measureTops = () => { tops = secs.map((s) => s.offsetTop); tops.push(document.documentElement.scrollHeight - innerHeight); };
  const paint = () => {
    const y = scrollY + innerHeight * 0.35; let i = 0; while (i < secs.length - 1 && y >= tops[i + 1]) i++;
    const last = i === secs.length - 1, f = last ? 0 : clamp((y - tops[i]) / (tops[i + 1] - tops[i]), 0, 1); line.style.setProperty('--p', String((i + f) / (secs.length - 1)));
    lis.forEach((l, k) => { l.classList.toggle('past', k <= i); l.classList.toggle('here', k === i); const a = l.firstElementChild!; if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  };
  new ResizeObserver(() => { measureTops(); paint(); }).observe(document.body); addEventListener('scroll', paint, { passive: true }); measureTops(); paint();
}

timetable(); poster();
// A link straight to a section has to land there even though the page is still filling in above it.
{
  let user = false; for (const t of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) addEventListener(t, () => { user = true; }, { once: true, passive: true });
  const land = () => { const t = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null; if (t && !user && Math.abs(t.getBoundingClientRect().top) > 2) t.scrollIntoView({ behavior: 'instant' }); };
  land(); void document.fonts.ready.then(land); const ro = new ResizeObserver(land); ro.observe(document.querySelector('main')!); setTimeout(() => ro.disconnect(), 6000);
}
// Pressing the opening dish does what pressing any dish here does.
{
  let n = 0; const text = $('#hero-text');
  hero.el.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a, .hero-sign, .hero-foot')) return; const p = hero.point(e);
    if (p[1] * hero.s < heroSign.offsetHeight + 24 || n >= 6 || !hero.graft(p)) return;
    const { top, bottom } = heroSpan(hero); pressed.push([p[0] / hero.w, (p[1] / hero.h - top) / (bottom - top)]);
    n++; text.textContent = n === 1 ? 'You put down an oat, and the mould has gone to find it. Give it a whole dish and it will plan you a railway.' : n < 6 ? 'It will go to every one of them. Give it a whole dish and it will plan you a railway.' : 'That is as much as this dish can hold. There is a bigger one below.';
  });
}
Object.assign(window, { __oatway: { stage, planner, hero } });
// Ready means the mould is on screen, lit, with its pixels really drawn (or the flat drawing where there is no WebGL).
void lit.then(() => {
  const check = () => {
    // Opened further down the page, whichever dish is in view counts; with none in view there is nothing to wait for.
    const near = stage.dishes.filter((d) => d.visible); if (!stage.flat && near.length && !(near.some((d) => d.drawnWet) && stage.organism?.finished())) { requestAnimationFrame(check); return; }
    (window as unknown as { __ready: boolean }).__ready = true;
    // The visitor's plan first, then the rest, while nothing else is going on.
    setTimeout(() => { planner.dish.release(); setTimeout(() => stage.dishes.forEach((d) => d.release()), 1500); }, 700);
  };
  requestAnimationFrame(check);
});
