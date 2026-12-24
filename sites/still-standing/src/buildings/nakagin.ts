// Nakagin Capsule Tower. Two shafts, and boxes hung on them. Each capsule is its own small linkage
// hinged on the shaft wall, held back by its own paper tab, so they arrive out of step from the ground up.
import { circle, HALF_PI, hung, level, Kit, rect, wall, type Art, type Panel, type P2, type Sheet, type Side } from '../fold.ts';
import { art, hlines, steps, strokeRect, vlines, type Ctx } from './common.ts';

/** 0 every capsule holds, 1 every capsule has let go. Set from the page while it is being taken apart. */
export const letting = { go: 0 };

export function nakagin(stock = '#f3f1eb', ink = '#24534a', shade = '#cfe0d3') {
  const k = new Kit('Nakagin Capsule Tower', stock);
  let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const smooth = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const thin = 'rgba(36,83,74,.55)', H = 0.069, R = 0.0195;

  const porthole = (c: Ctx, x: number, y: number) => { c.strokeStyle = ink; c.lineWidth = 0.0022; c.beginPath(); c.arc(x, y, R + 0.0042, 0, 7); c.stroke(); c.lineWidth = 0.0007; c.beginPath(); c.arc(x, y, R + 0.0078, 0, 7); c.stroke(); };
  const plate = (key: string, w: number, hole: boolean): Art => art(key, 1500, (c) => {
    const a = -w / 2, b = w / 2; strokeRect(c, a + 0.004, 0.004, b - 0.004, H - 0.004, 0.0009, thin);
    if (hole) porthole(c, 0, H / 2); else { vlines(c, 0.004, H - 0.004, [a + w * 0.33, a + w * 0.67], 0.0006, thin); c.fillStyle = ink; c.fillRect(b - 0.022, 0.012, 0.012, 0.0035); c.fillRect(b - 0.022, 0.018, 0.012, 0.0035); }
    c.fillStyle = ink; for (const x of [a + 0.0085, b - 0.0085]) for (const y of [0.0085, H - 0.0085]) { c.beginPath(); c.arc(x, y, 0.0011, 0, 7); c.fill(); }
  }, [-w / 2, 0, w / 2, H]);
  const blind: Art[] = [0, 1, 2].map((v) => art('blind' + v, 1100, (c) => {
    // The round paper blind in each window opened like a fan.
    c.fillStyle = '#2f6a5e'; c.fillRect(-0.03, 0, 0.06, H); c.strokeStyle = '#f3f1eb'; c.fillStyle = '#f3f1eb'; c.lineWidth = 0.0008;
    const span = [0, Math.PI, Math.PI * 1.45][v]; if (!span) { c.fillStyle = '#ffd98a'; c.fillRect(-0.03, 0, 0.06, H); return; }
    c.beginPath(); c.moveTo(0, H / 2); c.arc(0, H / 2, 0.03, -0.4, -0.4 + span); c.closePath(); c.fill(); c.strokeStyle = ink; c.beginPath();
    for (let i = 0; i <= 12; i++) { const a = -0.4 + (span * i) / 12; c.moveTo(0, H / 2); c.lineTo(Math.cos(a) * 0.03, H / 2 + Math.sin(a) * 0.03); } c.stroke();
  }, [-0.03, 0, 0.03, H]));

  /** One capsule hung on the side wall. Sheets are drawn about their own centre and moved by lift-free rigs. */
  function capsule(side: Side, a: number, y: number, z: number, wide: number, deep: number, window: boolean, order: number) {
    const s0 = 0.02 + order * 0.5, s1 = s0 + 0.44;
    // Top ones first. A capsule that has let go swings up flat against its shaft.
    const turn = (1 - order) * 0.6;
    const psi = (phi: number) => Math.min(phi, HALF_PI * smooth((phi / HALF_PI - s0) / (Math.min(1, s1) - s0))) * (letting.go > 0 ? 1 - smooth((letting.go - turn) / 0.22) : 1);
    const link = hung(a, psi), move = (rig: Panel['rig'], dx: number, dy: number): Panel['rig'] => (phi, m, o) => { rig(phi, m, o); m[o + 12] += m[o] * dx + m[o + 4] * dy; m[o + 13] += m[o + 1] * dx + m[o + 5] * dy; m[o + 14] += m[o + 2] * dx + m[o + 6] * dy; };
    const out = (side > 0 ? -1 : 1) as Side, x = a + deep;
    const face: Sheet = { outer: rect(-wide / 2, 0, wide / 2, H), holes: window ? [circle(0, H / 2, R, 24)] : [] };
    k.add('capsule face', face, move(wall(side, x, link), z, y), { artSide: out, art: plate(window ? 'cw' : 'cb' + wide, wide, window) });
    if (window) k.add('blind', rect(-0.028, 0.004, 0.028, H - 0.004), move(wall(side, x - 0.009, link), z, y), { artSide: out, art: blind[(r() * 3) | 0], thickness: 0.002 });
    for (const yy of [0.0015, H - 0.0015]) k.add('capsule deck', rect(-deep / 2, -wide / 2, deep / 2, wide / 2), move(level(side, y + yy, link), side * (a + deep / 2), z), { artSide: yy > 0.01 ? -1 : 1, art: art('lid' + deep + wide, 900, (c, b) => { strokeRect(c, b[0] + 0.005, b[1] + 0.005, b[2] - 0.005, b[3] - 0.005, 0.0008, thin); hlines(c, b[0] + 0.012, b[2] - 0.012, [b[1] + 0.02, b[3] - 0.02], 0.0006, thin); }), thickness: 0.004 });
    for (const e of [1, -1] as Side[]) {
      // End faces, folding inwards on a 45 degree crease.
      const hole = !window ? [circle(side * (a + deep / 2), H / 2, R, 20)] : [], z0 = z + e * (wide / 2 - 0.001), sheet: Sheet = { outer: rect(side > 0 ? a : -x, 0, side > 0 ? x : -a, H), holes: hole };
      const before = k.panels.length;
      k.end(side, x, H, 0, -e as Side, sheet, { link, name: 'capsule end', thickness: 0.004 });
      for (let i = before; i < k.panels.length; i++) { const p = k.panels[i]; p.rig = lift(p.rig, y, z0); }
    }
  }
  const lift = (rig: Panel['rig'], y: number, z: number): Panel['rig'] => (phi, m, o) => { rig(phi, m, o); m[o + 13] += y; m[o + 14] += z; };

  /** A capsule on the face that crosses the gutter: half the tower wide, follows the page exactly. */
  function front(side: Side, a: number, y: number, z0: number, deep: number, e: Side, order: number) {
    // These slide home into the shaft like drawers, a beat behind the others.
    const before = k.panels.length, turn = 0.2 + (1 - order) * 0.56, slide = () => (letting.go > 0 ? -e * (deep + 0.006) * smooth((letting.go - turn) / 0.24) : 0);
    const x1 = 0.008, x2 = a - 0.003, za = Math.min(z0, z0 + e * deep), zb = Math.max(z0, z0 + e * deep), cx = side * (x1 + x2) / 2;
    k.wall(side, x2, rect(za, y, zb, y + H), { name: 'front capsule side', thickness: 0.004 });
    for (const yy of [y + 0.0015, y + H - 0.0015]) k.level(side, yy, rect(Math.min(side * x1, side * x2), za, Math.max(side * x1, side * x2), zb), { name: 'front capsule deck', thickness: 0.004 });
    k.end(side, x2, y + H, z0 + e * deep, -e as Side, { outer: rect(Math.min(side * x1, side * x2), y, Math.max(side * x1, side * x2), y + H), holes: [circle(cx, y + H / 2, R, 24)] }, { name: 'front capsule face', thickness: 0.004, art: art('fw' + side + e + y.toFixed(3), 900, (c) => { c.save(); c.translate(cx, y); strokeRect(c, -0.04, 0.005, 0.04, H - 0.005, 0.0009, thin); porthole(c, 0, H / 2); c.restore(); }) });
    for (let i = before; i < k.panels.length; i++) { const p = k.panels[i], rig = p.rig; p.rig = (phi, m, o) => { rig(phi, m, o); m[o + 14] += slide(); }; }
  }

  const a = 0.1, P = 0.0775, base = 0.128;
  const concrete = (h: number): Art => art('shaft' + h, 700, (c, b) => { hlines(c, b[0], b[2], steps(b[1], b[3], 0.0155), 0.0006, 'rgba(36,83,74,.4)'); vlines(c, b[1], b[3], steps(b[0], b[2], 0.043), 0.0006, 'rgba(36,83,74,.3)'); c.fillStyle = ink; for (const y of steps(h - 0.1, h - 0.02, 0.02)) c.fillRect((b[0] + b[2]) / 2 - 0.004, y, 0.008, 0.008); });
  const shafts: [number, number, number, number][] = [[-0.4, -0.14, 0.875, 8], [0.12, 0.36, 0.7, 6]];
  shafts.forEach(([z0, z1, h, n], t) => {
    const slope = 0.045, mid = (z0 + z1) / 2;
    for (const side of [1, -1] as Side[]) {
      k.wall(side, a, { outer: [[z0, 0], [z1, 0], [z1, h - slope], [z0, h]], holes: [] }, { name: 'shaft', art: concrete(h), thickness: 0.007 });
      k.level(side, h - slope - 0.02, rect(side > 0 ? 0 : -a, z0, side > 0 ? a : 0, z1), { name: 'shaft top', stock: shade });
      for (const [z, e] of [[z1, 1], [z0, -1]] as [number, Side][]) k.end(side, a, h - slope, z, -e as Side, rect(side > 0 ? 0 : -a, 0, side > 0 ? a : 0, h - slope), { name: 'shaft end', thickness: 0.004 });
      // Two columns of capsules, half a storey out of step with each other.
      for (let col = 0; col < 2; col++) for (let i = 0; i < n; i++) {
        const y = base + i * P + (col === (t + (side > 0 ? 0 : 1)) % 2 ? 0 : P / 2), z = mid + (col ? 1 : -1) * 0.0615;
        if (y + H > h - slope - 0.01) continue;
        const room = 0.985 - a - y - H, long = r() < 0.62 && room > 0.116;
        const ord = (y - base) / 0.75 * 0.85 + r() * 0.15;
        if (long) capsule(side, a, y, z + (r() - 0.5) * 0.03, 0.074, 0.115, true, ord); else if (room > 0.072) capsule(side, a, y, z, 0.115, 0.072, false, ord);
      }
      // The faces across the gutter.
      for (let i = 0; i < n; i++) {
        const y = base + i * P + (side > 0 ? P / 2 : 0); if (y + H > h - slope - 0.01) continue;
        const near = t === 1 ? true : y > 0.34, far = t === 0;
        if (near) front(side, a, y, z1, t === 1 ? (r() < 0.7 ? 0.11 : 0.072) : 0.072, 1, (y - base) / 0.75);
        if (far) front(side, a, y, z0, 0.1, -1, (y - base) / 0.75);
      }
    }
  });
  // Bridges between the towers.
  for (const y of [0.3, 0.46, 0.62]) for (const side of [1, -1] as Side[]) {
    k.level(side, y, rect(side > 0 ? 0 : -0.04, -0.14, side > 0 ? 0.04 : 0, 0.12), { name: 'bridge' });
    k.wall(side, 0.04, { outer: rect(-0.14, y, 0.12, y + 0.034), holes: [rect(-0.13, y + 0.008, -0.075, y + 0.028), rect(-0.067, y + 0.008, -0.013, y + 0.028), rect(-0.005, y + 0.008, 0.05, y + 0.028), rect(0.058, y + 0.008, 0.11, y + 0.028)] }, { name: 'bridge side', thickness: 0.003 });
  }
  // Two storeys of shops and offices.
  const px = 0.3, ph = 0.112, za = -0.46, zb = 0.45;
  const shop = (n: number, x0: number, w: number): P2[][] => Array.from({ length: n }, (_, i) => rect(x0 + (w * i) / n + 0.006, 0.0, x0 + (w * (i + 1)) / n - 0.006, 0.046));
  const strip = (n: number, x0: number, w: number): P2[][] => Array.from({ length: n }, (_, i) => rect(x0 + (w * i) / n + 0.003, 0.068, x0 + (w * (i + 1)) / n - 0.003, 0.092));
  const notch = (x0: number, x1: number, n: number): Sheet => { const o: P2[] = [[x0, 0]]; for (const q of shop(n, x0, x1 - x0)) o.push([q[0][0], 0], [q[0][0], 0.046], [q[1][0], 0.046], [q[1][0], 0]); o.push([x1, 0], [x1, ph], [x0, ph]); return { outer: o, holes: strip(n * 2, x0, x1 - x0) }; };
  for (const side of [1, -1] as Side[]) {
    k.wall(side, px, notch(za, zb, 9), { name: 'podium' });
    k.wall(side, px - 0.05, rect(za, 0, zb, ph - 0.01), { name: 'podium back', stock: shade });
    k.level(side, ph, rect(side > 0 ? 0 : -px, za, side > 0 ? px : 0, zb), { name: 'podium roof', art: art('deck' + side, 600, (c, b) => { strokeRect(c, b[0] + 0.012, b[1] + 0.012, b[2] - 0.012, b[3] - 0.012, 0.0012, thin); hlines(c, b[0] + 0.012, b[2] - 0.012, steps(b[1] + 0.05, b[3] - 0.03, 0.04), 0.0006, 'rgba(36,83,74,.3)'); }) });
    for (const [z, e] of [[zb, 1], [za, -1]] as [number, Side][]) k.end(side, px, ph, z, -e as Side, side > 0 ? notch(0, px, 3) : { outer: notch(-px, 0, 3).outer, holes: notch(-px, 0, 3).holes }, { name: 'podium end' });
  }
  return k.done();
}
