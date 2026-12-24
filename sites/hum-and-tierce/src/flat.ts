// The page without WebGL: the same bell, projection and scroll, drawn as a flat colour plate in SVG.
import { bell, onBell } from './store.ts';
import { sx, sy, view } from './view.ts';
import { el, clapperPath } from './drawing.ts';
import { fillOutline, makeOutline, OUTER_START, RINGS, WIRES } from './gl/outline.ts';
import { M, NODE, displacement, ring } from './ring.ts';
import { PIT, RATIO, type Pose } from './pose.ts';

const f = (v: number) => v.toFixed(1);
type RGB = [number, number, number];
const mix3 = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * t) as RGB;
const css = (c: RGB) => `rgb(${c.map((v) => Math.round(v)).join()})`;
/** Stops across the bell, left to right: position, bronze. */
const METAL: [number, RGB][] = [[0, [74, 44, 20]], [0.1, [150, 98, 48]], [0.2, [92, 56, 26]], [0.34, [186, 130, 70]], [0.46, [112, 68, 32]], [0.6, [150, 94, 44]], [0.72, [232, 184, 118]], [0.79, [160, 104, 50]], [0.9, [84, 50, 23]], [0.97, [146, 112, 70]], [1, [66, 44, 26]]];
const HOT: [number, RGB][] = [[0, [40, 18, 12]], [0.3, [120, 28, 14]], [0.5, [206, 66, 20]], [0.75, [246, 150, 54]], [1, [255, 236, 190]]];
const ramp = (r: [number, RGB][], t: number) => { let i = 0; while (i < r.length - 2 && t > r[i + 1][0]) i++; return mix3(r[i][1], r[i + 1][1], Math.min(1, Math.max(0, (t - r[i][0]) / (r[i + 1][0] - r[i][0])))); };

