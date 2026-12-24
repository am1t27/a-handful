import './style.css';

// Each verb acts out its own gesture: rain that avoids your hand, a struck word that rings down,
// letters that lean with the pointer's speed, a word that stands while held, a word made of mould.

const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px), (max-aspect-ratio: 1/1)');
const bands = [...document.querySelectorAll<HTMLAnchorElement>('.band')];
const byVerb = Object.fromEntries(bands.map((b) => [b.dataset.verb!, b]));
const pointer = { x: -9999, y: -9999, vx: 0 };

function split(el: HTMLElement) {
  const text = el.textContent!;
  el.setAttribute('aria-label', text);
  el.replaceChildren(...[...text].map((c) => Object.assign(document.createElement('span'), { textContent: c, ariaHidden: 'true' })));
  return [...el.children] as HTMLElement[];
}

function activate(band: HTMLAnchorElement | null) {
  for (const b of bands) {
    const on = b === band;
    if (b.classList.contains('on') === on) continue;
    b.classList.toggle('on', on);
    const v = b.querySelector('video')!;
    if (on && !still.matches) v.play().catch(() => {}); else v.pause();
    if (on && b.dataset.verb === 'strike') strike();
  }
}
for (const b of bands) {
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !narrow.matches) activate(b); });
  b.addEventListener('focus', () => { if (!narrow.matches) activate(b); });
  b.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || still.matches || narrow.matches) return;
    e.preventDefault();
    activate(b);
    b.classList.add('enter');
    setTimeout(() => { location.href = b.href; }, 520);
  });
}
document.querySelector('.bands')!.addEventListener('pointerleave', () => { if (!narrow.matches && !document.activeElement?.matches('.band')) activate(null); });
addEventListener('pageshow', () => bands.forEach((b) => b.classList.remove('enter')));
addEventListener('pointermove', (e) => { pointer.vx += (e.clientX - pointer.x) * (pointer.x < -999 ? 0 : 1); pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });

// Narrow screens: whichever band is nearest the middle is the active one.
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => { if (!narrow.matches) return; for (const e of es) if (e.isIntersecting) activate(e.target as HTMLAnchorElement); }, { rootMargin: '-45% 0px -45% 0px' });
  bands.forEach((b) => io.observe(b));
}

// Strike: free-free bar modes along the word, each with its own decay.
const strikeLetters = split(byVerb.strike.querySelector('.verb')!);
let struckAt = -1e9;
function strike() { struckAt = performance.now(); }
function ring(now: number) {
  const t = (now - struckAt) / 1000;
  const live = t < 3.2;
  if (!live && !strikeLetters[0].style.transform) return;
  strikeLetters.forEach((s, i) => {
    if (!live) { s.style.transform = ''; return; }
    const x = i / (strikeLetters.length - 1);
    const y = 7 * Math.exp(-t * 1.1) * Math.cos(2 * Math.PI * x) * Math.sin(t * 38) + 4 * Math.exp(-t * 2.6) * Math.cos(3 * Math.PI * x) * Math.sin(t * 91);
    s.style.transform = `translateY(${y.toFixed(2)}px)`;
  });
}

// Blow: letters lean and spread with the pointer's horizontal speed, later letters lag behind.
const blowLetters = split(byVerb.blow.querySelector('.verb')!);
const lean = blowLetters.map(() => ({ a: 0, v: 0 }));
let gust = 0;
function blow(dt: number) {
  const on = byVerb.blow.classList.contains('on');
  gust += ((on ? Math.max(-60, Math.min(60, pointer.vx * 1.6)) : 0) - gust) * Math.min(1, dt * 9);
  pointer.vx *= Math.exp(-dt * 10);
  blowLetters.forEach((s, i) => {
    const target = i === 0 ? gust : lean[i - 1].a * 1.12;
    const l = lean[i];
    l.v += ((target - l.a) * 130 - l.v * 11) * dt;
    l.a += l.v * dt;
    if (Math.abs(l.a) < 0.02 && Math.abs(l.v) < 0.02) { if (s.style.transform) s.style.transform = ''; return; }
    s.style.transform = `skewX(${(-l.a).toFixed(2)}deg)`;
    s.style.transformOrigin = '50% 100%';
  });
}

// Canvases keep device resolution and follow their band's size as it opens.
function fit(c: HTMLCanvasElement) {
  const d = Math.min(devicePixelRatio, 2), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d')!;
  g.setTransform(d, 0, 0, d, 0, 0);
  return { g, w, h };
}

// Shelter: rain seen from above. Drops land and ring, except under your hand.
const rainCanvas = byVerb.shelter.querySelector('canvas')!;
type Drop = { x: number; y: number; age: number; r: number };
const drops: Drop[] = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), age: Math.random(), r: 5 + Math.random() * 13 }));
function rain(dt: number) {
  const { g, w, h } = fit(rainCanvas);
  const box = rainCanvas.getBoundingClientRect();
  const px = pointer.x - box.left, py = pointer.y - box.top;
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#eef1ee';
  for (const d of drops) {
    d.age += dt * 1.5;
    if (d.age >= 1) {
      do { d.x = Math.random(); d.y = Math.random(); } while (Math.hypot(d.x * w - px, d.y * innerHeight * 0.5 - py) < 90 && Math.random() < 0.98);
      d.age = 0;
    }
    const x = d.x * w, y = d.y * innerHeight * 0.5;
    if (y > h + 20 || Math.hypot(x - px, y - py) < 92) continue;
    g.globalAlpha = (1 - d.age) * 0.5;
    g.lineWidth = 1.4 * (1 - d.age) + 0.3;
    g.beginPath(); g.arc(x, y, d.r * Math.sqrt(d.age) + 0.5, 0, 6.283); g.stroke();
  }
  g.globalAlpha = 1;
}

