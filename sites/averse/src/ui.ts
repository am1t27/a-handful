import { CANOPIES, WOODS } from './data';
import { drawCanopy } from './canopy2d';
import { W, clamp, COARSE, REDUCED, measure } from './world';
import { drawTicket, download, claimNumber, type Claim, type Art } from './ticket';
import { rain } from './sound';
import type { you as Y } from './street';
import type { Wreck } from './mending';

export type Ui = ReturnType<typeof ui>;
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

export function ui(you: typeof Y) {
  const claim: Claim = { canopy: you.pal, wood: 0, initials: '' };
  const root = document.documentElement, marker = $<HTMLButtonElement>('#you'), mc = marker.querySelector('canvas')!, links = [...document.querySelectorAll<HTMLElement>('.kerb li')];
  const p = {
    wood: 0, hover: -1, mend: null as Wreck | null, art: null as Art, reprint: () => {},
    go: (el: HTMLElement) => el.scrollIntoView(), poke: () => {},
    pick: (i: number, _quiet?: boolean) => { you.pal = i; show(i); },
    still() { measure(); layout(); show(you.pal); addEventListener('scroll', () => place(scrollY), { passive: true }); addEventListener('resize', () => { measure(); layout(); place(scrollY); }); place(scrollY); const m = $<HTMLButtonElement>('#mend'); m.onclick = () => { root.classList.add('mended'); mendText(true); }; },
    frame(s: number) { if (s !== placed || docH !== W.doc) { placed = s; place(s); } const at = `${s | 0}`; if ((at !== ref || (you.keys && seen !== you.mx + you.my * 9999)) && (you.has || you.keys) && !COARSE) { ref = at; seen = you.mx + you.my * 9999; look(); } if (you.pal !== shown) show(you.pal); if (Math.abs(you.yaw - turned) > .012) { turned = you.yaw; mc.style.rotate = `${-you.yaw}rad`; } if (grip) { grip.style.pointerEvents = you.shut ? 'none' : 'auto'; grip.style.transform = `translate(${you.sx - you.R}px,${you.sy - you.R}px)`; if (gw !== you.R) { gw = you.R; grip.style.width = grip.style.height = gw * 2 + 'px'; } } if (docH !== W.doc) { docH = W.doc; layout(); } },
  };
  let placed = -1, turned = 99; let look = () => {}, seen = -1, ref = '';
  let shown = -1, grip: HTMLElement | null = null, gw = 0, docH = 0;

  // canopies on the square
  const list = $('#picker'), radios = $('#t-canopy'), woods = $('#t-wood'), buttons: HTMLButtonElement[] = [];
  CANOPIES.forEach((c, i) => {
    const li = document.createElement('li'); li.innerHTML = `<button type="button" aria-pressed="false"><span class="spot"><canvas width="360" height="360" aria-hidden="true"></canvas></span><b>${c.name}</b><small>${c.note}</small></button>`; list.append(li);
    drawCanopy(li.querySelector('canvas')!.getContext('2d')!, 180, 180, 160, c, .4 + i); const b = li.firstElementChild as HTMLButtonElement; buttons.push(b);
    b.onclick = () => { p.pick(i); announce(i); setClaim(i); }; b.onpointerenter = (e) => { if (e.pointerType !== 'touch') { p.hover = i; p.poke(); } }; b.onpointerleave = () => { p.hover = -1; p.poke(); }; b.onfocus = () => { if (b.matches(':focus-visible')) p.hover = i; p.poke(); }; b.onblur = () => { p.hover = -1; p.poke(); };
    const l = document.createElement('label'); l.className = 'chip'; l.innerHTML = `<input type="radio" name="canopy" value="${i}"><span><canvas width="90" height="90" aria-hidden="true"></canvas>${c.name}</span>`; radios.append(l); drawCanopy(l.querySelector('canvas')!.getContext('2d')!, 45, 45, 41, c, .2, false);
    l.querySelector('input')!.onchange = () => { claim.canopy = i; p.pick(i); redraw(); };
  });
  WOODS.forEach((w, i) => { const l = document.createElement('label'); l.className = 'chip'; l.innerHTML = `<input type="radio" name="wood" value="${i}" ${i ? '' : 'checked'}><span><i aria-hidden="true" style="background:linear-gradient(${w.light} 30%,${w.dark})"></i>${w.name}</span>`; woods.append(l); l.querySelector('input')!.onchange = () => { claim.wood = p.wood = i; p.poke(); redraw(); }; });
  const announce = (i: number) => { $('#picked').textContent = `You are now carrying ${CANOPIES[i].name}, ${CANOPIES[i].colour}.`; };
  const setClaim = (i: number) => { claim.canopy = i; (radios.children[i].firstElementChild as HTMLInputElement).checked = true; redraw(); };
  function show(i: number) { shown = i; const g = mc.getContext('2d')!; g.clearRect(0, 0, 96, 96); drawCanopy(g, 48, 48, 44, CANOPIES[i], .2, false); root.style.setProperty('--canopy', CANOPIES[i].a); buttons.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === i)); b.lastElementChild!.textContent = k === i ? 'This one is with you.' : CANOPIES[k].note; }); if (claim.canopy !== i) setClaim(i); }

  // ticket
  const tc = $<HTMLCanvasElement>('#ticket-canvas'); const redraw = () => { $('#t-status').textContent = ''; drawTicket(tc, claim, p.art); tc.setAttribute('aria-label', `Claim ticket ${claimNumber(claim)}: ${CANOPIES[claim.canopy].name} with a ${WOODS[claim.wood].name.toLowerCase()} handle${claim.initials ? `, initials ${claim.initials}` : ''}`); };
  p.reprint = redraw; const init = $<HTMLInputElement>('#t-init'); init.oninput = () => { const v = init.value.toUpperCase().replace(/[^\p{L}]/gu, '').slice(0, 3); if (init.value !== v) init.value = v; claim.initials = v; redraw(); };
  $<HTMLFormElement>('#claim').onsubmit = async (e) => { e.preventDefault(); const ok = await download(tc, claim); $('#t-status').textContent = ok ? `Ticket ${claimNumber(claim)} is in your downloads.` : 'The browser would not save the picture. Press and hold the ticket to save it instead.'; };

  // mending: once it is right side out it stays that way
  const mend = $<HTMLButtonElement>('#mend'), next = $<HTMLAnchorElement>('#mended');
  let holding = false, swallow = false, down = false, waiting = false, shownAt = 0;
  // the link takes the button's place only once the finger is off it, and never answers the release that revealed it
  const offer = () => { waiting = false; const had = document.activeElement === mend; mend.hidden = true; next.hidden = false; shownAt = performance.now(); if (had) next.focus({ preventScroll: true }); };
  const mendText = (done: boolean) => { if (!done) return; $('#mend-status').textContent = 'Right side out, ribs straight, runner locked.'; if (down) { waiting = true; mend.lastElementChild!.textContent = 'Let go, it will hold'; } else offer(); };
  next.addEventListener('click', (e) => { if (e.detail && performance.now() - shownAt < 450) { e.preventDefault(); e.stopPropagation(); } });
  mend.onpointerdown = (e) => { const w = p.mend; if (!w || e.button || w.mended) return; swallow = down = true; p.poke(); if (REDUCED) { w.snap(true); return; } holding = true; w.press(true); try { mend.setPointerCapture(e.pointerId); } catch { /* fine */ } };
  const off = () => { if (holding) { holding = false; p.mend?.press(false); } if (down) { down = false; if (waiting) setTimeout(offer, 380); } }; mend.onpointerup = off; mend.onpointercancel = off; mend.onlostpointercapture = off; mend.oncontextmenu = (e) => e.preventDefault();
  next.onkeydown = mend.onkeydown = (e) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); };
  mend.onclick = (e) => { if (e.detail && swallow) { swallow = false; return; } if (p.mend && !p.mend.mended) { p.mend.snap(REDUCED); p.poke(); } };
  mend.onfocus = () => { if (!mend.matches(':focus-visible')) return; const a = $('#wreck').getBoundingClientRect(), b = mend.getBoundingClientRect(); const mid = (a.top - you.R + b.bottom) / 2 + scrollY; scrollTo({ top: mid - innerHeight / 2, behavior: 'instant' }); };
  const link = () => { const w = p.mend; if (!w) return requestAnimationFrame(link); w.onpush = (v) => mend.style.setProperty('--p', v.toFixed(3)); w.onstate = mendText; return 0; }; link();

  // sound
  const snd = $<HTMLButtonElement>('#sound'); snd.onclick = () => { const on = rain.toggle(); snd.setAttribute('aria-pressed', String(on)); snd.lastElementChild!.textContent = on ? 'Mute the rain' : 'Hear the rain'; };

  // the kerb
  const kerb = $('.kerb'), ol = kerb.querySelector('ol')!; let tops: number[] = [];
  const layout = () => { const track = ol.clientHeight, max = Math.max(1, W.doc - W.vh); let last = -99; tops = W.zones.map((z) => { let t = clamp(z.y0 / max) * track; if (t < last + 44) t = last + 44; last = t; return t; }); const over = Math.max(0, last - track); tops = tops.map((t, i) => t - (over * i) / (tops.length - 1)); links.forEach((l, i) => (l.style.top = tops[i] + 'px')); };
  const place = (s: number) => { if (!tops.length) layout(); const z = W.zones, max = Math.max(1, W.doc - W.vh); let i = z.length - 1; while (i > 0 && s + 2 < Math.min(z[i].y0, max)) i--; const a = Math.min(z[i].y0, max), b = i < z.length - 1 ? Math.min(z[i + 1].y0, max) : max; const t0 = tops[i], t1 = i < z.length - 1 ? tops[i + 1] : ol.clientHeight; const y = t0 + (t1 - t0) * clamp((s - a) / Math.max(1, b - a)); marker.style.translate = `0 ${y}px`; links.forEach((l, k) => { const c = k === i ? 'true' : null, el = l.firstElementChild!; if (c !== el.getAttribute('aria-current')) c ? el.setAttribute('aria-current', c) : el.removeAttribute('aria-current'); }); };
  document.addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null; if (!a) return; const el = document.getElementById(a.hash.slice(1)); if (!el) return; e.preventDefault(); kerb.classList.remove('open'); p.go(el); history.replaceState(null, '', a.hash); const f = el.querySelector<HTMLElement>('h1,h2') ?? el; f.tabIndex = -1; f.focus({ preventScroll: true }); });
  marker.onclick = (e) => { if (e.detail) kerb.classList.toggle('open'); };
  marker.onkeydown = (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); if (!you.keys && !you.has) { you.mx = you.sx; you.my = you.sy; } you.keys = true; you.mx = clamp(you.mx + k[0] * 46, 0, W.vw - W.kerb); you.my = clamp(you.my + k[1] * 46, 0, W.vh); p.poke(); } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); you.spin += 13; you.water = Math.max(you.water, .7); p.poke(); } };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') kerb.classList.remove('open'); }); document.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest?.('.kerb')) kerb.classList.remove('open'); });

  // your umbrella follows the pointer, and leaves whatever you are reading or pressing uncovered
  let px = 0, py = 0, lx = 0, ly = 0; const busy = '.copy,.card,.square,.kerb,.sound,.mat';
  const turn = (x: number, y: number, k: number) => { const dx = x - px, dy = y - py, l = Math.hypot(dx, dy); if (l > 3) { const ll = Math.hypot(lx, ly); if (ll > 3) { const c = clamp((lx * dy - ly * dx) / (l * ll), -1, 1); if (lx * dx + ly * dy > -.5 * l * ll) you.spin -= c * k * Math.min(1.6, l / 14); } lx = dx; ly = dy; px = x; py = y; } };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; if (!you.has) { px = e.clientX; py = e.clientY; } you.has = true; you.keys = false; you.mx = e.clientX; you.my = e.clientY; const el = (e.target as HTMLElement).closest?.(busy) ?? null; you.clear = el ? el.getBoundingClientRect() : null; turn(e.clientX, e.clientY, you.held ? 3.2 : .7); }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.button || (e.target as HTMLElement).closest?.(busy + ',a,button,input,label')) return; you.held = true; root.classList.add('spinning'); you.hold = 0; you.spin += 4 * (you.spin < 0 ? -1 : 1); p.poke(); });
  const up = () => { you.held = false; root.classList.remove('spinning'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up); document.addEventListener('mouseleave', () => { up(); you.has = false; you.clear = null; });
  look = () => { const el = document.elementFromPoint(clamp(you.mx, 1, W.vw - 1), clamp(you.my, 1, W.vh - 1))?.closest(busy) ?? null; you.clear = el ? el.getBoundingClientRect() : null; };
  if (COARSE) { // on touch only the canopy itself is a handle; everywhere else the page scrolls
    grip = document.createElement('div'); grip.className = 'grip'; grip.setAttribute('aria-hidden', 'true'); document.body.append(grip); let ox = 0, oy = 0, back = 0, sx = 0, sy = 0, st = 0;
    // a vertical swipe belongs to the page. Hold for a moment, or pull sideways, and the umbrella comes with you.
    let wait = 0; const lift = (e: PointerEvent) => { if (you.lifted) return; you.lifted = true; try { grip!.setPointerCapture(e.pointerId); } catch { /* gone */ } ox = you.sx - e.clientX; oy = you.sy - e.clientY; you.mx = you.sx; you.my = you.sy; you.has = true; px = e.clientX; py = e.clientY; lx = ly = 0; p.poke(); };
    grip.onpointerdown = (e) => { clearTimeout(back); clearTimeout(wait); sx = e.clientX; sy = e.clientY; st = performance.now(); you.held = false; you.lifted = false; wait = setTimeout(() => lift(e), 230) as unknown as number; };
    grip.onpointermove = (e) => { const dx = e.clientX - sx, dy = e.clientY - sy; if (!you.lifted) { if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.5) lift(e); else if (Math.abs(dy) > 9) clearTimeout(wait); return; } you.mx = e.clientX + ox; you.my = e.clientY + oy; turn(e.clientX, e.clientY, 3); p.poke(); };
    grip.addEventListener('touchmove', (e) => { if (you.lifted && e.cancelable) e.preventDefault(); }, { passive: false }); grip.oncontextmenu = (e) => e.preventDefault();
    const rel = (e: PointerEvent) => { you.held = false; clearTimeout(wait); const was = you.lifted; you.lifted = false;
      if (e.type === 'pointerup' && Math.hypot(e.clientX - sx, e.clientY - sy) < 8 && performance.now() - st < 500) { // a tap goes to whatever the umbrella is standing on
        grip!.style.pointerEvents = 'none'; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('a,button,input,label'); grip!.style.pointerEvents = 'auto'; if (t) { you.has = false; if (t.tagName === 'INPUT') t.focus(); t.click(); p.poke(); return; } you.lifted = false; you.has = false; you.spin += 11; you.water = Math.max(you.water, .7); p.poke(); return; }
      if (!was) return; const l = Math.hypot(lx, ly); if (e.type === 'pointerup' && (l > 12 || Math.hypot(e.clientX + ox - you.sx, e.clientY + oy - you.sy) < 6)) you.spin += (lx < 0 ? 1 : -1) * Math.min(14, 7 + l * .4); back = setTimeout(() => { you.has = false; p.poke(); }, 1800) as unknown as number; }; grip.onpointerup = rel; grip.onpointercancel = rel;
  }
  document.fonts.ready.then(redraw); show(you.pal); (radios.children[you.pal].firstElementChild as HTMLInputElement).checked = true; redraw();
  return p;
}