export class Flat {
  private svg = el('svg', { id: 'flat', 'aria-hidden': 'true' });
  private stops: SVGStopElement[] = []; private o = makeOutline(); private wall: SVGRectElement; private clip: SVGRectElement; private g: SVGGElement; private level: SVGRectElement; private last = ''; private stamp = 0;
  constructor() {
    document.querySelector('#live')!.replaceWith(this.svg);
    const defs = el('defs', {}, this.svg), grad = el('linearGradient', { id: 'metal' }, defs);
    for (const [at] of METAL) this.stops.push(el('stop', { offset: at }, grad));
    this.clip = el('rect', { y: 0 }, el('clipPath', { id: 'live-half' }, defs)); this.level = el('rect', { x: 0 }, el('clipPath', { id: 'level' }, defs));
    const loam = el('pattern', { id: 'loam-flat', width: 13, height: 13, patternUnits: 'userSpaceOnUse' }, defs); el('rect', { width: 13, height: 13, fill: '#6f7f74' }, loam); el('path', { d: 'M2 3h1.5M8 1.5l1 1M5 8l1.2-.6M11 10h1M1.5 11l.8.8', stroke: '#4c5a51', fill: 'none' }, loam);
    this.wall = el('rect', { y: 0, fill: '#8fb8a6' }, this.svg); this.g = el('g', { 'clip-path': 'url(#live-half)' }, this.svg);
    onBell((b) => { fillOutline(b.profile, this.o); this.stamp++; });
  }
  private outline(ox = 0, k = 1, bend = 0) {
    const p = bell.profile, side = (s: number, from: number, to: number, step: number) => { let d = ''; for (let i = from; i !== to; i += step) { const v = this.o.y[i] / p.height, r = this.o.r[i] + (bend ? displacement((s * Math.PI) / 2, v) * p.radius * bend * Math.min(1, this.o.r[i] / (p.radius * 0.1)) : 0); d += `L${f(sx(ox + s * r * k))} ${f(sy(this.o.y[i] * k))}`; } return d; };
    return 'M' + (side(-1, OUTER_START - 5, RINGS, 1) + side(1, RINGS - 1, OUTER_START - 6, -1)).slice(1) + 'Z';
  }
  render(pose: Pose, angles: Float32Array) {
    const p = bell.profile, R = p.radius, H = p.height, vals: Record<string, number> = { ...pose };
    const live = ring.energy > 0.002;
    const key = this.stamp + JSON.stringify(vals, (_k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)) + view.w + view.h + f(view.scale) + (live ? performance.now() : '') + (pose.tower > 0.5 ? angles.join() : '');
    if (key === this.last) return; this.last = key;
    this.svg.setAttribute('viewBox', `0 0 ${view.w} ${view.h}`);
    for (const r of [this.wall, this.clip]) { r.setAttribute('x', f(view.cut)); r.setAttribute('width', f(Math.max(0, view.w - view.cut))); r.setAttribute('y', f(view.top)); r.setAttribute('height', f(Math.max(0, view.foot - view.top))); }
    METAL.forEach(([, c], i) => { const brown = mix3(c, [84, 56, 36], Math.min(1, pose.age * 2.4) * 0.8), green = mix3(brown, [143 + (c[0] - 120) * 0.16, 184 + (c[1] - 80) * 0.12, 166], Math.max(0, (pose.age - 0.34) / 0.66)); this.stops[i].setAttribute('stop-color', css(pose.heat > 0 ? mix3(green, mix3(ramp(HOT, pose.heat), c, 0.12), Math.min(1, pose.heat * 4)) : green)); });
    let h = '';
    const wires = (ox = 0, k = 1) => WIRES.map(([at]) => { const y = at * p.shoulderY, r = p.outerAt(y); return `M${f(sx(ox - r * k))} ${f(sy(y * k))}H${f(sx(ox + r * k))}`; }).join('');
    const stroke = `stroke="${pose.age > 0.8 ? '#5f8f80' : '#3b2413'}" stroke-opacity=".55" fill="none"`;
    if (pose.tower > 0.5) {
      let x = 0; const rise = (1 - pose.tower) * view.h, pivot = H + 0.085 * R;
      for (let i = 5; i >= 0; i--) {
        const k = 1 / RATIO[i], w = PIT * R * k; if (i < 5) x -= w / 2; const yb = sy(pivot), c = Math.cos(angles[i]);
        h += `<g transform="translate(0 ${f(rise)})"><path d="M${f(sx(x + w / 2))} ${f(yb)}v${f(2.6 * R * view.scale)}" stroke="#6f7f74" stroke-width="${f(0.2 * R * view.scale)}"/><g transform="translate(0 ${f(yb)}) scale(1 ${c.toFixed(3)}) translate(0 ${f(-yb + (sy(H * k) - sy(H)) * -1)})"><path d="${this.outline(x, k)}" fill="url(#metal)"/><path d="${wires(x, k)}" ${stroke}/></g><rect x="${f(sx(x - 1.12 * R * k))}" y="${f(yb - 0.16 * R * view.scale)}" width="${f(2.24 * R * k * view.scale)}" height="${f(0.3 * R * view.scale)}" fill="#7d8b81"/></g>`;
        x -= w / 2;
      }
    } else if (pose.tilt > 0.5) {
      const cy = view.lip - (H / 2) * view.scale, rim = R * view.scale * 1.3; h += `<circle cx="${f(view.axis)}" cy="${f(cy)}" r="${f(rim)}" fill="url(#metal)"/>`;
      for (let i = 0; i < 26; i++) h += `<circle cx="${f(view.axis)}" cy="${f(cy)}" r="${f(rim * (0.97 - i * 0.029))}" ${stroke}/>`;
      h += `<circle cx="${f(view.axis)}" cy="${f(cy)}" r="${f(rim * 0.36)}" fill="#6a421e"/>`;
      const k = ring.solo; if (k >= 0 && ring.amp[k] > 0.02) {
        let d = ''; for (let j = 0; j < M[k] * 2; j++) { const a = ((j + 0.5) / (M[k] * 2)) * Math.PI * 2; d += `M${f(view.axis + Math.cos(a) * rim * 0.36)} ${f(cy + Math.sin(a) * rim * 0.36)}L${f(view.axis + Math.cos(a) * rim)} ${f(cy + Math.sin(a) * rim)}`; }
        h += `<g stroke="#eef4ef" stroke-width="7" fill="none" opacity="${Math.min(1, ring.amp[k] * 2.4).toFixed(2)}"><path d="${d}"/>${NODE[k] ? `<circle cx="${f(view.axis)}" cy="${f(cy)}" r="${f(rim * (1 - 0.72 * NODE[k]))}"/>` : ''}</g>`;
      }
    } else {
      if (pose.mould > 0.01 && pose.crack < 0.98) {
        const off = -(1 - pose.mould) * H * 2.4, w = R * 1.36, X = (v: number) => f(sx(v)), Y = (v: number, o = 0) => f(sy(v + off + o)), drop = -pose.crack * pose.crack * H * 5, c = pose.cope;
        const line = (l: typeof p.inner, s: number, o: number) => l.map(([r, y]) => `L${X(s * r)} ${Y(y, o)}`);
        const cd = -pose.down * H * 2.1 + drop, n = Math.max(2, Math.round(pose.core * p.inner.length)), inn = p.inner.slice(0, n);
        if (c > 0.01) h += [-1, 1].map((s) => `<g transform="translate(${f(s * pose.crack * R * view.scale * 0.7)} ${f(-drop * view.scale)}) rotate(${f(s * pose.crack * 40)} ${X(s * w)} ${Y(0)})"><path d="M${X(s * w)} ${Y(0)}L${X(s * w * 0.9)} ${Y(H * 1.13 * c)}H${X(s * R * 0.13)}${line(p.outer.filter((q) => q[1] <= H * c + 0.001), s, 0).reverse().join('')}Z" fill="url(#loam-flat)" stroke="#0d3a36"/></g>`).join('');
        h += `<path d="M${X(-R * 1.2)} ${Y(-R * 0.16, cd)}V${Y(0, cd)}${line(inn, -1, cd).join('')}${line(inn, 1, cd).reverse().join('')}L${X(R * 1.2)} ${Y(0, cd)}V${Y(-R * 0.16, cd)}Z" fill="url(#loam-flat)" stroke="#0d3a36"/>`;
        if (pose.flow > 0.01) h += `<path d="M${X(0)} 0V${Y(H)}" stroke="#ffd98a" stroke-width="${f(R * 0.11 * view.scale)}"/>`;
      }
      if (pose.stock > 0.5) h += `<path d="M${f(sx(-R * 1.12))} ${f(sy(H))}h${f(R * 2.24 * view.scale)}v${f(-R * 0.17 * view.scale)}Q${f(sx(0))} ${f(sy(H + R * 0.7))} ${f(sx(-R * 1.12))} ${f(sy(H + R * 0.17))}Z" fill="#7d8b81" stroke="#0d3a36"/>`;
      if (pose.fill > 0.002) {
        const top = sy(H * Math.min(1.05, pose.fill)); this.level.setAttribute('y', f(top)); this.level.setAttribute('height', f(Math.max(0, view.h * 3))); this.level.setAttribute('width', String(view.w));
        const ry = R * view.scale * 0.055, cx = sx(0), words = bell.text, ty = p.shoulderY * 0.866;
        h += `<g clip-path="url(#level)">${pose.mould < 0.5 ? `<ellipse cx="${f(cx)}" cy="${f(sy(0))}" rx="${f(R * view.scale * 0.985)}" ry="${f(ry)}" fill="#1f130a"/>` : ''}${pose.clap > 0.5 ? `<path d="${clapperPath()}" fill="#2a3532"/>` : ''}<path d="${this.outline(0, 1, live ? 1 : 0)}" fill="url(#metal)"/><path d="${wires()}" ${stroke}/>${words && pose.heat === 0 ? `<text x="${f(cx + (view.w - cx) * (pose.split > 0.5 ? 0.3 : 0))}" y="${f(sy(ty) + R * view.scale * 0.05)}" text-anchor="middle" font-size="${f(Math.min(R * view.scale * 0.17, (p.outerAt(ty) * view.scale * 3.2) / words.length))}" class="relief">${words.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>` : ''}</g>`;
      }
    }
    this.g.innerHTML = h;
  }
}