// Feed: the word is a spanning tree of points sampled inside its letters, grown from one end.
const mouldCanvas = byVerb.feed.querySelector('canvas')!;
type Seg = { x1: number; y1: number; x2: number; y2: number; mx: number; my: number; at: number; w: number };
let tree: Seg[] = [], treeKey = '', reach = 0;
let grown = 0.0;
function rng(seed: number) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
function growTree() {
  const verb = byVerb.feed.querySelector<HTMLElement>('.verb')!;
  const cs = getComputedStyle(verb), size = parseFloat(cs.fontSize);
  const key = cs.fontSize; if (key === treeKey) return; treeKey = key;
  const c = document.createElement('canvas'), W = (c.width = Math.ceil(size * 3)), H = (c.height = Math.ceil(size * 1.1));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.font = `800 ${size}px 'Atkinson Hyperlegible Next Variable'`; g.letterSpacing = `${-0.045 * size}px`; g.textBaseline = 'alphabetic';
  g.fillText('Feed', 0, size * 0.8);
  const data = g.getImageData(0, 0, W, H).data, rand = rng(11), pts: [number, number][] = [], gap = size * 0.036;
  for (let i = 0; i < 40000 && pts.length < 1100; i++) {
    const x = rand() * W, y = rand() * H;
    if (data[((y | 0) * W + (x | 0)) * 4 + 3] < 128) continue;
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - y) > gap)) pts.push([x, y]);
  }
  const n = pts.length; if (!n) return;
  const best = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), dist = new Float64Array(n), done = new Uint8Array(n), kids = new Float64Array(n).fill(1), order: number[] = [];
  best[pts.reduce((m, p, i) => (p[0] < pts[m][0] ? i : m), 0)] = 0;
  for (let k = 0; k < n; k++) {
    let u = -1; for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || best[i] < best[u])) u = i;
    done[u] = 1; order.push(u); if (from[u] >= 0) dist[u] = dist[from[u]] + best[u];
    for (let i = 0; i < n; i++) if (!done[i]) { const d = Math.hypot(pts[i][0] - pts[u][0], pts[i][1] - pts[u][1]); if (d < best[i]) { best[i] = d; from[i] = u; } }
  }
  for (let k = n - 1; k > 0; k--) kids[from[order[k]]] += kids[order[k]];
  reach = Math.max(...dist);
  tree = order.slice(1).map((i) => { const [x1, y1] = pts[from[i]], [x2, y2] = pts[i], j = (rand() - 0.5) * 0.5; return { x1, y1, x2, y2, mx: (x1 + x2) / 2 + (y2 - y1) * j, my: (y1 + y2) / 2 - (x2 - x1) * j, at: dist[from[i]], w: size * (0.013 + 0.0062 * Math.log2(kids[i] + 1)) }; });
}
function mould(dt: number, now: number) {
  growTree();
  const on = byVerb.feed.classList.contains('on') || still.matches || narrow.matches;
  grown += ((on ? 1 : 0.94) - grown) * Math.min(1, dt * (on ? 1.6 : 0.9));
  const { g, w, h } = fit(mouldCanvas);
  g.clearRect(0, 0, w, h);
  const verb = byVerb.feed.querySelector<HTMLElement>('.verb')!, size = parseFloat(treeKey);
  g.translate(verb.offsetLeft, verb.offsetTop + verb.offsetHeight / 2 - size * 0.46);
  g.lineCap = 'round';
  for (const [colour, extra, dy] of [['#aab8b6', 2.5, 3.5], ['#a86f00', 1.8, 0.6], ['#f6c500', 0, 0], ['#ffe678', -99, -0.8]] as const) {
    g.strokeStyle = colour;
    for (const s of tree) {
      const p = Math.min(1, (grown * reach * 1.04 - s.at) / (size * 0.12));
      if (p <= 0) continue;
      const pulse = on ? 1 + 0.16 * Math.sin(now / 260 - s.at / (size * 0.16)) : 1;
      const width = extra === -99 ? s.w * 0.28 * pulse : s.w * pulse + extra;
      g.lineWidth = width; g.beginPath(); g.moveTo(s.x1, s.y1 + dy);
      g.quadraticCurveTo(s.x1 + (s.mx - s.x1) * p, s.y1 + (s.my - s.y1) * p + dy, s.x1 + (s.x2 - s.x1) * p, s.y1 + (s.y2 - s.y1) * p + dy); g.stroke();
    }
  }
}

let last = performance.now(), wasSmall = 0;
function frame(now: number) {
  const dt = Math.min(0.04, (now - last) / 1000); last = now;
  ring(now); blow(dt); rain(dt); mould(dt, now);
  if (!document.hidden && !still.matches) requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && !still.matches) { last = performance.now(); requestAnimationFrame(frame); } });
addEventListener('resize', () => { treeKey = ''; if (still.matches) { clearTimeout(wasSmall); wasSmall = window.setTimeout(() => frame(performance.now()), 80); } });
byVerb.strike.addEventListener('pointerdown', strike);

document.fonts.ready.then(async () => {
  await Promise.all(["800 40px 'Atkinson Hyperlegible Next Variable'", "600 40px 'Barlow Condensed'"].map((f) => document.fonts.load(f)));
  grown = still.matches ? 1 : 0;
  requestAnimationFrame((n) => { last = n; frame(n); (window as unknown as { __ready: boolean }).__ready = true; });
});
