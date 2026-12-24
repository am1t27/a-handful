// The canopy from above, drawn flat. Used by the ticket, the kerb marker, the form and the no-WebGL street.
import type { Canopy } from './data';
const mix = (h: string, t: string, k: number) => { const p = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const a = p(h), b = p(t); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(' ')})`; };
export function drawCanopy(g: CanvasRenderingContext2D, x: number, y: number, R: number, c: Canopy, yaw = 0.2, detail = true) {
  const A = Math.PI / 4; g.save(); g.translate(x, y);
  for (let i = 0; i < 8; i++) {
    const a = yaw + (i - .5) * A, b = a + A, m = a + A / 2; const base = c.pattern === 1 && i % 2 ? c.b : c.a;
    const lit = Math.cos(m - (-2.28)); const f = (k: number) => (k > 0 ? mix(base, '#ffffff', k * .30) : mix(base, '#0a1220', -k * .42));
    g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.quadraticCurveTo(Math.cos(m) * R * .845, Math.sin(m) * R * .845, Math.cos(b) * R, Math.sin(b) * R); g.closePath();
    const gr = g.createRadialGradient(0, 0, R * .05, 0, 0, R); gr.addColorStop(0, f(-.12 + lit * .10)); gr.addColorStop(.45, f(lit * .42)); gr.addColorStop(1, f(lit * .75 - .22)); g.fillStyle = gr; g.fill(); g.save(); g.clip();
    if (c.pattern === 2) { g.fillStyle = c.b; for (let r = 1; r < 8; r++) { const n = Math.max(1, Math.round(r * .8)), d = (r + .1) / 8 * R; for (let k = 0; k < n; k++) { const t = m + ((k + .5) / n - .5) * A; g.beginPath(); g.ellipse(Math.cos(t) * d, Math.sin(t) * d, R * .023, R * .015, t, 0, 7); g.fill(); } } }
    if (c.pattern === 3) { const arc = (k: number, back: boolean) => { const [p, q] = back ? [b, a] : [a, b]; g.lineTo(Math.cos(p) * R * k, Math.sin(p) * R * k); g.quadraticCurveTo(Math.cos(m) * R * .845 * k, Math.sin(m) * R * .845 * k, Math.cos(q) * R * k, Math.sin(q) * R * k); }; g.fillStyle = 'rgb(222 233 229 / .9)'; g.beginPath(); arc(.92, false); arc(.80, true); g.closePath(); g.fill(); }
    if (detail) { const l = g.createLinearGradient(Math.cos(a + 1.57) * 0, Math.sin(a + 1.57) * 0, Math.cos(a + 1.57) * R * .14, Math.sin(a + 1.57) * R * .14); l.addColorStop(0, 'rgb(8 14 26 / .28)'); l.addColorStop(1, 'rgb(8 14 26 / 0)'); g.fillStyle = l; g.fillRect(-R, -R, R * 2, R * 2); }
    g.restore();
    g.strokeStyle = 'rgb(8 14 26 / .45)'; g.lineWidth = Math.max(.6, R * .007); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke();
    g.strokeStyle = '#c9d0d5'; g.lineWidth = Math.max(1, R * .018); g.beginPath(); g.moveTo(Math.cos(a) * R * .985, Math.sin(a) * R * .985); g.lineTo(Math.cos(a) * R * 1.045, Math.sin(a) * R * 1.045); g.stroke();
  }
  g.fillStyle = mix(c.a, '#0a1220', .25); g.beginPath(); g.arc(0, 0, R * .06, 0, 7); g.fill(); g.fillStyle = '#d5dadd'; g.beginPath(); g.arc(0, 0, R * .022, 0, 7); g.fill(); g.restore();
}
